/* Builds the combat screen's data from one saved encounter (combat_encounters row)
   plus the creatures, characters, player sheets and items it names.
   Pure: no fetching and no DOM, so it can be checked with node. */
(function (root) {
  'use strict';

  var SIDE = { e: '#f87171', ally: '#4ade80', pc: '#60a5fa' };

  function mod(score) { return Math.floor(((score || 10) - 10) / 2); }
  function signed(n) { return (n >= 0 ? '+' : '') + n; }
  function thumb(url) { return url ? url.replace('/world-images/t1/', '/world-images/t1-thumb/') : ''; }

  function attackAct(a, i, img) {
    var hit = signed(a.attack_bonus || 0);
    var dmg = String(a.damage_dice || '').replace(/([+-])/g, ' $1 ');
    var type = a.damage_type ? a.damage_type.charAt(0).toUpperCase() + a.damage_type.slice(1) : '';
    var ranged = /range/i.test(a.notes || '');
    return {
      k: 'w' + i, slot: 'a', w: true, atk: true, name: a.name, img: img || '',
      hit: hit + ' to hit', dmg: dmg, sub: a.notes || '', sub2: type,
      facts: [['TO HIT', hit, 'add to d20', ''], ['DAMAGE', dmg, type, ''],
              [ranged ? 'RANGE' : 'REACH', (a.reach_ft || 5) + ' ft', a.notes || '', '']]
    };
  }

  /* "Constable Wrenna" staged as "ALLY: Constable Wrenna (Enforcer stats, from round 1)". */
  function readRowName(row) {
    var raw = row.name || '';
    var ally = /^ALLY:\s*/i.test(raw);
    var name = raw.replace(/^ALLY:\s*/i, '').replace(/\s*\(.*\)\s*$/, '').trim();
    return { ally: ally, name: name };
  }

  function creatureEntry(key, row, creature, label, ally, character) {
    var ab = [creature.str, creature.dex, creature.con, creature.int, creature.wis, creature.cha];
    var art = (character && character.image) || creature.image || '';
    /* Actions that are not plain attacks but the DM still needs, such as the Broodmother's Web. */
    var moves = (creature.actions || []).filter(function (x) {
      return x.name !== 'Multiattack' && !/spellcasting/i.test(x.name || '') &&
        (/recharge/i.test(x.name || '') || /saving throw/i.test(x.description || ''));
    });
    var multi = (creature.actions || []).filter(function (x) { return x.name === 'Multiattack'; });
    return {
      key: key, ref: creature.id, name: label, short: label.replace(/^Constable /, ''),
      team: ally ? 'h' : 'e', side: ally ? SIDE.ally : SIDE.e,
      img: thumb(art), tall: art,
      line: (ally ? 'Your NPC, ally' : 'Your NPC, enemy') + ' \u00b7 ' + creature.name + ' \u00b7 CR ' + creature.challenge_rating,
      spellText: (creature.traits || []).concat(creature.actions || [], creature.reactions || [])
        .filter(function (t) { return /spellcasting/i.test(t.name || ''); }).map(function (t) { return t.description; }).join(' '),
      max: creature.hp_max, ac: creature.ac, speed: creature.speed_ft || 30,
      init: signed(mod(creature.dex)), initMod: mod(creature.dex), ab: ab, note: '',
      acts: (creature.attacks || []).map(function (a, i) { return attackAct(a, i); }),
      special: moves.concat(creature.traits || [], multi)
        .map(function (t) { return [t.name, t.description]; })
    };
  }

  function playerEntry(row, sheet, pc, photo) {
    var a = pc.ability_scores || {};
    var ab = [a.str, a.dex, a.con, a.int, a.wis, a.cha];
    var first = String(pc.name || row.name).split(' ')[0];
    return {
      key: pc.id, ref: pc.id, pc: true, name: pc.name, short: first, team: 'h', side: SIDE.pc,
      img: photo || '', tall: photo || '', line: 'Level ' + pc.level + ' \u00b7 played by your player',
      max: sheet ? sheet.hp_max : 1, ac: sheet && sheet.ac ? sheet.ac : null, speed: 30,
      init: signed(mod(a.dex)), initMod: mod(a.dex), ab: ab, note: '', acts: [], special: [],
      prepared: sheet ? [].concat(sheet.prepared_spells || [], sheet.always_prepared_spells || []) : []
    };
  }

  /* in: { encounter, creatures, characters, players, sheets, photos, items }
     out: { id, name, fighters: {key: entry}, keys: [key], start: {hp,temp,conds}, loot, coins, events } */
  function build(src) {
    var enc = src.encounter;
    var byId = function (list) {
      var m = {};
      (list || []).forEach(function (x) { m[x.id] = x; });
      return m;
    };
    var creatures = byId(src.creatures), players = byId(src.players), items = byId(src.items);
    var sheets = {};
    (src.sheets || []).forEach(function (s) { sheets[s.character_id] = s; });

    var fighters = {}, keys = [], start = { hp: {}, temp: {}, conds: {} }, missing = [];
    var coins = { gp: 0, sp: 0, cp: 0 }, loot = {}, lootOrder = [], counts = {};

    function add(entry, hp, temp, conds) {
      fighters[entry.key] = entry;
      keys.push(entry.key);
      start.hp[entry.key] = hp;
      start.temp[entry.key] = temp || 0;
      start.conds[entry.key] = (conds || []).map(function (c) { return String(c).toLowerCase(); });
    }

    (enc.combatants || []).forEach(function (row) {
      if (row.isPC) {
        var pc = players[row.id];
        if (!pc) { missing.push(row.name); return; }
        var sheet = sheets[row.id];
        var p = playerEntry(row, sheet, pc, (src.photos || {})[row.id]);
        add(p, sheet ? sheet.hp_current : p.max, sheet ? sheet.hp_temp : 0, sheet ? sheet.conditions : []);
        return;
      }
      var cr = creatures[row.id];
      if (!cr) { missing.push(row.name); return; }
      var info = readRowName(row);
      var character = row.as ? byId(src.characters)[row.as] : info.ally ? (src.characters || []).filter(function (c) {
        return info.name.indexOf(c.name.split(' ')[0]) >= 0;
      })[0] : null;
      var qty = Math.max(1, row.qty || 1);
      var base = info.name.replace(/s$/, '') || cr.name;
      for (var i = 0; i < qty; i++) {
        var n = (counts[cr.id] = (counts[cr.id] || 0) + 1);
        var label = qty > 1 ? base.replace(/^Mothball /, '') + ' ' + (i + 1) : info.name;
        add(creatureEntry(cr.id + '#' + n, row, cr, label, info.ally, character), cr.hp_max, 0, []);
      }
      var l = row.loot || {};
      coins.gp += l.gp || 0; coins.sp += l.sp || 0; coins.cp += l.cp || 0;
      (l.items || []).forEach(function (it) {
        if (!loot[it.id]) {
          var item = items[it.id] || {};
          loot[it.id] = { id: it.id, name: it.name, qty: 0, img: thumb(item.image), note: it.summary || '',
                          text: item.document_text || '' };
          lootOrder.push(it.id);
        }
        loot[it.id].qty += it.quantity || 1;
      });
    });

    /* People who join part way ("What might happen"): built now, held back until their moment. */
    var reserve = {};
    (enc.events || []).forEach(function (e) {
      if (e.action !== 'join_foe' && e.action !== 'join_ally') return;
      (e.who || []).forEach(function (w) {
        var cr = creatures[w.id];
        if (!cr) { missing.push(w.id); return; }
        for (var i = 0; i < Math.max(1, w.qty || 1); i++) {
          var n = (counts[cr.id] = (counts[cr.id] || 0) + 1), key = cr.id + '#' + n;
          add(creatureEntry(key, {}, cr, cr.name + ' ' + n, e.action === 'join_ally', null), cr.hp_max, 0, []);
          (reserve[e.id] || (reserve[e.id] = [])).push(key);
        }
      });
    });

    return {
      reserve: reserve,
      id: enc.id, name: enc.name, fighters: fighters, keys: keys, start: start, coins: coins,
      loot: lootOrder.map(function (id) { return loot[id]; }),
      events: (enc.events || []).filter(function (e) { return e.kind !== 'summary'; }), missing: missing
    };
  }

  /* Highest first; ties go to the higher DEX modifier. rolls: {key: total}. */
  function order(data, rolls) {
    return data.keys.slice().sort(function (a, b) {
      return (rolls[b] - rolls[a]) || (data.fighters[b].initMod - data.fighters[a].initMod);
    }).map(function (k) { return [k, rolls[k]]; });
  }

  var api = { build: build, order: order };
  if (typeof module !== 'undefined') module.exports = api; else root.CombatData = api;
})(this);
