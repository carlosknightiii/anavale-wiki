// ══ NEEDS YOU — js/dm-world-sync.js ═════════════════════════════════
// Shows only the world updates waiting on a yes or no from the DM
// (world_sync_items with a question and no answer). Everything routine is
// handled by the daily check and never listed here.
(function(root) {
  'use strict';
  var el = null;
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
    api('world_sync_items?select=id,target_label,question&status=eq.open&question=not.is.null&dm_answer=is.null&order=created_at&limit=100').then(function(rows) {
      if (!rows.length) { body.innerHTML = '<p class="ws-empty">Nothing needs you.</p>'; return; }
      body.innerHTML = '<ul>' + rows.map(function(r) {
        return '<li data-id="' + esc(r.id) + '"><div class="ws-what"><b>' + esc(r.question) + '</b><span>' + esc(r.target_label) + '</span></div>'
          + '<div class="ws-answers"><button type="button" class="ws-btn" data-answer="yes">Yes</button><button type="button" class="ws-btn" data-answer="no">No</button></div></li>';
      }).join('') + '</ul>';
    }).catch(function() { body.innerHTML = '<p class="ws-empty">Could not load. Close and try again.</p>'; });
  }
  function answer(btn) {
    var li = btn.closest('li');
    api('world_sync_items?id=eq.' + encodeURIComponent(li.getAttribute('data-id')), { method: 'PATCH', body: JSON.stringify({ dm_answer: btn.getAttribute('data-answer') }) })
      .then(load).catch(function() { btn.textContent = 'Try again'; });
  }
  function close() { if (el) { el.remove(); el = null; document.removeEventListener('keydown', onKey); } }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function open() {
    close();
    el = document.createElement('div');
    el.className = 'ws-overlay';
    el.innerHTML = '<div class="ws-panel" role="dialog" aria-modal="true" aria-label="Needs you"><header><h2>Needs You</h2>'
      + '<button type="button" class="ws-btn" data-close>Close</button></header>'
      + '<div class="ws-body"><p class="ws-empty">Loading&#8230;</p></div></div>';
    el.addEventListener('click', function(e) {
      if (e.target === el || e.target.closest('[data-close]')) close();
      else if (e.target.closest('[data-answer]')) answer(e.target.closest('[data-answer]'));
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    load();
  }
  root.SccWorldSync = { open: open };
})(window);
