/* ══ DM HUB — js/hub.js ═══════════════════════════════════════════════
   The DM's launch page (hub.html). Everything on it is read live from
   Supabase with the public anon key, so nothing here is hand-maintained:
   - campaign clock and party location (campaign_clock id=1)
   - next session number (session_notes.session_status)
   - the party: player_characters pc=true + character_sheet HP +
     character_photo, each with its player's own sheet link
   - World tab: every player_facing row of the wiki tables, linked to its
     wiki page (the wiki only renders player_facing rows, so hidden rows
     would be dead links; those stay in DM Tools > Entries)
   Styling mirrors the character sheet (navy panels, tab pills, gold).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SB = 'https://ebppsgaftzyvftemfeom.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  var WIKI = 'index.html';

  // ── Icons (stroke SVG, same family as the sheet's tab icons) ─────────
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    ext: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    sheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
    swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    flow: '<rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><path d="M6 9v4a2 2 0 0 0 2 2h7"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    wand: '<path d="m15 4 1.5 3L20 8.5 16.5 10 15 13l-1.5-3L10 8.5 13.5 7z"/><path d="m4 20 9-9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6 6 2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    cards: '<rect x="3" y="6" width="12" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>',
    code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
    paw: '<circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M12 12c-3 0-5 3.5-5 6a2.5 2.5 0 0 0 3 2.4c1.3-.3 2.7-.3 4 0A2.5 2.5 0 0 0 17 18c0-2.5-2-6-5-6z"/>',
    person: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    castle: '<path d="M4 21V9h3V6h3v3h4V6h3v3h3v12z"/><path d="M10 21v-5h4v5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
    gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/>',
    mountain: '<path d="m3 20 6-11 4 6 3-4 5 9z"/>',
    temple: '<path d="M3 9 12 4l9 5"/><path d="M5 9v10M9.5 9v10M14.5 9v10M19 9v10M3 21h18"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 3 3"/><path d="m15 8 2 2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  function icon(name, size) {
    var s = size || 18;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.spark) + '</svg>';
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (!el.firstChild) el.innerHTML = icon(el.getAttribute('data-icon'), +(el.getAttribute('data-size') || 18));
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rows(table, query) {
    return fetch(SB + '/rest/v1/' + table + '?' + query, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { if (!r.ok) throw new Error(table + ' ' + r.status); return r.json(); });
  }
  function safe(p) { return p.catch(function (e) { console.warn('[hub]', e.message); return []; }); }
  function toast(msg) {
    var t = document.getElementById('hub-toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  // ── Gate ─────────────────────────────────────────────────────────────
  function isLocal(h) { return h === 'localhost' || h === '127.0.0.1' || h === '[::1]'; }
  function gate(then) {
    if (isLocal(location.hostname)) { try { sessionStorage.setItem('dm_auth', '1'); } catch (e) {} }
    // Remembered sign-in shared with dm.html (localStorage dm_auth).
    try { if (localStorage.getItem('dm_auth') === '1') sessionStorage.setItem('dm_auth', '1'); } catch (e) {}
    var ok = false;
    try { ok = sessionStorage.getItem('dm_auth') === '1'; } catch (e) {}
    if (ok) return then();
    var g = document.getElementById('hub-gate');
    g.hidden = false;
    var inp = document.getElementById('hub-gate-input');
    inp.focus();
    document.getElementById('hub-gate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (inp.value === 'anavale-dm') {
        try { sessionStorage.setItem('dm_auth', '1'); localStorage.setItem('dm_auth', '1'); } catch (err) {}
        g.hidden = true; then();
      } else {
        document.getElementById('hub-gate-error').hidden = false;
        inp.value = ''; inp.focus();
      }
    });
  }

  // ── Static launch tiles ──────────────────────────────────────────────
  // dm.html opens the tab named in its hash (#session, #quests, #players,
  // #sessions, #manage, #add); anything else lands on the Field Guide.
  var TOOLS = [
    { href: 'dm.html#session', icon: 'book', tone: 'gold', name: 'Field Guide', desc: 'The live session script, combat and notes.' },
    { href: 'dm.html#quests', icon: 'swords', tone: 'red', name: 'Quests', desc: 'Every quest, its beats and where it stands.' },
    { href: 'dm.html#players', icon: 'users', tone: 'blue', name: 'Players', desc: 'Sheets, HP, inventory, spells and gold.' },
    { href: 'dm.html#sessions', icon: 'cards', tone: 'purple', name: 'All sessions', desc: 'Past and upcoming sessions and their notes.' },
    { href: 'dm.html#manage', icon: 'folder', tone: 'green', name: 'Entries', desc: 'Find and edit any world entry, hidden or not.' },
    { href: 'dm.html#add', icon: 'plus', tone: 'cyan', name: 'New entry', desc: 'Add a place, person, creature or item.' },
    { href: 'session-flow.html', icon: 'flow', tone: 'orange', name: 'Session flow', desc: 'The session as a map of choices and paths.' },
    { href: 'timeline.html', icon: 'map', tone: 'purple', name: 'Timeline', desc: 'World history from Creation to today.' }
  ];
  var PLAYER_PAGES = [
    { href: WIKI + '#home', img: 'assets/images/hub/player-wiki.webp', name: 'Player Wiki', desc: 'The Traveller\'s Compendium: the world as the players know it.' },
    { href: 'maps/gobblewump-crossing.html?dm=1', img: 'assets/images/hub/town-map-v3.webp', pos: 'center 30%', name: 'Gobblewump Crossing map', desc: 'Zoomable town map with clickable pins. Opens in DM view.' },
    { href: WIKI + '#calendar', img: 'assets/images/hub/calendar-weather.webp', name: 'Calendar and weather', desc: 'Today\'s date, seasons and weather by region.' },
    { href: WIKI + '#spells', img: 'assets/images/hub/spellbook.webp', name: 'Spellbook', desc: 'Every spell allowed in Anavale.' },
    { href: 'character.html', img: 'assets/images/hub/character-creator.webp', name: 'Character Creator', desc: 'The five-stage story-first character builder.' },
    { href: 'session-zero.html', img: 'assets/images/hub/session-zero.webp', name: 'Session Zero', desc: 'The opening presentation for new players.' }
  ];

  // ── World catalog ────────────────────────────────────────────────────
  var CATS = [
    { key: 'cities', label: 'Towns and cities', icon: 'castle', route: 'city', sel: 'id,name,image,summary,region' },
    { key: 'pois', label: 'Places', icon: 'pin', route: 'poi', sel: 'id,name,image,summary' },
    { key: 'world_characters', label: 'People', icon: 'person', route: 'character', sel: 'id,name,image,summary,role' },
    { key: 'creatures', label: 'Creatures', icon: 'paw', route: 'creature', sel: 'id,name,image,description,tier', keep: function (r) { return r.tier !== 'humanoid'; } },
    { key: 'hostile', table: 'creatures', label: 'Hostile NPCs', icon: 'person', route: 'creature', sel: 'id,name,image,description,tier', keep: function (r) { return r.tier === 'humanoid'; } },
    { key: 'organizations', label: 'Groups', icon: 'flag', route: 'org', sel: 'id,name,image,summary' },
    { key: 'items', label: 'Items', icon: 'gem', route: 'item', sel: 'id,name,image,summary,rarity' },
    { key: 'nations', label: 'Nations', icon: 'mountain', route: 'nation', sel: 'id,name,image,summary' },
    { key: 'regions', label: 'Regions', icon: 'map', route: 'region', sel: 'id,name,image,summary' },
    { key: 'religions', label: 'Faiths', icon: 'temple', route: 'religion', sel: 'id,name,summary' }
  ];
  // Art the wiki already ships in assets/ for rows with no image column
  // value: region hero landscapes, nation scenes, else the nation's sigil.
  var NATION_ART = { dingurei: 'dingurei-doopu-peaks', janiveth: 'janiveth-sillywiggles', solenmere: 'solenmere-solenveil', zippan: 'zippan-goober-bounce' };
  var SIGILS = ['bunari', 'dingurei', 'janiveth', 'opuri', 'solenmere', 'zippan'];
  var REGION_ART = ['caparia', 'jugabi', 'nombi', 'sohot'];
  function localArt(table, id) {
    if (table === 'regions' && REGION_ART.indexOf(id) >= 0) return 'assets/images/regions/img-' + id + '-landscape.webp';
    if (table === 'nations' && NATION_ART[id]) return 'assets/images/nations/' + NATION_ART[id] + '.webp';
    if (table === 'nations' && SIGILS.indexOf(id) >= 0) return { src: 'assets/images/sigils/sigil-' + id + '.svg', sigil: true };
    return '';
  }
  var WORLD = [];          // flat list of {cat, id, name, image, blurb}
  var worldCat = 'all';
  var worldLoaded = false;

  function loadWorld() {
    return Promise.all(CATS.map(function (c) {
      return safe(rows(c.table || c.key, 'select=' + c.sel + '&player_facing=eq.true&order=name')).then(function (list) {
        return (c.keep ? list.filter(c.keep) : list).map(function (r) {
          var art = r.image || localArt(c.table || c.key, r.id);
          return { cat: c, id: r.id, name: r.name || r.id, image: art.src || art, sigil: !!art.sigil, blurb: r.summary || r.description || r.role || '' };
        });
      });
    })).then(function (lists) {
      WORLD = [].concat.apply([], lists);
      worldLoaded = true;
    });
  }

  function catCount(key) { return WORLD.filter(function (e) { return key === 'all' || e.cat.key === key; }).length; }

  function renderCats() {
    var all = '<button type="button" class="hub-chip' + (worldCat === 'all' ? ' on' : '') + '" data-cat="all" role="tab" aria-selected="' + (worldCat === 'all') + '">' + icon('spark', 15) + 'Everything<b>' + WORLD.length + '</b></button>';
    document.getElementById('hub-cats').innerHTML = all + CATS.map(function (c) {
      var n = catCount(c.key); if (!n) return '';
      var on = worldCat === c.key;
      return '<button type="button" class="hub-chip' + (on ? ' on' : '') + '" data-cat="' + c.key + '" role="tab" aria-selected="' + on + '">' + icon(c.icon, 15) + esc(c.label) + '<b>' + n + '</b></button>';
    }).join('');
    document.getElementById('hub-home-cats').innerHTML = CATS.map(function (c) {
      var n = catCount(c.key); if (!n) return '';
      return '<a class="hub-chip" href="#world/' + c.key + '">' + icon(c.icon, 18) + esc(c.label) + '<b>' + n + '</b></a>';
    }).join('');
  }

  function clip(s, n) { s = String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : s; }

  function entCard(e) {
    var art = e.image
      ? '<img src="' + esc(e.image) + '" alt="" loading="lazy"' + (e.sigil ? ' class="hub-ent-sigil"' : '') + '>'
      : '<span class="hub-ent-ph">' + icon(e.cat.icon, 34) + '</span>';
    return '<a class="hub-ent" href="' + WIKI + '#' + e.cat.route + '/' + encodeURIComponent(e.id) + '" target="_blank" rel="noopener">'
      + '<span class="hub-ent-art">' + art + '<span class="hub-ent-kind">' + icon(e.cat.icon, 13) + esc(e.cat.label) + '</span></span>'
      + '<span class="hub-ent-body"><span class="hub-ent-name">' + esc(e.name) + '</span>'
      + (e.blurb ? '<span class="hub-ent-blurb">' + esc(clip(e.blurb, 110)) + '</span>' : '')
      + '</span></a>';
  }
  // Entries with art first, then the rest, each in name order.
  function artFirst(a, b) { return (!!b.image - !!a.image) || a.name.localeCompare(b.name); }

  function renderWorld() {
    var q = document.getElementById('hub-search').value.trim().toLowerCase();
    var grid = document.getElementById('hub-world-grid');
    var list = WORLD.filter(function (e) {
      if (worldCat !== 'all' && e.cat.key !== worldCat) return false;
      if (!q) return true;
      return e.name.toLowerCase().indexOf(q) >= 0 || e.blurb.toLowerCase().indexOf(q) >= 0;
    });
    var count = document.getElementById('hub-world-count');
    if (!q && worldCat === 'all') {
      // Overview: one short shelf per kind, each with a "See all" chip.
      grid.className = 'hub-shelves';
      grid.innerHTML = CATS.map(function (c) {
        var items = WORLD.filter(function (e) { return e.cat.key === c.key; }).sort(artFirst);
        if (!items.length) return '';
        return '<section class="hub-shelf"><div class="hub-section-head"><h2 class="hub-eyebrow hub-shelf-title">' + icon(c.icon, 15) + esc(c.label) + '</h2>'
          + (items.length > 6 ? '<a class="hub-more" href="#world/' + c.key + '">See all ' + items.length + icon('arrow', 16) + '</a>' : '')
          + '</div><div class="hub-grid">' + items.slice(0, 6).map(entCard).join('') + '</div></section>';
      }).join('');
      count.textContent = worldLoaded ? WORLD.length + ' entries on the wiki' : 'Loading\u2026';
    } else {
      grid.className = 'hub-grid';
      if (q) {
        // Name matches first (earliest match wins), then the rest.
        list.sort(function (a, b) {
          var an = a.name.toLowerCase().indexOf(q), bn = b.name.toLowerCase().indexOf(q);
          an = an < 0 ? 99 : an; bn = bn < 0 ? 99 : bn;
          return an - bn || artFirst(a, b);
        });
      } else list.sort(artFirst);
      grid.innerHTML = list.map(entCard).join('');
      count.textContent = !worldLoaded ? 'Loading\u2026' : list.length + (list.length === 1 ? ' entry' : ' entries') + (q ? ' match \u201c' + q + '\u201d' : '');
    }
    document.getElementById('hub-world-empty').hidden = !!list.length || !worldLoaded;
    renderCats();
  }

  // ── Home: clock, next session, location, party ───────────────────────
  function renderWhen(clock, sessions) {
    var bits = [];
    var C = window.AnavaleCal;
    if (clock && typeof clock.minutes === 'number' && C) {
      var p = C.parts(clock.minutes);
      bits.push('<span class="hub-when-i">' + C.periodIconSvg(p.periodIdx) + esc(C.dateStr(p)) + ', ' + esc(C.clockStr(p.minOfDay)) + '</span>');
    }
    var next = sessions.filter(function (s) { return s.session_status === 'in_progress'; })[0]
      || sessions.filter(function (s) { return s.session_status === 'next_session'; })[0];
    var done = sessions.filter(function (s) { return s.session_status === 'completed'; }).length;
    if (next) {
      var live = next.session_status === 'in_progress';
      if (!next.session_date) bits.push('<span class="hub-pill' + (live ? ' hub-pill--live' : '') + '">' + (live ? 'Playing now: ' : 'Up next: ') + 'Session ' + next.session_number + '</span>');
      document.getElementById('hub-run-label').textContent = (live ? 'Back to Session ' : 'Run Session ') + next.session_number;
    }
    startCountdown(next);
    if (done) bits.push('<span class="hub-when-dim">' + done + ' session' + (done === 1 ? '' : 's') + ' played</span>');
    document.getElementById('hub-when').innerHTML = bits.join('') || '<span class="hub-when-dim">Campaign clock unavailable</span>';
  }

  // ── Countdown to the next session ────────────────────────────────────
  // session_notes.session_date is a plain date (no start time is stored),
  // so the countdown runs to the start of that day in the DM's own time
  // zone. On the day itself it says so; a passed date asks for a new one.
  var countTimer = null;
  function startCountdown(next) {
    var box = document.getElementById('hub-count');
    clearInterval(countTimer);
    if (!next || !next.session_date) { box.hidden = true; return; }
    var d = String(next.session_date).split('-').map(Number);
    var target = new Date(d[0], d[1] - 1, d[2]);
    var dayEnd = new Date(d[0], d[1] - 1, d[2] + 1);
    var nice = target.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var live = next.session_status === 'in_progress';
    var label = document.getElementById('hub-count-label');
    var tiles = document.getElementById('hub-count-tiles');
    document.getElementById('hub-count-date').textContent = nice;
    box.hidden = false;
    function tile(n, l) { return '<span class="hub-count-tile"><b>' + n + '</b><span>' + l + '</span></span>'; }
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function tick() {
      var now = new Date();
      var ms = target - now;
      box.classList.remove('hub-count--today', 'hub-count--late');
      if (live) {
        label.textContent = 'Session ' + next.session_number + ' is being played';
        tiles.innerHTML = '<span class="hub-count-msg">' + icon('play', 20) + 'Playing now</span>';
        box.classList.add('hub-count--today'); clearInterval(countTimer); return;
      }
      if (ms <= 0 && now < dayEnd) {
        label.textContent = 'Session ' + next.session_number + ' is today';
        tiles.innerHTML = '<span class="hub-count-msg">' + icon('spark', 20) + 'Game day!</span>';
        box.classList.add('hub-count--today'); return;
      }
      if (ms <= 0) {
        label.textContent = 'Session ' + next.session_number + ' date has passed';
        tiles.innerHTML = '<a class="hub-btn hub-btn--dark" href="dm.html#sessions" target="_blank" rel="opener">' + icon('cards', 16) + 'Set a new date</a>';
        box.classList.add('hub-count--late'); clearInterval(countTimer); return;
      }
      var s = Math.floor(ms / 1000);
      var days = Math.floor(s / 86400), hrs = Math.floor(s % 86400 / 3600), min = Math.floor(s % 3600 / 60), sec = s % 60;
      label.textContent = 'Session ' + next.session_number + ' starts in';
      tiles.innerHTML = tile(days, days === 1 ? 'day' : 'days') + tile(pad(hrs), 'hrs') + tile(pad(min), 'min') + tile(pad(sec), 'sec');
      box.setAttribute('aria-label', 'Session ' + next.session_number + ' in ' + days + ' days, ' + hrs + ' hours and ' + min + ' minutes');
    }
    tick();
    countTimer = setInterval(tick, 1000);
  }

  function renderLocation(clock, regions) {
    var box = document.getElementById('hub-loc');
    if (!clock || !clock.party_location_id) { box.hidden = true; return Promise.resolve(); }
    var col = clock.party_location_collection === 'pois' ? 'pois' : 'cities';
    return safe(rows(col, 'select=id,name,image,summary,region' + '&id=eq.' + encodeURIComponent(clock.party_location_id))).then(function (r) {
      var loc = r[0];
      if (!loc) { box.hidden = true; return; }
      var route = col === 'pois' ? 'poi' : 'city';
      var reg = regions.filter(function (x) { return x.id === (loc.region || clock.region); })[0];
      document.getElementById('hub-loc-name').textContent = loc.name;
      document.getElementById('hub-loc-sub').textContent = (reg ? reg.name + '. ' : '') + clip(loc.summary, 150);
      if (loc.image) document.getElementById('hub-loc-img').style.backgroundImage = 'url("' + loc.image.replace(/"/g, '%22') + '")';
      var acts = '<a class="hub-btn" href="' + WIKI + '#' + route + '/' + encodeURIComponent(loc.id) + '" target="_blank" rel="noopener">' + icon('book', 16) + 'Wiki page</a>';
      if (loc.id === 'gobblewump-crossing') acts += '<a class="hub-btn hub-btn--dark" href="maps/gobblewump-crossing.html?dm=1" target="_blank" rel="noopener">' + icon('map', 16) + 'Town map</a>';
      document.getElementById('hub-loc-actions').innerHTML = acts;
    });
  }

  function sheetUrl(token) {
    return new URL('sheet/?token=' + encodeURIComponent(token), location.href.split('#')[0]).href;
  }

  function renderParty(pcs, sheets, photos, classes, species) {
    var box = document.getElementById('hub-party');
    if (!pcs.length) { box.innerHTML = '<div class="hub-panel hub-pc hub-pc--empty">No player characters yet.</div>'; return; }
    function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
    box.innerHTML = pcs.map(function (pc) {
      var sh = sheets.filter(function (s) { return s.character_id === pc.id; })[0] || {};
      var ph = photos.filter(function (s) { return s.character_id === pc.id; })[0];
      var img = ph && ph.storage_path ? SB + '/storage/v1/object/public/character-photos/' + ph.storage_path : '';
      var max = Math.max(1, (parseInt(sh.hp_max, 10) || 0) + (parseInt(sh.hp_max_modifier, 10) || 0));
      var cur = Math.max(0, parseInt(sh.hp_current, 10) || 0);
      var pct = Math.min(100, Math.round(cur / max * 100));
      var cls = byId(classes, pc.class_id), sp = byId(species, pc.species);
      var line = 'Level ' + (pc.level || 1) + ' ' + (cls ? cls.name : (pc.class_id || '')) + (sp ? ' \u00b7 ' + sp.name : '');
      var url = sheetUrl(pc.token);
      var hpTone = pct <= 25 ? ' hub-hp--low' : pct <= 50 ? ' hub-hp--mid' : '';
      return '<article class="hub-panel hub-pc">'
        + '<a class="hub-pc-por" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="Open ' + esc(pc.name) + '\'s sheet">'
        + (img ? '<img loading="lazy" decoding="async" src="' + esc(window.anvThumb ? anvThumb(img) : img) + '" alt="">' : '<span class="hub-pc-ph">' + icon('person', 40) + '</span>') + '</a>'
        + '<div class="hub-pc-body">'
        + '<div class="hub-pc-cls">' + esc(line) + '</div>'
        + '<div class="hub-pc-name">' + esc(pc.name) + '</div>'
        + '<div class="hub-hp' + hpTone + '"><span class="hub-hp-l">HP</span><b>' + cur + '</b><span class="hub-hp-m">/ ' + max + '</span>'
        + '<span class="hub-hp-bar"><i style="width:' + pct + '%"></i></span></div>'
        + '<div class="hub-pc-acts">'
        + '<a class="hub-btn" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon('sheet', 16) + 'Open sheet</a>'
        + '<button type="button" class="hub-btn hub-btn--dark" data-copy="' + esc(url) + '" data-who="' + esc(pc.name) + '">' + icon('copy', 16) + 'Copy link</button>'
        + '</div></div></article>';
    }).join('');
  }

  function renderTools() {
    document.getElementById('hub-tools').innerHTML = TOOLS.map(function (t) {
      // rel="opener": the new tab copies this tab's sessionStorage, so the
      // DM password entered here carries over and DM Tools doesn't ask again.
      return '<a class="hub-panel hub-tool hub-tone--' + t.tone + '" href="' + t.href + '" target="_blank" rel="opener">'
        + '<span class="hub-tool-ic">' + icon(t.icon, 24) + '</span>'
        + '<span class="hub-tool-body"><span class="hub-tool-name">' + esc(t.name) + '</span><span class="hub-tool-desc">' + esc(t.desc) + '</span></span>'
        + '<span class="hub-tool-go">' + icon('arrow', 18) + '</span></a>';
    }).join('');
    document.getElementById('hub-player-pages').innerHTML = PLAYER_PAGES.map(function (t) {
      return '<a class="hub-card" href="' + t.href + '" target="_blank" rel="noopener">'
        + '<span class="hub-card-img" style="background-image:url(\'' + t.img + '\')' + (t.pos ? ';background-position:' + t.pos : '') + '"></span>'
        + '<span class="hub-card-body"><span class="hub-card-name">' + esc(t.name) + icon('ext', 15) + '</span><span class="hub-card-desc">' + esc(t.desc) + '</span></span></a>';
    }).join('');
  }

  function renderPages(pcs) {
    function row(href, name, note, ic) {
      var abs = new URL(href, location.href.split('#')[0]).href;
      return '<div class="hub-link">' + '<span class="hub-link-ic">' + icon(ic, 18) + '</span>'
        + '<a href="' + esc(href) + '" target="_blank" rel="' + (/^https?:/.test(href) ? 'noopener' : 'opener') + '" class="hub-link-main"><span class="hub-link-name">' + esc(name) + '</span><span class="hub-link-note">' + esc(note) + '</span></a>'
        + '<button type="button" class="hub-icon-btn" data-copy="' + esc(abs) + '" data-who="' + esc(name) + '" aria-label="Copy link to ' + esc(name) + '">' + icon('copy', 16) + '</button></div>';
    }
    var groups = [
      { title: 'DM only', items: TOOLS.map(function (t) { return [t.href, 'DM Tools: ' + t.name, t.desc, t.icon]; }).concat([['hub.html', 'DM Hub', 'This page.', 'home']]) },
      { title: 'Players', items: PLAYER_PAGES.map(function (t) { return [t.href, t.name, t.desc, 'globe']; }) },
      { title: 'Character sheets', items: pcs.map(function (pc) { return [sheetUrl(pc.token), pc.name, 'This player\'s own sheet. Only send it to them.', 'sheet']; }) },
      { title: 'Wiki pages', items: [
        [WIKI + '#gigglegloom', 'Gigglegloom', 'The four elemental types.', 'spark'],
        [WIKI + '#color', 'Color and the Dimming', 'What color is and what is draining it.', 'sun'],
        [WIKI + '#gods', 'Gods', 'Faiths and the beings behind them.', 'temple'],
        [WIKI + '#rumors', 'Rumours', 'What people are saying.', 'users']
      ] },
      { title: 'Behind the scenes', items: [['https://github.com/carlosknightiii/anavale-wiki', 'GitHub repo', 'The site\'s code and history.', 'code']] }
    ];
    document.getElementById('hub-pages').innerHTML = groups.map(function (g) {
      if (!g.items.length) return '';
      return '<section class="hub-panel hub-pages-group"><h2 class="hub-eyebrow">' + esc(g.title) + '</h2>'
        + g.items.map(function (i) { return row(i[0], i[1], i[2], i[3]); }).join('') + '</section>';
    }).join('');
  }

  // ── Views (hash: #home, #world, #world/<table>, #pages) ──────────────
  function route() {
    var h = (location.hash || '#home').slice(1).split('/');
    var view = ['home', 'world', 'pages'].indexOf(h[0]) >= 0 ? h[0] : 'home';
    if (view === 'world' && h[1]) worldCat = CATS.some(function (c) { return c.key === h[1]; }) ? h[1] : 'all';
    document.querySelectorAll('.hub-view').forEach(function (v) { v.hidden = v.id !== 'view-' + view; });
    document.querySelectorAll('.hub-tab').forEach(function (t) {
      var on = t.getAttribute('data-view') === view;
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    if (view === 'world') renderWorld();
    window.scrollTo(0, 0);
  }

  function wire() {
    var search = document.getElementById('hub-search');
    search.addEventListener('input', function () {
      if (!/^#world/.test(location.hash)) { location.hash = '#world'; } else renderWorld();
    });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { search.value = ''; renderWorld(); }
      if (e.key === 'Enter') {
        var first = document.querySelector('#hub-world-grid .hub-ent');
        if (first) first.click();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== search && !/input|textarea/i.test(document.activeElement.tagName)) {
        e.preventDefault(); search.focus();
      }
    });
    document.getElementById('hub-cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      worldCat = b.getAttribute('data-cat');
      history.replaceState(null, '', worldCat === 'all' ? '#world' : '#world/' + worldCat);
      renderWorld();
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]'); if (!b) return;
      var url = b.getAttribute('data-copy'), who = b.getAttribute('data-who');
      var done = function () { toast('Copied the link for ' + who); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); });
      else window.prompt('Copy this link:', url);
    });
    window.addEventListener('hashchange', route);
  }

  function start() {
    document.getElementById('hub-app').hidden = false;
    hydrateIcons();
    renderTools();
    wire();
    route();

    var C = window.AnavaleCal;
    var calReady = C && C.loadConcept ? C.loadConcept(function (t, q) { return rows(t, 'select=*' + q); }) : Promise.resolve();
    var clockP = safe(rows('campaign_clock', 'select=minutes,party_location_collection,party_location_id,region&id=eq.1'));
    var sessP = safe(rows('session_notes', 'select=session_number,session_status,session_date&order=session_number'));
    var regP = safe(rows('regions', 'select=id,name'));

    Promise.all([clockP, sessP, regP, calReady]).then(function (r) {
      var clock = r[0][0];
      renderWhen(clock, r[1]);
      return renderLocation(clock, r[2]);
    });

    safe(rows('player_characters', 'select=id,name,token,level,class_id,species&pc=eq.true&order=name')).then(function (pcs) {
      var ids = pcs.map(function (p) { return '"' + p.id + '"'; }).join(',');
      var inIds = 'character_id=in.(' + ids + ')';
      return Promise.all([
        pcs.length ? safe(rows('character_sheet', 'select=character_id,hp_current,hp_max,hp_max_modifier&' + inIds)) : [],
        pcs.length ? safe(rows('character_photo', 'select=character_id,storage_path&' + inIds)) : [],
        safe(rows('classes', 'select=id,name')),
        safe(rows('species', 'select=id,name'))
      ]).then(function (x) { renderParty(pcs, x[0], x[1], x[2], x[3]); renderPages(pcs); });
    });

    loadWorld().then(function () { renderCats(); if (/^#world/.test(location.hash)) renderWorld(); });
  }

  document.addEventListener('DOMContentLoaded', function () { gate(start); });
})();
