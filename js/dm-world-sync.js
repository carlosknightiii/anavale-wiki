// ══ OUT OF DATE — js/dm-world-sync.js ═══════════════════════════════
// Lists world_sync_items: places a world decision touches that have not
// changed yet. The database fills and clears the list (see canon_decisions
// triggers); this page only reads it and records "leave as is" reasons.
(function(root) {
  'use strict';
  var el = null;
  var KIND = { world_characters: 'Character', cities: 'Town', pois: 'Place', nations: 'Nation', regions: 'Region',
    organizations: 'Organization', religions: 'Faith', creatures: 'Creature', items: 'Item', species: 'People',
    world_concepts: 'Concept', quests: 'Quest', field_guide_sessions: 'Field Guide', player_characters: 'Player character', unmapped: 'Check by hand' };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = { apikey: SCC_ANON, Authorization: 'Bearer ' + SCC_ANON, 'Content-Type': 'application/json' };
    return fetch(SCC_URL + '/rest/v1/' + path, opts).then(function(r) {
      if (!r.ok) throw new Error(r.status);
      return r.status === 204 ? null : r.json();
    });
  }
  function load() {
    var body = el.querySelector('.ws-body');
    api('world_sync_items?select=*,canon_decisions(topic,decision)&status=eq.open&order=created_at.desc&limit=500').then(function(rows) {
      el.querySelector('.ws-count').textContent = rows.length ? rows.length + ' to update' : '';
      if (!rows.length) { body.innerHTML = '<p class="ws-empty">Everything is up to date.</p>'; return; }
      var groups = {}, order = [];
      rows.forEach(function(r) {
        var k = r.decision_id;
        if (!groups[k]) { groups[k] = []; order.push(k); }
        groups[k].push(r);
      });
      body.innerHTML = order.map(function(k) {
        var g = groups[k], d = g[0].canon_decisions || {};
        return '<section class="ws-group"><h3>' + esc(d.topic) + '</h3><p class="ws-decision">' + esc(d.decision) + '</p><ul>'
          + g.map(function(r) {
            return '<li data-id="' + esc(r.id) + '"><div class="ws-what"><b>' + esc(r.target_label) + '</b><span>'
              + esc(KIND[r.target_table] || r.target_table) + ' · ' + esc(r.reason) + '</span></div>'
              + '<button type="button" class="ws-btn" data-leave>Leave as is</button></li>';
          }).join('') + '</ul></section>';
      }).join('');
    }).catch(function() { body.innerHTML = '<p class="ws-empty">Could not load the list. Close and try again.</p>'; });
  }
  function askReason(li) {
    if (li.querySelector('form')) return;
    var f = document.createElement('form');
    f.className = 'ws-leave';
    f.innerHTML = '<input type="text" required maxlength="200" placeholder="Why it needs no change" aria-label="Why it needs no change"><button type="submit" class="ws-btn">Save</button>';
    f.addEventListener('submit', function(e) {
      e.preventDefault();
      var note = f.querySelector('input').value.trim();
      if (!note) return;
      api('world_sync_items?id=eq.' + encodeURIComponent(li.getAttribute('data-id')), { method: 'PATCH', body: JSON.stringify({ status: 'left', note: note }) })
        .then(load).catch(function() { f.querySelector('button').textContent = 'Try again'; });
    });
    li.appendChild(f);
    f.querySelector('input').focus();
  }
  function close() { if (el) { el.remove(); el = null; document.removeEventListener('keydown', onKey); } }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function open() {
    close();
    el = document.createElement('div');
    el.className = 'ws-overlay';
    el.innerHTML = '<div class="ws-panel" role="dialog" aria-modal="true" aria-label="Out of date"><header><h2>Out of Date</h2><span class="ws-count"></span>'
      + '<button type="button" class="ws-btn" data-close>Close</button></header>'
      + '<p class="ws-help">Places a world decision touches that have not changed since. An item clears itself when its record changes.</p>'
      + '<div class="ws-body"><p class="ws-empty">Loading&#8230;</p></div></div>';
    el.addEventListener('click', function(e) {
      if (e.target === el || e.target.closest('[data-close]')) close();
      else if (e.target.closest('[data-leave]')) askReason(e.target.closest('li'));
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    load();
  }
  root.SccWorldSync = { open: open };
})(window);
