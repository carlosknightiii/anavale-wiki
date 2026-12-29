/* Opens the combat screen over DM Tools: loads what it needs, keeps the fight saved on this
   computer (so a reload resumes it), mirrors player HP and conditions with their sheets, and
   hands the loot out when the DM finishes. Uses dm.html's own helpers for every write. */
(function () {
  'use strict';
  var KEY = 'anv-combat-';
  var CONDNAME = { fading: 'Fading Stage 1', drained: 'Color-Drained' };
  var open = null;

  function condNames(keys) { return keys.map(function (k) { return CONDNAME[k] || k.charAt(0).toUpperCase() + k.slice(1); }); }
  function condKeys(list) { return (Array.isArray(list) ? list : []).map(function (n) { return String(n).toLowerCase().replace(/[^a-z]/g, '').replace('fadingstage1', 'fading').replace('colordrained', 'drained'); }); }
  function read(id) { try { return JSON.parse(localStorage.getItem(KEY + id)); } catch (e) { return null; } }
  function write(id, v) { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch (e) { /* private window: the fight just is not kept */ } }
  function drop(id) { try { localStorage.removeItem(KEY + id); } catch (e) { /* nothing to remove */ } }
  function byId(list) { var m = {}; (list || []).forEach(function (x) { m[x.id] = x; }); return m; }
  function small(url) { return url && typeof anvThumb === 'function' ? anvThumb(url) : (url || ''); }

  /* cfg: { id, name, combatants (staged rows, with .initiative), events, session, onClose, onRestart, onDone } */
  function start(cfg) {
    close();
    var saved = read(cfg.id);
    if (saved && saved.final) { drop(cfg.id); saved = null; }
    if (saved && saved.combatants) { cfg.combatants = saved.combatants; }
    var pcIds = cfg.combatants.filter(function (c) { return c.isPC; }).map(function (c) { return c.id; });
    var inList = '&character_id=in.(' + pcIds.map(encodeURIComponent).join(',') + ')';
    return Promise.all([
      fetch('js/combat/screen.tpl.html?v=3').then(function (r) { if (!r.ok) throw new Error('template'); return r.text(); }),
      pcIds.length ? sccFetch('character_sheet', inList) : Promise.resolve([]),
      sccFetch('spells', ''),
      (window.CHARACTERS && window.CHARACTERS.length) ? Promise.resolve(window.CHARACTERS) : sccFetch('world_characters', '')
    ]).then(function (res) {
      var sheets = res[1], spells = res[2], characters = res[3];
      if (!Array.isArray(sheets) || !Array.isArray(spells)) throw new Error('data');
      var items = window.ITEMS || [];
      var sheetMap = {};
      sheets.forEach(function (s) {
        var pc = SCC_PLAYERS.filter(function (p) { return p.id === s.character_id; })[0];
        s.ac = sccComputePcAC(pc, s);
        sheetMap[s.character_id] = s;
      });
      var data = CombatData.build({
        encounter: { id: cfg.id, name: cfg.name, combatants: cfg.combatants, events: cfg.events },
        creatures: window.CREATURES || [], characters: characters, players: SCC_PLAYERS, sheets: sheets,
        photos: SCC_PLAYER_PHOTOS, items: items
      });
      if (data.missing.length) showDMToast('Left out, not found: ' + data.missing.join(', '), 'error');

      // Each live fighter's initiative is its staged row's roll, numbered the same way build() numbers them.
      var rolls = {}, counts = {};
      cfg.combatants.forEach(function (row) {
        if (row.isPC) { rolls[row.id] = row.initiative; return; }
        for (var i = 0; i < Math.max(1, row.qty || 1); i++) rolls[row.id + '#' + (counts[row.id] = (counts[row.id] || 0) + 1)] = row.initiative;
      });
      var thumbs = function (list) { var m = {}; list.forEach(function (x) { m[x.id] = Object.assign({}, x, { image_thumb: small(x.image) }); }); return m; };
      var itemMap = thumbs(items);
      data.loot.forEach(function (l) {
        var it = itemMap[l.id] || {};
        if (!l.img && it.mount_creature_id) {
          var beast = (window.CREATURES || []).filter(function (c) { return c.id === it.mount_creature_id; })[0];
          l.img = beast ? small(beast.image) : '';
        }
        l.note = l.note || it.summary || '';
        l.more = it.cost_gp ? 'Worth ' + it.cost_gp + ' gp' + (l.qty > 1 ? ' each.' : '.') : '';
      });
      var prepared = CombatScreen.prepare({
        data: data, order: CombatData.order(data, rolls), players: byId(SCC_PLAYERS), sheets: sheetMap,
        items: itemMap, spells: thumbs(spells), characters: characters, where: cfg.name
      });
      prepared.saved = saved && saved.state;
      if (saved && saved.state) showDMToast('Picked up the fight where you left it. The red arrow starts it over.', 'success');
      mount(cfg, prepared, res[0], sheetMap);
    }).catch(function (e) {
      console.error('combat screen', e);
      showDMToast('The combat screen could not load. Check the connection and press Start Combat again.', 'error');
      close();
      if (cfg.onFail) cfg.onFail();
    });
  }

  function mount(cfg, prepared, tplHtml, sheetMap) {
    var wrap = document.createElement('div');
    wrap.id = 'anv-combat';
    wrap.innerHTML = '<div id="anv-combat-stage"></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('anv-combat-open');
    var stage = wrap.firstChild;
    function fit() {
      var s = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      stage.style.transform = 'translate(' + Math.round((window.innerWidth - 1440 * s) / 2) + 'px,' + Math.round((window.innerHeight - 900 * s) / 2) + 'px) scale(' + s + ')';
    }
    fit();
    window.addEventListener('resize', fit);

    var doc = new DOMParser().parseFromString(tplHtml, 'text/html');
    var xdc = doc.querySelector('x-dc');
    var helmet = xdc.querySelector('helmet');
    var style = document.createElement('style');
    style.textContent = helmet.querySelector('style').textContent;
    wrap.appendChild(style);
    helmet.remove();
    var tpl = xdc; // stays in the parsed, inert document so its {{ }} picture addresses are never fetched

    var fighters = prepared.fighters;
    var pcs = Object.keys(fighters).filter(function (k) { return fighters[k].pc; });
    var cur = { id: cfg.id, fit: fit, wrap: wrap, timers: [], remote: {}, host: null };
    open = cur;
    pcs.forEach(function (k) { cur.remote[k] = sheetState(sheetMap[fighters[k].ref]); });

    // While the fight is over, the loot lives in one shared list (battle_loot) that the players' sheets
    // show and change too. Without that list (or a connection) the DM screen keeps its own picks.
    var opening = false, unavailable = false, queue = Promise.resolve(), sharedBusy = 0;
    var mounts = prepared.loot.filter(function (l) { return sccLootIsMount({ id: l.id }); }).map(function (l) { return l.id; });
    function take(row) {
      if (open !== cur || !row || row.id !== cur.lootId || !cur.host) return;
      cur.row = row;
      if (row.status === 'open') cur.host.logic.setState({ loot: row.claims, ready: row.ready });
    }
    function change(run) {
      sharedBusy++;
      queue = queue.then(run).then(take).catch(function (e) {
        console.error('loot', e);
        showDMToast('That loot pick did not save. Tap it again.', 'error');
      }).then(function () { sharedBusy--; });
    }
    function share() {
      var logic = cur.host && cur.host.logic;
      if (!logic || !window.LootApi) return;
      var st = logic.state;
      var foes = Object.keys(fighters).filter(function (k) { return fighters[k].team === 'e'; });
      var over = foes.length && foes.every(function (k) { return st.hp[k] === 0; }) && !st.ask;
      if (!over) {
        if (cur.lootId && !st.final) { var gone = cur.lootId; cur.lootId = cur.row = null; window.LootApi.cancel(gone).catch(function () {}); logic.setState({ loot: {}, ready: {} }); }
        return;
      }
      if (cur.lootId || opening || unavailable || (!prepared.loot.length && !prepared.coin.eachCp) || !pcs.length) return;
      opening = true;
      var items = prepared.loot.map(function (l) {
        return { id: l.id, name: l.name, qty: l.qty, img: l.img || '', note: l.note || '', more: l.more || '', text: l.text || '', mount: mounts.indexOf(l.id) >= 0 };
      });
      window.LootApi.open(cfg.id, cfg.session || null, cfg.name, items, prepared.coin.eachCp, pcs.map(function (k) { return fighters[k].ref; })).then(function (row) {
        opening = false;
        if (open !== cur || !row) return;
        cur.lootId = row.id;
        take(row);
      }).catch(function (e) { opening = false; unavailable = e && e.status === 404; console.error('loot', e); });
    }
    cur.timers.push(setInterval(function () {
      share();
      if (cur.lootId && !sharedBusy && !cur.host.logic.state.final) {
        window.LootApi.get(cur.lootId).then(function (row) { if (!sharedBusy) take(row); }).catch(function () {});
      }
    }, 2000));

    var data = Object.assign({}, prepared, {
      shared: function () { return !!cur.lootId; },
      claim: function (character, item, delta) { change(function () { return window.LootApi.claim(cur.lootId, character, item, delta); }); },
      share: function (item) { change(function () { return window.LootApi.share(cur.lootId, item); }); },
      onClose: function () { close(); if (cfg.onClose) cfg.onClose(); },
      onRestart: function () {
        if (cur.lootId) window.LootApi.cancel(cur.lootId).catch(function () {});
        drop(cfg.id);
        close();
        if (cfg.onRestart) cfg.onRestart();
      },
      onFinalize: function (assign, where) {
        if (cur.lootId) queue.then(function () { finalizeShared(cfg, cur, prepared, where, mounts); });
        else finalize(cfg, cur, prepared, assign, where);
      }
    });

    function keep(state) {
      var rec = read(cfg.id) || {};
      rec.combatants = cfg.combatants;
      rec.state = state;
      write(cfg.id, rec);
    }

    window.__combatData = data;
    cur.host = new window.DC.Host(stage, { tpl: tpl, script: 'var Component=window.CombatScreen.component(DCLogic,window.__combatData);' }, {}, {
      beforeMount: function (logic) {
        // Player sheets are the truth for player hit points and conditions, also after a reload.
        var st = logic.state, hp = Object.assign({}, st.hp), temp = Object.assign({}, st.temp), conds = Object.assign({}, st.conds);
        pcs.forEach(function (k) { var r = cur.remote[k]; if (!r) return; hp[k] = r.hp; temp[k] = r.temp; conds[k] = r.conds; });
        logic.state = Object.assign({}, st, { hp: hp, temp: temp, conds: conds });
      },
      onState: function (prev, next) {
        if (cur.fromSheet) { keep(next); return; }
        pcs.forEach(function (k) {
          var patch = {};
          if (prev.hp[k] !== next.hp[k]) patch.hp_current = next.hp[k];
          if ((prev.temp[k] || 0) !== (next.temp[k] || 0)) patch.hp_temp = next.temp[k] || 0;
          if (JSON.stringify(prev.conds[k] || []) !== JSON.stringify(next.conds[k] || [])) patch.conditions = condNames(next.conds[k] || []);
          if (!Object.keys(patch).length) return;
          var ref = fighters[k].ref;
          cur.remote[k] = { hp: next.hp[k], temp: next.temp[k] || 0, conds: next.conds[k] || [] };
          if (SCC_SHEETS[ref]) Object.assign(SCC_SHEETS[ref], patch);
          sccPatch('character_sheet', '?character_id=eq.' + encodeURIComponent(ref), patch).then(function (r) {
            if (!r.ok) showDMToast(fighters[k].short + "'s sheet did not save. Change it again.", 'error');
          }).catch(function () { showDMToast(fighters[k].short + "'s sheet did not save. Change it again.", 'error'); });
        });
        keep(next);
      }
    });

    // Players change their own HP and conditions on their sheets; pick those up.
    if (pcs.length) cur.timers.push(setInterval(function () {
      if (document.hidden) return;
      var ids = pcs.map(function (k) { return encodeURIComponent(fighters[k].ref); }).join(',');
      sccFetch('character_sheet', '&character_id=in.(' + ids + ')').then(function (rows) {
        if (open !== cur || !Array.isArray(rows)) return;
        var logic = cur.host.logic, st = logic.state, hp = {}, temp = {}, conds = {}, changed = false;
        rows.forEach(function (s) {
          var k = pcs.filter(function (p) { return fighters[p].ref === s.character_id; })[0];
          if (!k) return;
          var r = sheetState(s), was = cur.remote[k];
          if (was && was.hp === r.hp && was.temp === r.temp && JSON.stringify(was.conds) === JSON.stringify(r.conds)) return;
          cur.remote[k] = r; hp[k] = r.hp; temp[k] = r.temp; conds[k] = r.conds; changed = true;
        });
        if (!changed) return;
        cur.fromSheet = true;
        logic.setState({ hp: Object.assign({}, st.hp, hp), temp: Object.assign({}, st.temp, temp), conds: Object.assign({}, st.conds, conds) });
        cur.fromSheet = false;
      }).catch(function () { /* next tick tries again */ });
    }, 5000));
    keep(cur.host.logic.state);
  }

  function sheetState(s) {
    return s ? { hp: s.hp_current, temp: s.hp_temp || 0, conds: condKeys(s.conditions) } : null;
  }

  /* Gives out the loot and coin once. What has been granted is recorded as it happens, so a
     failed try can be pressed again without handing anything out twice. */
  function finalize(cfg, cur, prepared, assign, where) {
    var rec = read(cfg.id) || {};
    var done = rec.granted || (rec.granted = {});
    var note = sccLootSourceNote(where, cfg.session);
    var fighters = prepared.fighters;
    var jobs = [];
    function mark(key) { done[key] = 1; var now = read(cfg.id) || rec; now.granted = done; write(cfg.id, now); }
    function job(key, run) {
      jobs.push(function () {
        if (done[key]) return Promise.resolve(true);
        return run().then(function (r) { if (r && r.ok) { mark(key); return true; } return false; }).catch(function () { return false; });
      });
    }
    prepared.loot.forEach(function (l) {
      Object.keys(assign[l.id] || {}).forEach(function (k) {
        var qty = assign[l.id][k];
        var player = fighters[k] && SCC_PLAYERS.filter(function (p) { return p.id === fighters[k].ref; })[0];
        if (!qty || !player) return;
        var item = { id: l.id, name: l.name, quantity: qty };
        job('item:' + l.id + ':' + player.id, function () {
          return sccLootIsMount(item) ? sccLootGrantMounts(item, player)
            : sccPostInventory({ character_id: player.id, token: player.token || '', item_id: l.id, quantity: qty, is_favorite: false, sort_order: 999, dm_granted: true, notes: note });
        });
      });
    });
    if (prepared.coin.eachCp > 0) Object.keys(fighters).filter(function (k) { return fighters[k].pc; }).forEach(function (k) {
      job('coin:' + fighters[k].ref, function () { return sccAdjustGold(fighters[k].ref, prepared.coin.eachCp); });
    });
    // One at a time: inventory stacking reads before it writes.
    var failed = 0;
    jobs.reduce(function (p, j) { return p.then(j).then(function (ok) { if (!ok) failed++; }); }, Promise.resolve()).then(function () {
      if (failed) {
        showDMToast(failed + ' of the loot grants did not save. Press the gold button again; nothing is given twice.', 'error');
        if (cur.host) cur.host.logic.setState({ final: false });
        return;
      }
      drop(cfg.id);
      showDMToast('Loot and coin are in their bags \u2713', 'success');
      close();
      if (cfg.onDone) cfg.onDone();
    });
  }

  /* The database gives every claim out in one step, so a player's last tap either counts or does not;
     only live animals are added from here, as their companions. */
  function finalizeShared(cfg, cur, prepared, where, mounts) {
    var retry = function (text) {
      showDMToast(text, 'error');
      if (cur.host) cur.host.logic.setState({ final: false });
    };
    window.LootApi.finalize(cur.lootId, where).then(function (row) {
      if (!row || row.status !== 'final') { retry('The loot changed. Check it and press the gold button again.'); return; }
      var rec = read(cfg.id) || {}, done = rec.granted || {}, jobs = [];
      mounts.forEach(function (id) {
        var item = prepared.loot.filter(function (l) { return l.id === id; })[0];
        Object.keys(row.claims[id] || {}).forEach(function (pc) {
          var player = SCC_PLAYERS.filter(function (p) { return p.id === pc; })[0];
          var key = 'item:' + id + ':' + pc;
          if (!player || done[key]) return;
          jobs.push(function () {
            return sccLootGrantMounts({ id: id, name: item.name, quantity: row.claims[id][pc] }, player)
              .then(function (r) { if (!r || !r.ok) throw new Error('mount'); }).catch(function () { showDMToast(item.name + ' did not save for ' + player.name + '. Add it from the Players tab.', 'error'); });
          });
        });
      });
      jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () {
        drop(cfg.id);
        showDMToast('Loot and coin are in their bags \u2713', 'success');
        close();
        if (cfg.onDone) cfg.onDone();
      });
    }).catch(function (e) {
      console.error('loot', e);
      retry(/unassigned/.test(e.message) ? 'Someone put an item back. Assign it, then press the gold button again.' : 'The loot did not save. Press the gold button again; nothing is given twice.');
    });
  }

  function close() {
    if (!open) return;
    open.timers.forEach(clearInterval);
    window.removeEventListener('resize', open.fit);
    if (open.host) open.host.destroy();
    open.wrap.remove();
    document.body.classList.remove('anv-combat-open');
    open = null;
  }

  window.CombatHost = { start: start, close: close, saved: function (id) { var r = read(id); return !!(r && r.state); } };
})();
