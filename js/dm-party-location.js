// ══ PARTY LOCATION — js/dm-party-location.js ════════════════════════════
// DM Tools (dm.html) only. The one place where "where the party is right
// now" gets set. Draws the gold "Party is here" strip at the top of the
// pinned time bar (#pl-host, built by js/dm-calendar.js).
//
// Storage (single source for every reader, see the party_location view):
//   campaign_clock.party_location_collection  'cities' | 'pois'
//   campaign_clock.party_location_id          id in that table
//   campaign_clock.party_location_set_at
// Setting a place also sets campaign_clock.region from the place's own
// region, so the time bar's temperatures follow the party.
//
// Only places the party has reached can be picked: the list is
// visited_locations. "They arrived somewhere new" is the one deliberate way
// to add a place, and it adds it to visited_locations in the same step.
// A place logged by mistake can be taken back off with "Not reached".
//
// Depends on dm.html globals: CITIES, POIS, SCC_VISITED_LOCATIONS,
// SCC_SESSION, SCC_VIEWING_HISTORY, SCC_URL, SCC_ANON, sccFetch, sccPost,
// sccOpenLookup, showDMToast; and on DmClock / AnavaleCal.
(function(root) {
  'use strict';
  var PIN_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"></path><circle cx="12" cy="9.5" r="2.5"></circle></svg>';
  var P = { open: false, q: '', newQ: '', loadedVisited: false };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function locked() { return typeof root.SCC_VIEWING_HISTORY !== 'undefined' && !!root.SCC_VIEWING_HISTORY; }
  function toast(msg, kind) { if (typeof root.showDMToast === 'function') root.showDMToast(msg, kind || 'error'); }
  function cities() { return Array.isArray(root.CITIES) ? root.CITIES : []; }
  function pois() { return Array.isArray(root.POIS) ? root.POIS : []; }
  function visited() { return Array.isArray(root.SCC_VISITED_LOCATIONS) ? root.SCC_VISITED_LOCATIONS : []; }

  function findPlace(collection, id) {
    var list = collection === 'pois' ? pois() : collection === 'cities' ? cities() : [];
    return list.find(function(x) { return x.id === id; }) || null;
  }
  function regionName(r) {
    var Cal = root.AnavaleCal;
    if (Cal && Cal.regions && Cal.regions[r]) return Cal.regions[r].name;
    return r ? r.charAt(0).toUpperCase() + r.slice(1) : '';
  }
  function typeLabel(collection, place) {
    var t = collection === 'pois' ? (place.poi_type || place.type || 'Place') : (place.city_type || place.type || 'Town');
    t = String(t).replace(/-/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function metaLine(collection, place) {
    var bits = [typeLabel(collection, place)];
    if (place.region) bits.push(regionName(place.region));
    return bits.join(' \u00b7 ');
  }
  function isReached(collection, id) {
    return visited().some(function(v) { return v.location_collection === collection && v.location_id === id; });
  }
  function current() {
    var row = root.DmClock && root.DmClock.row ? root.DmClock.row() : null;
    if (!row || !row.party_location_id) return null;
    return { collection: row.party_location_collection, id: row.party_location_id };
  }

  // Reached places, newest first, resolved to real cities/pois rows.
  function reachedPlaces() {
    var out = [];
    visited().forEach(function(v) {
      if (v.location_collection !== 'cities' && v.location_collection !== 'pois') return;
      var place = findPlace(v.location_collection, v.location_id);
      if (place) out.push({ collection: v.location_collection, place: place, session: v.first_visited_session, at: v.first_visited_at || '' });
    });
    out.sort(function(a, b) { return (b.session || 0) - (a.session || 0) || String(b.at).localeCompare(String(a.at)); });
    return out;
  }
  function notReachedPlaces() {
    var out = [];
    cities().forEach(function(c) { if (!isReached('cities', c.id)) out.push({ collection: 'cities', place: c }); });
    pois().forEach(function(p) { if (!isReached('pois', p.id)) out.push({ collection: 'pois', place: p }); });
    return out;
  }
  function matches(entry, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return (entry.place.name || '').toLowerCase().indexOf(q) !== -1 || metaLine(entry.collection, entry.place).toLowerCase().indexOf(q) !== -1;
  }

  function thumb(place) {
    return place.image
      ? '<img class="pl-thumb" src="' + esc(anvThumb(place.image)) + '" alt="" loading="lazy">'
      : '<span class="pl-thumb pl-thumb--letter">' + esc((place.name || '?').charAt(0)) + '</span>';
  }

  function stripHtml() {
    var cur = current();
    var place = cur ? findPlace(cur.collection, cur.id) : null;
    var nameHtml, meta = '';
    if (!cur) {
      nameHtml = '<span class="pl-name pl-name--empty">Not set yet</span>';
    } else if (!place) {
      nameHtml = '<span class="pl-name">' + esc(cur.id) + '</span>';
    } else {
      nameHtml = '<button type="button" class="pl-name pl-name--link" data-pl="lookup" title="Open ' + esc(place.name) + '">' + esc(place.name) + '</button>';
      meta = '<span class="pl-meta">' + esc(metaLine(cur.collection, place)) + '</span>';
      if (!isReached(cur.collection, cur.id)) meta += '<span class="pl-warn">Not on the places-reached list</span>';
    }
    var btn = locked() ? '' : '<button type="button" class="pl-change" data-pl="toggle" aria-expanded="' + (P.open ? 'true' : 'false') + '">' + (P.open ? 'Close' : (cur ? 'Change' : 'Set location')) + '</button>';
    // The current place's own art fills the bar behind a dark left-side
    // shade (Figma 166:2438). No image: the plain gold-tint bar.
    var art = place && place.image ? '<img loading="lazy" decoding="async" class="pl-art" src="' + esc(place.image) + '" alt="" aria-hidden="true">' : '';
    return '<div class="pl-strip' + (art ? ' pl-strip--art' : '') + (locked() ? ' pl-strip--readonly' : '') + '">'
      + art
      + '<span class="pl-pin">' + PIN_ICON + '</span>'
      + '<div class="pl-text"><span class="pl-label">Party is here</span><div class="pl-line">' + nameHtml + meta + '</div></div>'
      + btn + '</div>'
      + (P.open && !locked() ? popHtml() : '');
  }

  function popHtml() {
    var cur = current();
    var reached = reachedPlaces().filter(function(e) { return matches(e, P.q); });
    var rows = reached.map(function(e) {
      var isCur = cur && cur.collection === e.collection && cur.id === e.place.id;
      return '<div class="pl-row' + (isCur ? ' pl-row--current' : '') + '">'
        + '<button type="button" class="pl-row-main" data-pl="set" data-c="' + e.collection + '" data-id="' + esc(e.place.id) + '"' + (isCur ? ' disabled' : '') + '>'
        + thumb(e.place)
        + '<span class="pl-row-text"><span class="pl-row-name">' + esc(e.place.name) + '</span><span class="pl-row-meta">' + esc(metaLine(e.collection, e.place)) + (e.session ? ' \u00b7 Reached in Session ' + esc(e.session) : '') + '</span></span>'
        + (isCur ? '<span class="pl-row-here">Here now</span>' : '<span class="pl-row-go">Move here</span>')
        + '</button>'
        + (isCur ? '' : '<button type="button" class="pl-row-remove" data-pl="unreach" data-c="' + e.collection + '" data-id="' + esc(e.place.id) + '" title="Take this off the places-reached list">Not reached</button>')
        + '</div>';
    }).join('');
    if (!rows) rows = '<div class="pl-empty">' + (P.q ? 'No reached place matches that.' : 'No places reached yet.') + '</div>';
    var news = '';
    if (P.newQ) {
      var found = notReachedPlaces().filter(function(e) { return matches(e, P.newQ); }).slice(0, 8);
      news = found.map(function(e) {
        return '<button type="button" class="pl-row-main pl-row-main--new" data-pl="arrive" data-c="' + e.collection + '" data-id="' + esc(e.place.id) + '">'
          + thumb(e.place)
          + '<span class="pl-row-text"><span class="pl-row-name">' + esc(e.place.name) + '</span><span class="pl-row-meta">' + esc(metaLine(e.collection, e.place)) + '</span></span>'
          + '<span class="pl-row-go">They arrived here</span></button>';
      }).join('') || '<div class="pl-empty">No other place matches that.</div>';
    }
    return '<div class="pl-pop" role="dialog" aria-label="Where is the party">'
      + '<div class="pl-pop-title">Places the party has reached</div>'
      + '<input type="search" class="pl-search" data-pl="q" placeholder="Filter places reached" value="' + esc(P.q) + '" aria-label="Filter places reached">'
      + '<div class="pl-list">' + rows + '</div>'
      + '<div class="pl-new"><div class="pl-pop-title">They arrived somewhere new</div>'
      + '<input type="search" class="pl-search" data-pl="newq" placeholder="Search towns and places" value="' + esc(P.newQ) + '" aria-label="Search places not reached yet">'
      + '<div class="pl-hint">Picking one adds it to the places reached and moves the party there.</div>'
      + (news ? '<div class="pl-list pl-list--new">' + news + '</div>' : '')
      + '</div></div>';
  }

  function render(keepFocus) {
    var host = document.getElementById('pl-host');
    if (!host) return;
    var focusAttr = null, caret = null;
    if (keepFocus && document.activeElement && host.contains(document.activeElement)) {
      focusAttr = document.activeElement.getAttribute('data-pl');
      caret = document.activeElement.selectionStart;
    }
    host.innerHTML = stripHtml();
    if (focusAttr) {
      var el = host.querySelector('[data-pl="' + focusAttr + '"]');
      if (el) { el.focus(); try { el.setSelectionRange(caret, caret); } catch (e) {} }
    }
  }

  function setLocation(collection, id) {
    if (locked()) { toast('This session is locked for audit, the party location can\u2019t change here'); return; }
    var place = findPlace(collection, id);
    if (!place) { toast('Could not find that place'); return; }
    if (!isReached(collection, id)) { toast('Only places the party has reached can be picked'); return; }
    P.open = false; P.q = ''; P.newQ = '';
    root.DmClock.setPartyLocation(collection, id, place.region).then(function(r) {
      if (r && r.ok) toast('The party is at ' + place.name, 'success');
    });
    render();
  }

  // Deliberate "they just got here": logs the place as reached (same table
  // and same idempotent write the lookup drawer's first-arrival banner reads),
  // then moves the party there.
  function arrive(collection, id) {
    if (locked()) return;
    var place = findPlace(collection, id);
    if (!place) return;
    var num = root.SCC_SESSION ? root.SCC_SESSION.session_number : null;
    var row = { location_collection: collection, location_id: id, first_visited_session: num };
    root.sccPost('visited_locations', row).then(function(r) {
      if (!r.ok) { toast('Could not log ' + place.name + ' as reached'); return; }
      row.first_visited_at = new Date().toISOString();
      var cache = visited().slice();
      cache.push(row);
      root.SCC_VISITED_LOCATIONS = cache;
      setLocation(collection, id);
    }).catch(function() { toast('Could not log ' + place.name + ' as reached'); });
  }

  function unreach(collection, id) {
    if (locked()) return;
    var cur = current();
    if (cur && cur.collection === collection && cur.id === id) { toast('The party is here now. Move them somewhere else first.'); return; }
    var place = findPlace(collection, id);
    fetch(root.SCC_URL + '/rest/v1/visited_locations?location_collection=eq.' + encodeURIComponent(collection) + '&location_id=eq.' + encodeURIComponent(id), {
      method: 'DELETE', headers: { 'apikey': root.SCC_ANON, 'Authorization': 'Bearer ' + root.SCC_ANON }
    }).then(function(r) {
      if (!r.ok) { toast('Could not update the places reached'); return; }
      root.SCC_VISITED_LOCATIONS = visited().filter(function(v) { return !(v.location_collection === collection && v.location_id === id); });
      toast((place ? place.name : id) + ' is off the places-reached list', 'success');
      render();
    }).catch(function() { toast('Could not update the places reached'); });
  }

  // Refresh the reached list from Supabase when the picker opens, so a
  // place logged from another tab or device shows up.
  function refreshVisited() {
    return root.sccFetch('visited_locations', '').then(function(rows) {
      if (Array.isArray(rows)) root.SCC_VISITED_LOCATIONS = rows;
    }).catch(function() {});
  }

  document.addEventListener('click', function(e) {
    var host = document.getElementById('pl-host');
    if (!host) return;
    var el = e.target.closest ? e.target.closest('[data-pl]') : null;
    if (!el || !host.contains(el)) {
      if (P.open && !host.contains(e.target)) { P.open = false; render(); }
      return;
    }
    var a = el.getAttribute('data-pl');
    if (a === 'toggle') {
      P.open = !P.open;
      render();
      if (P.open) {
        var s = host.querySelector('[data-pl="q"]'); if (s) s.focus();
        refreshVisited().then(function() { if (P.open) render(true); });
      }
    } else if (a === 'lookup') {
      var cur = current();
      if (cur && typeof root.sccOpenLookup === 'function') root.sccOpenLookup('city', cur.id);
    } else if (a === 'set') setLocation(el.getAttribute('data-c'), el.getAttribute('data-id'));
    else if (a === 'arrive') arrive(el.getAttribute('data-c'), el.getAttribute('data-id'));
    else if (a === 'unreach') unreach(el.getAttribute('data-c'), el.getAttribute('data-id'));
  });
  document.addEventListener('input', function(e) {
    var host = document.getElementById('pl-host');
    if (!host || !host.contains(e.target)) return;
    var a = e.target.getAttribute('data-pl');
    if (a === 'q') { P.q = e.target.value; render(true); }
    else if (a === 'newq') { P.newQ = e.target.value; render(true); }
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && P.open) { P.open = false; render(); }
  });

  root.DmPartyLocation = { render: render, current: current };
  if (root.DmClock) root.DmClock.subscribe(function() { render(true); });
  render();
})(window);
