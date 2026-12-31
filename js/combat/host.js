/* Opens the combat screen over DM Tools: loads what it needs, keeps the fight saved on this
   computer (so a reload resumes it), mirrors player HP and conditions with their sheets, and
   hands the loot out when the DM finishes. Uses dm.html's own helpers for every write. */
(function () {
  'use strict';
  var KEY = 'anv-combat-';
  var CONDNAME = { fading: 'Faded', drained: 'Dimmed' };
  var open = null, starts = 0;

  function condNames(keys) { return keys.map(function (k) { return CONDNAME[k] || k.charAt(0).toUpperCase() + k.slice(1); }); }
  function condKey(n) { var k = String(n).toLowerCase().replace(/[^a-z]/g, ''); return /^(fadingstage|faded$)/.test(k) ? 'fading' : (k === 'colordrained' || k === 'dimmed') ? 'drained' : k; }
  function condKeys(list) { return (Array.isArray(list) ? list : []).map(condKey); }
  function read(id) { try { return JSON.parse(localStorage.getItem(KEY + id)); } catch (e) { return null; } }
  function write(id, v) { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch (e) { /* private window: the fight just is not kept */ } }
  function drop(id) { try { localStorage.removeItem(KEY + id); } catch (e) { /* nothing to remove */ } }
  function byId(list) { var m = {}; (list || []).forEach(function (x) { m[x.id] = x; }); return m; }
  function small(url) { return url && typeof anvThumb === 'function' ? anvThumb(url) : (url || ''); }

  /* cfg: { id, name, combatants (staged rows, with .initiative), events, session, onClose, onRestart, onDone } */
  function start(cfg) {
    close();
    // Two taps on Start must not build two screens: only the last one asked for is drawn.
    var asked = ++starts;
    var saved = read(cfg.id);
    if (saved && saved.final) { drop(cfg.id); saved = null; }
    if (saved && saved.combatants) { cfg.combatants = saved.combatants; }
    var pcIds = cfg.combatants.filter(function (c) { return c.isPC; }).map(function (c) { return c.id; });
    var inList = '&character_id=in.(' + pcIds.map(encodeURIComponent).join(',') + ')';
    return Promise.all([
      fetch('js/combat/screen.tpl.html?v=8').then(function (r) { if (!r.ok) throw new Error('template'); return r.text(); }),
      pcIds.length ? sccFetch('character_sheet', inList) : Promise.resolve([]),
      sccFetch('spells', ''),
      (window.CHARACTERS && window.CHARACTERS.length) ? Promise.resolve(window.CHARACTERS) : sccFetch('world_characters', '')
    ]).then(function (res) {
      if (asked !== starts) return;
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
        for (var i = 0; i < Math.max(1, row.qty || 1); i++) rolls[row.id + '#' + (counts[row.id] = (counts[row.id] || 0) + 1)] = row.inits && row.inits[i] != null ? row.inits[i] : row.initiative;
      });
      // Late arrivals get their roll once, and keep it if the page is reloaded.
      var held = (saved && saved.reserveRolls) || {};
      Object.keys(data.reserve).forEach(function (id) {
        data.reserve[id].forEach(function (k) {
          if (held[k] == null) held[k] = Math.floor(Math.random() * 20) + 1 + data.fighters[k].initMod;
          rolls[k] = held[k];
        });
      });
      cfg.reserve = data.reserve; cfg.reserveRolls = held;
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
      mount(cfg, prepared, res[0], sheetMap, spells);
    }).catch(function (e) {
      console.error('combat screen', e);
      showDMToast('The combat screen could not load. Check the connection and press Start Combat again.', 'error');
      close();
      if (cfg.onFail) cfg.onFail();
    });
  }

  /* What a drained or amplified place does to the party, one line per Gigglegloom type they have ready. */
  function gloom(fighters, pcs, sheetMap, spells) {
    var concept = sccGgConcept(), map = byId(spells), who = {};
    pcs.forEach(function (k) {
      var ref = fighters[k].ref, sheet = sheetMap[ref] || {};
      var pc = SCC_PLAYERS.filter(function (p) { return p.id === ref; })[0];
      [].concat(sheet.always_prepared_spells || [], sheet.prepared_spells || [], (sheet.learned_spells || []).filter(function (id) { return map[id] && map[id].level === 0; })).forEach(function (id) {
        var type = map[id] && sccGgResolveType(map[id], pc).id;
        if (!type) return;
        var list = who[type] || (who[type] = []);
        if (list.indexOf(fighters[k].short) < 0) list.push(fighters[k].short);
      });
    });
    var out = {};
    Object.keys(SCC_GG_SITUATION_PREFIX).forEach(function (mode) {
      var b = ((concept && concept.situational_behaviors) || []).filter(function (x) { return (x.situation || '').indexOf(SCC_GG_SITUATION_PREFIX[mode]) === 0; })[0];
      out[mode] = Object.keys(who).map(function (type) {
        var e = ((b && b.effects) || []).filter(function (x) { return x.type_id === type; })[0];
        return e ? { n: sccGgTypeName(concept, type), who: who[type].join(', '), text: e.effect } : null;
      }).filter(Boolean);
    });
    return out;
  }

  function mount(cfg, prepared, tplHtml, sheetMap, spells) {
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
    var cur = { id: cfg.id, fit: fit, wrap: wrap, timers: [], remote: {}, pending: {}, chain: {}, host: null };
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
      var over = foes.length && foes.every(function (k) { return st.hp[k] === 0 || (st.fled || {})[k]; }) && !st.ask;
      if (!over) {
        if (cur.lootId && !st.final) { var gone = cur.lootId; cur.lootId = cur.row = null; window.LootApi.cancel(gone).catch(function () {}); logic.setState({ loot: {}, ready: {} }); }
        return;
      }
      if (cur.lootId || opening || unavailable || (!prepared.loot.length && !prepared.coin.eachCp) || !pcs.length) return;
      opening = true;
      var kept = (read(cfg.id) || {}).lootId;
      if (kept) {
        // Reloaded after the list was made: if it was already finalized, finish the job; never start a second list.
        window.LootApi.get(kept).then(function (row) {
          opening = false;
          if (open !== cur) return;
          if (row && row.status === 'open') { cur.lootId = row.id; take(row); return; }
          var rec = read(cfg.id) || {};
          delete rec.lootId; write(cfg.id, rec);
          if (row && row.status === 'final') { cur.lootId = row.id; logic.setState({ loot: row.claims, final: true }); finalizeShared(cfg, cur, prepared, row.where_found, mounts); }
        }).catch(function () { opening = false; });
        return;
      }
      var items = prepared.loot.map(function (l) {
        return { id: l.id, name: l.name, qty: l.qty, img: l.img || '', note: l.note || '', more: l.more || '', text: l.text || '', mount: mounts.indexOf(l.id) >= 0 };
      });
      window.LootApi.open(cfg.id, cfg.session || null, cfg.name, items, prepared.coin.eachCp, pcs.map(function (k) { return fighters[k].ref; })).then(function (row) {
        opening = false;
        if (open !== cur || !row) return;
        cur.lootId = row.id;
        var rec = read(cfg.id) || {};
        rec.lootId = row.id; write(cfg.id, rec);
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
      gg: gloom(fighters, pcs, sheetMap, spells),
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
      onFinalize: function (assign, where, leave) {
        cur.tally();
        if (cur.lootId) queue.then(function () { finalizeShared(cfg, cur, prepared, where, mounts, leave); });
        else finalize(cfg, cur, prepared, assign, where);
      }
    });

    function keep(state) {
      var rec = read(cfg.id) || {};
      rec.combatants = cfg.combatants;
      rec.reserveRolls = cfg.reserveRolls;
      rec.state = state;
      write(cfg.id, rec);
    }

    var tally = function () {
      var st = cur.host.logic.state, extra = [];
      Object.keys(cfg.reserve).forEach(function (id) {
        cfg.reserve[id].forEach(function (k) { if (!(st.away || {})[k] && fighters[k].team === 'e') extra.push({ id: fighters[k].ref, name: fighters[k].name.replace(/ \d+$/, '') }); });
      });
      cfg.arrived = extra;
    };
    cur.tally = tally;

    window.__combatData = data;
    cur.host = new window.DC.Host(stage, { tpl: tpl, script: 'var Component=window.CombatScreen.component(DCLogic,window.__combatData);' }, {}, {
      beforeMount: function (logic) {
        // Player sheets are the truth for player hit points and conditions, also after a reload.
        if (!prepared.saved) {
          var away = {}, pending = {}, order = prepared.order;
          (cfg.events || []).forEach(function (e) {
            (cfg.reserve[e.id] || []).forEach(function (k) { away[k] = true; if (e.trigger === 'round') pending[k] = true; });
          });
          var first = 0;
          while (first < order.length - 1 && away[order[first][0]]) first++;
          logic.state = Object.assign({}, logic.state, { away: away, pending: pending, fired: {}, turn: first });
        }
        var st = logic.state, hp = Object.assign({}, st.hp), temp = Object.assign({}, st.temp), conds = Object.assign({}, st.conds), ds = Object.assign({}, st.ds);
        pcs.forEach(function (k) { var r = cur.remote[k]; if (!r) return; hp[k] = r.hp; temp[k] = r.temp; conds[k] = r.conds; ds[k] = r.ds; });
        logic.state = Object.assign({}, st, { hp: hp, temp: temp, conds: conds, ds: ds });
      },
      onState: function (prev, next) {
        if (!cur.fromSheet) pcs.forEach(function (k) { writeSheet(k, prev, next); });
        keep(next);
        later();
      }
    });
    // Rules run after the change that set them off has been drawn.
    function later() {
      if (cur.queued) return;
      cur.queued = true;
      setTimeout(function () { cur.queued = false; if (open === cur) rules(); }, 0);
    }

    /* "What might happen": joins and flights happen on their own, each once, and can be undone. */
    function rules() {
      var logic = cur.host && cur.host.logic;
      if (!logic) return;
      var st = logic.state, away = Object.assign({}, st.away), pending = Object.assign({}, st.pending), fled = Object.assign({}, st.fled), fired = Object.assign({}, st.fired);
      var keys = Object.keys(fighters);
      var here = function (k) { return !away[k]; };
      var foesHere = keys.filter(function (k) { return fighters[k].team === 'e' && here(k); });
      var half = function (k) { return st.hp[k] < fighters[k].max / 2; };
      var down = foesHere.some(function (k) { return st.hp[k] === 0; });
      var done = [];
      (cfg.events || []).forEach(function (e) {
        if (!e.action || e.trigger === 'entire') return;
        var manual = e.trigger === 'if' && e.cond === 'manual';
        var go = st.run === e.id || (e.trigger === 'round' ? st.round >= (e.round || 1) : e.cond === 'down' ? down : e.cond === 'half' ? foesHere.some(half) : false);
        if (e.action === 'join_foe' || e.action === 'join_ally') {
          var coming = (cfg.reserve[e.id] || []).filter(function (k) { return away[k]; });
          if (!go || (fired[e.id] && st.run !== e.id) || !coming.length) return;
          fired[e.id] = true;
          coming.forEach(function (k) { delete away[k]; delete pending[k]; });
          done.push({ text: coming.map(function (k) { return fighters[k].name; }).join(', ') + (e.action === 'join_ally' ? ' joins your side' : ' joins against you'), note: e.note, id: e.id, undo: { away: coming } });
        } else if (e.action === 'flee') {
          var ran = [];
          (e.who || []).forEach(function (w) {
            var mine = keys.filter(function (k) { return here(k) && !fighters[k].pc && (w.id === '*' ? fighters[k].team === 'e' : fighters[k].ref === w.id); });
            // "Below half HP": each one runs when they are hurt that much. Otherwise the listed number go together.
            var pick = mine.filter(function (k) { return !fled[k] && st.hp[k] > 0 && (!fired[e.id + ':' + k] || st.run === e.id); });
            if (e.trigger === 'if' && e.cond === 'half' && st.run !== e.id) pick = pick.filter(half);
            else if (!go || (fired[e.id] && st.run !== e.id)) pick = [];
            else if (w.id !== '*') pick = pick.slice(0, Math.max(1, w.qty || 1));
            pick.forEach(function (k) { fled[k] = true; fired[e.id + ':' + k] = true; ran.push(k); });
          });
          if (go && (!(e.trigger === 'if' && e.cond === 'half') || st.run === e.id)) fired[e.id] = true;
          if (ran.length) done.push({ text: ran.map(function (k) { return fighters[k].name; }).join(', ') + (ran.length > 1 ? ' flee' : ' flees'), note: e.note, id: e.id, undo: { fled: ran } });
        } else if (go && !fired[e.id]) {
          fired[e.id] = true;
          if (e.trigger !== 'round') done.push({ text: e.title, note: e.note });
        }
      });
      var changed = JSON.stringify(fired) !== JSON.stringify(st.fired || {}) || st.run;
      if (changed) logic.setState({ away: away, pending: pending, fled: fled, fired: fired, run: null });
      done.forEach(notice);
      manualButtons();
    }
    function tray() {
      var t = cur.wrap.querySelector('.acs-tray');
      if (!t) { t = document.createElement('div'); t.className = 'acs-tray'; cur.wrap.appendChild(t); }
      return t;
    }
    function button(text, run) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.addEventListener('click', run);
      return b;
    }
    function notice(n) {
      var card = document.createElement('div'), words = document.createElement('span');
      card.className = 'acs-notice';
      words.textContent = n.text + (n.note && n.note !== n.text ? ': ' + n.note : '');
      card.appendChild(words);
      if (n.undo) card.appendChild(button('Undo', function () {
        var st = cur.host.logic.state, away = Object.assign({}, st.away), fled = Object.assign({}, st.fled);
        (n.undo.away || []).forEach(function (k) { away[k] = true; });
        (n.undo.fled || []).forEach(function (k) { delete fled[k]; });
        // An undone rule gets a button, so a slip of the finger does not lose it for the whole fight.
        var fired = Object.assign({}, st.fired);
        fired[n.id] = 'undone';
        cur.host.logic.setState({ away: away, fled: fled, fired: fired });
        card.remove();
      }));
      card.appendChild(button('OK', function () { card.remove(); }));
      tray().appendChild(card);
    }
    /* Rules that wait for the DM's word get a button. */
    function manualButtons() {
      var st = cur.host.logic.state, t = tray(), box = t.querySelector('.acs-manual');
      var waiting = (cfg.events || []).filter(function (e) {
        var f = (st.fired || {})[e.id];
        return e.action && e.action !== 'remind' && (f === 'undone' || (e.trigger === 'if' && e.cond === 'manual' && !f));
      });
      var keys = Object.keys(fighters), held = keys.filter(function (k) { return (st.away || {})[k] && (st.pending || {})[k]; });
      var cleared = held.length && keys.every(function (k) { return fighters[k].team !== 'e' || (st.away || {})[k] || st.hp[k] === 0 || (st.fled || {})[k]; });
      var sig = waiting.map(function (e) { return e.id; }).join(',') + (cleared ? '|end' : '');
      if (box && box.dataset.sig === sig) return;
      if (box) box.remove();
      if (!waiting.length && !cleared) return;
      box = document.createElement('div'); box.className = 'acs-manual'; box.dataset.sig = sig;
      waiting.forEach(function (e) { box.appendChild(button('Now: ' + e.title, function () { cur.host.logic.setState({ run: e.id }); })); });
      if (cleared) box.appendChild(button('End the fight without the late arrivals', function () { cur.host.logic.setState({ pending: {} }); }));
      t.appendChild(box);
    }
    cur.rules = rules;

    // Only what the DM changed is applied, on top of the sheet as it is at that moment, so a change the
    // player made a second ago is never overwritten.
    function writeSheet(k, prev, next) {
      var dHp = next.hp[k] - prev.hp[k], dTemp = (next.temp[k] || 0) - (prev.temp[k] || 0);
      var was = prev.conds[k] || [], now = next.conds[k] || [];
      var added = now.filter(function (c) { return was.indexOf(c) < 0; }), removed = was.filter(function (c) { return now.indexOf(c) < 0; });
      var dsWas = (prev.ds || {})[k], ds = (next.ds || {})[k];
      var saves = ds && JSON.stringify(ds) !== JSON.stringify(dsWas);
      if (!dHp && !dTemp && !added.length && !removed.length && !saves) return;
      var ref = fighters[k].ref, max = fighters[k].max;
      var fail = function () { showDMToast(fighters[k].short + "'s sheet did not save. Change it again.", 'error'); };
      cur.pending[k] = (cur.pending[k] || 0) + 1;
      cur.chain[k] = (cur.chain[k] || Promise.resolve()).then(function () {
        return sccFetch('character_sheet', '&character_id=eq.' + encodeURIComponent(ref)).then(function (rows) {
          var live = rows && rows[0];
          if (!live) throw new Error('sheet');
          var patch = {}, hp = live.hp_current, temp = live.hp_temp || 0;
          if (dHp < 0 || (!dHp && dTemp < 0)) {
            var dmg = -dHp - Math.min(dTemp, 0), used = Math.min(temp, dmg);
            temp -= used; hp = Math.max(0, hp - (dmg - used));
          } else {
            if (dHp) hp = Math.max(0, Math.min(max, hp + dHp));
            if (dTemp > 0) temp = Math.max(temp, next.temp[k]); else if (dTemp < 0) temp = Math.max(0, temp + dTemp);
          }
          if (hp !== live.hp_current) patch.hp_current = hp;
          if (temp !== (live.hp_temp || 0)) patch.hp_temp = temp;
          if (added.length || removed.length) {
            var list = (live.conditions || []).filter(function (n) { return removed.indexOf(condKey(n)) < 0; });
            var have = condKeys(list);
            patch.conditions = list.concat(condNames(added.filter(function (c) { return have.indexOf(c) < 0; })));
          }
          if (saves) { patch.death_save_successes = ds.s; patch.death_save_failures = ds.f; }
          if (live.hp_current === 0 && hp > 0) { patch.death_save_successes = 0; patch.death_save_failures = 0; }
          if (!Object.keys(patch).length) return;
          if (SCC_SHEETS[ref]) Object.assign(SCC_SHEETS[ref], patch);
          return sccPatch('character_sheet', '?character_id=eq.' + encodeURIComponent(ref), patch).then(function (r) {
            if (!r.ok) throw new Error('save');
            show(k, sheetState(Object.assign({}, live, patch)));
          });
        });
      }).catch(fail).then(function () { cur.pending[k]--; });
    }
    function show(k, r) {
      cur.remote[k] = r;
      if (open !== cur || cur.pending[k] > 1) return;
      var st = cur.host.logic.state;
      if (st.hp[k] === r.hp && (st.temp[k] || 0) === r.temp && JSON.stringify(st.conds[k]) === JSON.stringify(r.conds) && JSON.stringify((st.ds || {})[k]) === JSON.stringify(r.ds)) return;
      var hp = {}, temp = {}, conds = {}, ds = {};
      hp[k] = r.hp; temp[k] = r.temp; conds[k] = r.conds; ds[k] = r.ds;
      cur.fromSheet = true;
      cur.host.logic.setState({ hp: Object.assign({}, st.hp, hp), temp: Object.assign({}, st.temp, temp), conds: Object.assign({}, st.conds, conds), ds: Object.assign({}, st.ds, ds) });
      cur.fromSheet = false;
    }

    // Players change their own HP and conditions on their sheets; pick those up.
    if (pcs.length) cur.timers.push(setInterval(function () {
      if (document.hidden) return;
      var ids = pcs.map(function (k) { return encodeURIComponent(fighters[k].ref); }).join(',');
      sccFetch('character_sheet', '&character_id=in.(' + ids + ')').then(function (rows) {
        if (open !== cur || !Array.isArray(rows)) return;
        rows.forEach(function (sheet) {
          var k = pcs.filter(function (p) { return fighters[p].ref === sheet.character_id; })[0];
          if (!k || cur.pending[k]) return;
          var r = sheetState(sheet);
          if (JSON.stringify(cur.remote[k]) !== JSON.stringify(r)) show(k, r);
        });
      }).catch(function () { /* next tick tries again */ });
    }, 5000));
    keep(cur.host.logic.state);
    later();
  }

  function sheetState(s) {
    return s ? { hp: s.hp_current, temp: s.hp_temp || 0, conds: condKeys(s.conditions), ds: { s: s.death_save_successes || 0, f: s.death_save_failures || 0 } } : null;
  }

  /* Gives out the loot and coin once. What has been granted is recorded as it happens, so a
     failed try can be pressed again without handing anything out twice. */
  function finalize(cfg, cur, prepared, assign, where) {
    var rec = read(cfg.id) || {};
    var done = rec.granted || (rec.granted = {});
    var note = sccLootSourceNote(where, cfg.session);
    var fighters = prepared.fighters;
    var jobs = [];
    var pending = rec.pending || (rec.pending = {});
    function save() { var now = read(cfg.id) || rec; now.granted = done; now.pending = pending; write(cfg.id, now); }
    function mark(key) { done[key] = 1; delete pending[key]; save(); }
    // `amount` reads what the character holds now. It is written down before the grant, so if the page is
    // reloaded while the grant is on its way, the retry can see that it landed and not give it again.
    function job(key, add, amount, run) {
      jobs.push(function () {
        if (done[key]) return Promise.resolve(true);
        return amount().then(function (have) {
          if (pending[key] != null && have >= pending[key] + add) { mark(key); return true; }
          if (pending[key] == null) { pending[key] = have; save(); }
          return run().then(function (r) { if (r && r.ok) { mark(key); return true; } return false; });
        }).catch(function () { return false; });
      });
    }
    function holds(player, l, mount) {
      return function () {
        var who = '&character_id=eq.' + encodeURIComponent(player.id);
        return sccFetch(mount ? 'character_attachments' : 'inventory', who + (mount ? '&name=eq.' + encodeURIComponent(l.name) : '&item_id=eq.' + encodeURIComponent(l.id))).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('read');
          return rows.reduce(function (n, x) { return n + (mount ? 1 : x.quantity || 0); }, 0);
        });
      };
    }
    prepared.loot.forEach(function (l) {
      Object.keys(assign[l.id] || {}).forEach(function (k) {
        var qty = assign[l.id][k];
        var player = fighters[k] && SCC_PLAYERS.filter(function (p) { return p.id === fighters[k].ref; })[0];
        if (!qty || !player) return;
        var item = { id: l.id, name: l.name, quantity: qty };
        var mount = sccLootIsMount(item);
        job('item:' + l.id + ':' + player.id, qty, holds(player, l, mount), function () {
          return mount ? sccLootGrantMounts(item, player)
            : sccPostInventory({ character_id: player.id, token: player.token || '', item_id: l.id, quantity: qty, is_favorite: false, sort_order: 999, dm_granted: true, notes: note });
        });
      });
    });
    if (prepared.coin.eachCp > 0) Object.keys(fighters).filter(function (k) { return fighters[k].pc; }).forEach(function (k) {
      var ref = fighters[k].ref;
      job('coin:' + ref, prepared.coin.eachCp, function () {
        return sccFetch('character_sheet', '&character_id=eq.' + encodeURIComponent(ref)).then(function (rows) {
          if (!rows || !rows[0]) throw new Error('read');
          return rows[0].gold_cp || 0;
        });
      }, function () { return sccAdjustGold(ref, prepared.coin.eachCp); });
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
      if (cfg.onDone) cfg.onDone(cfg.arrived || []);
    });
  }

  /* The database gives every claim out in one step, so a player's last tap either counts or does not;
     only live animals are added from here, as their companions. */
  function finalizeShared(cfg, cur, prepared, where, mounts, leave) {
    var retry = function (text) {
      showDMToast(text, 'error');
      if (cur.host) cur.host.logic.setState({ final: false });
    };
    window.LootApi[leave ? 'leave' : 'finalize'](cur.lootId, where).then(function (row) {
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
        if (cfg.onDone) cfg.onDone(cfg.arrived || []);
      });
    }).catch(function (e) {
      console.error('loot', e);
      retry(/unassigned/.test(e.message) ? 'Someone put an item back. Assign it, then press the gold button again.' : 'The loot did not save. Press the gold button again; nothing is given twice.');
    });
  }

  window.addEventListener('beforeunload', function (e) {
    if (open && open.host && open.host.logic.state.final) { e.preventDefault(); e.returnValue = ''; }
  });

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
