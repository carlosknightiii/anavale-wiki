/* DM Tools header: dropdown menus, player sheet links, breadcrumbs and the
   page title. Loaded after dm.html's own script; it reads that script's state
   (CURRENT_TAB, SCC_*) and wraps the few functions that change the page. */
(function () {
  var header = document.querySelector('.dm-shell-header');
  if (!header) return;
  var nav = header.querySelector('.dmh-nav');
  var burger = header.querySelector('.dmh-burger');
  var groups = [].slice.call(header.querySelectorAll('.dmh-group'));
  var narrow = window.matchMedia('(max-width: 1040px)');
  var pinned = null, timer = null;

  // ── Menus ────────────────────────────────────────────────
  function show(group) {
    groups.forEach(function (g) {
      var on = g === group;
      g.classList.toggle('open', on);
      g.querySelector('.dmh-link').setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (group && group.id === 'dmh-sheets') loadSheets();
  }
  function closeAll() {
    clearTimeout(timer);
    pinned = null;
    show(null);
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
  groups.forEach(function (g) {
    // Hover opens; a click keeps it open, a second click closes it.
    g.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || narrow.matches) return;
      clearTimeout(timer);
      if (!g.classList.contains('open')) { pinned = null; show(g); }
    });
    g.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse' || narrow.matches) return;
      clearTimeout(timer);
      timer = setTimeout(function () { pinned = null; show(null); }, 220);
    });
    g.querySelector('.dmh-link').addEventListener('click', function () {
      clearTimeout(timer);
      if (pinned === g) { pinned = null; show(null); }
      else { pinned = g; show(g); }
    });
  });
  burger.addEventListener('click', function () {
    var on = !nav.classList.contains('open');
    nav.classList.toggle('open', on);
    burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) loadSheets();
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dmh-nav, .dmh-burger, .dm-crumbs')) closeAll();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

  // ── Player sheets ────────────────────────────────────────
  var EXT = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M19 14v6H4V5h6"/></svg>';
  var sheets = null;
  function loadSheets() {
    if (sheets) return;
    var box = document.getElementById('dmh-sheets-menu');
    var base = 'https://ebppsgaftzyvftemfeom.supabase.co/storage/v1/object/public/character-photos/';
    sheets = sccFetch('player_characters', '&pc=eq.true&order=created_at.asc&select=id,name,token').then(function (pcs) {
      if (!Array.isArray(pcs) || !pcs.length) throw new Error('none');
      var ids = pcs.map(function (p) { return p.id; }).join(',');
      return sccFetch('character_photo', '&character_id=in.(' + ids + ')').then(function (rows) {
        var pics = {};
        (Array.isArray(rows) ? rows : []).forEach(function (r) { if (r.storage_path) pics[r.character_id] = anvThumb(base + r.storage_path); });
        box.innerHTML = pcs.map(function (pc) {
          var first = String(pc.name || '').split(' ')[0];
          var pic = pics[pc.id] ? '<img src="' + sccEsc(pics[pc.id]) + '" alt="" loading="lazy">' : '<i></i>';
          return '<a class="dmh-item" target="_blank" rel="noopener" href="' + sccEsc(sccPlayerSheetUrl(pc)) + '" title="' + sccEsc(pc.name) + '">'
            + '<span class="dmh-pc">' + pic + sccEsc(first) + '</span>' + EXT + '</a>';
        }).join('');
      });
    }).catch(function () {
      sheets = null; // try again next time the menu opens
      box.innerHTML = '<div class="dmh-note">Could not load characters.</div>';
    });
  }

  // ── Where to go ──────────────────────────────────────────
  function onSession(panel) {
    if (SCC_VIEWING_HISTORY) { sccClearAuditMode(); SCC_VIEWING_HISTORY = false; }
    switchTab('session');
    if (CURRENT_TAB !== 'session') return; // unsaved form, DM chose to stay
    sccSwitchPanel(panel);
    if (panel === 'live') sccLiveSwitchSection('fieldguide');
  }
  function go(where) {
    closeAll();
    // Leaving an entry that is being edited: reset the form, like its old Back button did.
    if (CURRENT_TAB === 'add' && PENDING_EDIT_ID) {
      if (!confirmTabSwitch('manage')) return;
      cmCancelEdit();
    }
    if (where === 'upcoming') onSession('live');
    else if (where === 'combat') {
      onSession('combat');
      // Whatever screen the Combat page was left on, the menu means the list.
      if (window.CombatSetup) window.CombatSetup.list();
    }
    else switchTab(where);
    // A tab opened from a link (Start Combat) keeps that link in its address;
    // drop it so a reload stays on the page picked here.
    if (location.search) history.replaceState(history.state, '', location.pathname);
    window.scrollTo(0, 0);
    update();
  }
  header.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go]');
    if (el) go(el.getAttribute('data-go'));
    else if (e.target.closest('a.dmh-item, a.dmh-link')) closeAll();
  });

  // ── Breadcrumb and title ─────────────────────────────────
  var SEP = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
  var crumbsEl = document.getElementById('dm-crumbs');
  var titleEl = document.getElementById('dm-page-title');
  var actionEl = document.getElementById('dm-page-action');
  var lastHtml = '';

  function menu(label, id) { return { t: label, run: function () {
    var g = document.getElementById(id);
    if (narrow.matches) { nav.classList.add('open'); burger.setAttribute('aria-expanded', 'true'); }
    else { pinned = g; show(g); }
  } }; }
  var SESSIONS = function () { return menu('Sessions', 'dmh-sessions'); };
  var MANAGE = function () { return menu('Manage', 'dmh-manage'); };
  function link(label, where) { return { t: label, run: function () { go(where); } }; }

  function currentNum() {
    var all = (typeof SCC_ALL_SESSIONS !== 'undefined' && SCC_ALL_SESSIONS) || [];
    var s = all.find(function (x) { return x.session_status === 'in_progress'; })
      || all.find(function (x) { return x.session_status === 'next_session'; });
    return s ? s.session_number : null;
  }

  // { trail: [...parents, current], title, section, action }
  function page() {
    var tab = CURRENT_TAB;
    if (tab === 'sessions') return { trail: [SESSIONS()], title: 'All Sessions', section: 'sessions', action: ['+ Add Session', function () { sccOpenAddSessionModal(); }] };
    if (tab === 'manage') return { trail: [MANAGE()], title: 'All Entities', section: 'manage', action: ['+ New Entry', function () { switchTab('add'); update(); }] };
    if (tab === 'quests') return { trail: [MANAGE()], title: 'All Quests', section: 'manage' };
    if (tab === 'players') return { trail: [MANAGE()], title: 'All Players', section: 'manage' };
    if (tab === 'add') {
      var label = document.getElementById('dm-edit-mode-label');
      var editing = PENDING_EDIT_ID && label ? label.textContent.replace(/^Editing:\s*/, '') : '';
      return { trail: [MANAGE(), link('All Entities', 'manage')], title: editing || 'New Entry', section: 'manage' };
    }
    var combat = document.getElementById('scc-panel-combat');
    if (combat.classList.contains('active')) {
      var h2 = combat.querySelector('.acs-head h2');
      var sub = h2 && h2.textContent !== 'Saved Encounters' ? h2.textContent : '';
      return sub
        ? { trail: [MANAGE(), link('All Combat Encounters', 'combat')], title: sub, section: 'manage', ownTitle: true }
        : { trail: [MANAGE()], title: 'All Combat Encounters', section: 'manage' };
    }
    var num = Number((document.getElementById('scc-session-number') || {}).value) || null;
    var past = SCC_VIEWING_HISTORY || (num && currentNum() && num !== currentNum());
    if (past) return { trail: [SESSIONS(), link('All Sessions', 'sessions')], title: 'Session ' + num, section: 'sessions' };
    return { trail: [SESSIONS()], title: 'Field Guide', crumb: 'Upcoming Session', section: 'sessions' };
  }

  function update() {
    var p = page();
    var here = p.crumb || p.title;
    var html = p.trail.map(function (c, i) { return '<button type="button" data-i="' + i + '">' + sccEsc(c.t) + '</button>' + SEP; }).join('')
      + '<span aria-current="page">' + sccEsc(here) + '</span>';
    if (html !== lastHtml) { crumbsEl.innerHTML = html; lastHtml = html; }
    crumbsEl.onclick = function (e) {
      var b = e.target.closest('button[data-i]');
      if (b) p.trail[Number(b.getAttribute('data-i'))].run();
    };
    if (titleEl.textContent !== p.title) titleEl.textContent = p.title;
    actionEl.hidden = !p.action;
    titleEl.parentNode.hidden = !!p.ownTitle;
    if (p.action) { actionEl.textContent = p.action[0]; actionEl.onclick = p.action[1]; }
    groups.forEach(function (g) { g.querySelector('.dmh-link').classList.toggle('active', g.id === 'dmh-' + p.section); });
  }

  // Every way of changing page goes through one of these.
  ['switchTab', 'sccSwitchPanel', 'sccUpdateHeaderSub', 'sccUpdateHeaderSubHistory', 'sccSetSessionDisplay', 'sccRenderSessionsList', 'cmEditEntry', 'cmCancelEdit'].forEach(function (name) {
    var original = window[name];
    if (typeof original !== 'function') return;
    window[name] = function () {
      var out = original.apply(this, arguments);
      update();
      return out;
    };
  });
  // The combat page redraws itself (list, ready screen, Create Fight).
  var combatPanel = document.getElementById('scc-panel-combat');
  new MutationObserver(function () { if (CURRENT_TAB === 'session') update(); })
    .observe(combatPanel, { childList: true, subtree: true });
  update();
})();
