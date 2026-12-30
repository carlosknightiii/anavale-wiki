/* Session > Combat tab: Saved Encounters, the ready screen, and Create Fight.
   Built from the DM-approved mockups (project file combat-setup/approved-mockup-checklist.md).
   Loaded after dm.html's own script, so it uses its helpers and takes over its setup-screen hooks. */
(function () {
  'use strict';

  var ICON = {
    sword: '<path d="m11 19-6-6"/><path d="m5 21-2-2"/><path d="m8 16-4 4"/><path d="M9.5 17.5 20.414 6.586A2 2 0 0 0 21 5.172V3h-2.172a2 2 0 0 0-1.414.586L6.5 14.5"/>',
    swords: '<path d="m13 19 6-6"/><path d="M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5"/><path d="m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="m5 14 4 4"/><path d="m5 21-2-2"/><path d="M7.5 16.5 4 20"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    frown: '<path d="M15 10V9"/><path d="M9 10V9"/><path d="M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="12" r="10"/>',
    drop: '<path d="M18.715 13.186C18.29 11.858 17.384 10.607 16 9.5c-2-1.6-3.5-4-4-6.5a10.7 10.7 0 0 1-.884 2.586"/><path d="m2 2 20 20"/><path d="M8.795 8.797A11 11 0 0 1 8 9.5C6 11.1 5 13 5 15a7 7 0 0 0 13.222 3.208"/>',
    smile: '<path d="M15 10V9"/><path d="M16.472 15a6 6 0 0 1-8.943 0"/><path d="M9 10V9"/><circle cx="12" cy="12" r="10"/>',
    house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9"/>',
    fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6s6.06 2.54 7 6c-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
    mountain: '<path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    spark: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/>',
    pin2: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
    paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    feet: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'
  };
  var CATS = [['hostile', 'Hostile', 'frown'], ['the-dimmed', 'Dimmed', 'drop'], ['the-merry', 'Merry', 'smile'], ['domestic', 'Domestic', 'house'],
    ['sky', 'Sky', 'cloud'], ['aquatic', 'Aquatic', 'fish'], ['underground', 'Underground', 'mountain'], ['ancient-mythic', 'Ancient or mythic', 'crown'],
    ['vareth-corrupted', 'Vareth corrupted', 'eye'], ['the-sparked', 'Sparked', 'spark'], ['the-unseen', 'Unseen', 'eyeoff'], ['region-exclusive', 'Region exclusive', 'pin']];
  var LEVELS = [['Low', 'sword'], ['Moderate', 'swords'], ['High', 'alert'], ['Deadly', 'skull']];
  var DEFAULT_PIC = '';

  var S = {
    view: 'list', ready: false, loading: false, saving: false,
    q: '', region: '', diff: '', menu: null,
    fight: null, fromFg: false,
    lsort: 'recent', ldir: -1, tab: 'creatures', search: '', filters: {}, open: null, sort: 'name', dir: 1,
    itemQ: '', lootOpen: false, locOpen: false, locQ: '', locF: { continent: '', region: '', nation: '', type: '' }, locMore: false,
    adder: null, adderQ: '', who: null, doc: null, editPlans: false
  };

  /* ── helpers ─────────────────────────────────────────────── */
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ic(n, size) { return '<svg class="acs-ic" width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }
  function toast(t, k) { if (typeof showDMToast === 'function') showDMToast(t, k || 'success'); }
  function arr(name) { return window[name] || []; }
  function creature(id) { return arr('CREATURES').filter(function (c) { return c.id === id; })[0]; }
  function character(id) { return arr('CHARACTERS').filter(function (c) { return c.id === id; })[0]; }
  function item(id) { return arr('ITEMS').filter(function (c) { return c.id === id; })[0]; }
  function player(id) { return SCC_PLAYERS.filter(function (p) { return p.id === id; })[0]; }
  function thumb(u) { return u ? (typeof anvThumb === 'function' ? anvThumb(u) : u) : ''; }
  function pic(u, cls, letter) {
    return u ? '<img class="' + cls + '" loading="lazy" decoding="async" src="' + esc(thumb(u)) + '" alt="">'
      : '<span class="' + cls + ' acs-noimg">' + esc(String(letter || '?').charAt(0)) + '</span>';
  }
  function isAlly(row) { return /^ALLY:/i.test(row.name || ''); }
  function shortName(row) { return String(row.name || '').replace(/^ALLY:\s*/i, '').replace(/\s*\(.*\)\s*$/, ''); }
  function crText(v) { if (v == null) return '?'; v = Number(v); return v === 0.125 ? '1/8' : v === 0.25 ? '1/4' : v === 0.5 ? '1/2' : String(v); }
  function xpOf(id) {
    var c = creature(id);
    if (!c) return null;
    if (c.xp_value != null) return c.xp_value;
    if (c.challenge_rating == null) return null;
    var x = SCC_CR_XP[Number(c.challenge_rating)];
    return x == null ? null : x;
  }
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function history_() { return typeof SCC_VIEWING_HISTORY !== 'undefined' && SCC_VIEWING_HISTORY; }
  function locked() { if (history_()) { toast('This session is locked for audit, so fights are read only.', 'error'); return true; } return false; }

  /* XP and difficulty count the enemies only, never allies or players. */
  function score(rows) {
    var total = 0, foes = [], unknown = [];
    rows.forEach(function (r) {
      if (r.isPC || isAlly(r)) return;
      var x = xpOf(r.id), q = Math.max(1, r.qty || 1), c = creature(r.id);
      if (x == null) unknown.push(shortName(r)); else total += x * q;
      foes.push(r);
    });
    var levels = SCC_PLAYERS.length ? SCC_PLAYERS.map(function (p) { return p.level || 1; }) : [1, 1, 1];
    var budget = [0, 0, 0];
    levels.forEach(function (lv) { var row = SCC_XP_BUDGET_2024[Math.max(1, Math.min(20, lv))]; budget[0] += row[0]; budget[1] += row[1]; budget[2] += row[2]; });
    var d = !foes.length ? '' : total <= budget[0] ? 'Low' : total <= budget[1] ? 'Moderate' : total <= budget[2] ? 'High' : 'Deadly';
    return { xp: total, diff: d, unknown: unknown, budget: budget };
  }
  function levelIcon(d) { var l = LEVELS.filter(function (x) { return x[0] === d; })[0]; return l ? l[1] : null; }
  function ring(sc, inner) {
    var i = LEVELS.map(function (l) { return l[0]; }).indexOf(sc.diff), parts = i < 0 ? 0 : Math.min(3, i + 1);
    var seg = '';
    for (var n = 0; n < 3; n++) seg += '<circle class="' + (n < parts ? 'on' : '') + '" cx="32" cy="32" r="28" pathLength="300" stroke-dasharray="84 216" stroke-dashoffset="' + (-n * 100 + 67) + '"/>';
    return '<span class="acs-ring acs-d-' + (sc.diff || 'none').toLowerCase() + '"><svg viewBox="0 0 64 64">' + seg + '</svg><span class="acs-ring-in">' + inner + '</span></span>';
  }
  function diffWord(d) { return d ? '<span class="acs-diff acs-d-' + d.toLowerCase() + '">' + ic(levelIcon(d), 30) + '<b>' + d + '</b></span>' : '<span class="acs-diff acs-d-none"><b>No enemies</b></span>'; }

  /* ── places ──────────────────────────────────────────────── */
  function places() {
    return arr('POIS').map(function (p) { return { kind: 'poi', p: p, type: p.poi_type || p.type || 'Place' }; })
      .concat(arr('CITIES').map(function (c) { return { kind: 'city', p: c, type: c.city_type || 'Settlement' }; }));
  }
  function placeOf(text) {
    var t = String(text || '').toLowerCase();
    if (!t) return null;
    var all = places(), exact = all.filter(function (x) { return x.p.name.toLowerCase() === t; })[0];
    if (exact) return exact;
    var inside = all.filter(function (x) { var n = x.p.name.toLowerCase().replace(/^the /, ''); return n.length > 4 && t.indexOf(n) >= 0; });
    inside.sort(function (a, b) { return b.p.name.length - a.p.name.length; });
    return inside[0] || null;
  }
  function regionName(id) { var r = arr('REGIONS').filter(function (x) { return x.id === id; })[0]; return r ? r.name : (id ? id.replace(/(^|-)\w/g, function (c) { return c.replace('-', ' ').toUpperCase(); }) : ''); }
  function nationName(id) { var n = arr('NATIONS').filter(function (x) { return x.id === id; })[0]; return n ? n.name : ''; }
  function locTag(text) {
    var hit = placeOf(text);
    var name = text ? String(text).split(',')[0] : 'No location';
    var above = hit ? [regionName(hit.p.region), nationName(hit.p.nation)].filter(Boolean).join(' \u203a ') : '';
    return '<span class="acs-loc">' + ic('pin', 16) + '<span>' + (above ? '<i>' + esc(above) + '</i>' : '') + '<b>' + esc(name) + '</b></span></span>';
  }

  /* ── the fight being looked at ───────────────────────────── */
  function newFight() { return { id: null, name: '', location: '', rows: [], events: [], quests: [], loot: { gp: 0, sp: 0, cp: 0, items: [] }, lootDirty: false, stamp: null, session: null, notes: '', dirty: false }; }
  function sumLoot(rows) {
    var out = { gp: 0, sp: 0, cp: 0, items: [] }, by = {};
    rows.forEach(function (r) {
      var l = r.loot || {};
      out.gp += l.gp || 0; out.sp += l.sp || 0; out.cp += l.cp || 0;
      (l.items || []).forEach(function (it) {
        if (!by[it.id]) { by[it.id] = { id: it.id, name: it.name, summary: it.summary || '', quantity: 0 }; out.items.push(by[it.id]); }
        by[it.id].quantity += it.quantity || 1;
      });
    });
    return out;
  }
  function fromRow(enc) {
    var f = newFight();
    f.id = enc.id; f.name = enc.name || ''; f.location = enc.location || ''; f.notes = enc.notes || '';
    f.rows = copy(enc.combatants || []).map(function (r) { r.qty = Math.max(1, r.qty || 1); r.inits = []; return r; });
    f.events = copy(enc.events || []); f.quests = (enc.quest_ids || []).slice();
    f.loot = sumLoot(f.rows); f.stamp = enc.updated_at || null; f.session = enc.session_number;
    return f;
  }
  function rollFor(row) { var c = creature(row.id); var dex = c && c.dex ? c.dex : 10; return Math.floor(Math.random() * 20) + 1 + Math.floor((dex - 10) / 2); }
  /* Enemies and allies show a rolled number the DM can overtype. Players type their own. */
  function fillRolls(f) {
    f.rows.forEach(function (r) {
      if (r.isPC) return;
      r.inits = r.inits || [];
      for (var i = 0; i < r.qty; i++) if (r.inits[i] == null) r.inits[i] = rollFor(r);
      r.inits.length = r.qty;
    });
  }
  /* What gets saved: the same combatant rows the app has always written. */
  function payloadRows(f) {
    var rows = f.rows.map(function (r) {
      var out = { id: r.id, name: r.name, isPC: !!r.isPC, qty: r.isPC ? 1 : r.qty, loot: r.loot || { gp: 0, sp: 0, cp: 0, items: [] } };
      if (r.as) out.as = r.as;
      return out;
    });
    if (f.lootDirty) {
      var holder = rows.filter(function (r) { return !r.isPC && !isAlly(r); })[0] || rows.filter(function (r) { return !r.isPC; })[0];
      rows.forEach(function (r) { r.loot = { gp: 0, sp: 0, cp: 0, items: [] }; });
      if (holder) holder.loot = copy(f.loot);
    }
    return rows;
  }
  function addParty(f) {
    SCC_PLAYERS.forEach(function (p) {
      if (!f.rows.some(function (r) { return r.id === p.id; })) f.rows.push({ id: p.id, name: p.name, isPC: true, qty: 1, inits: [], loot: { gp: 0, sp: 0, cp: 0, items: [] } });
    });
  }
  function findRow(f, id, ally) { return f.rows.filter(function (r) { return r.id === id && !r.isPC && isAlly(r) === !!ally && !r.as; })[0]; }
  function addCreature(f, id, ally, n) {
    var c = creature(id);
    if (!c) return;
    var row = findRow(f, id, ally);
    if (row) row.qty = Math.min(50, row.qty + (n || 1));
    else f.rows.push({ id: id, name: (ally ? 'ALLY: ' : '') + c.name, isPC: false, qty: n || 1, inits: [], loot: { gp: 0, sp: 0, cp: 0, items: [] } });
    f.dirty = true;
  }
  function setQty(f, row, n) {
    if (!row) return;
    n = Math.max(0, Math.min(50, parseInt(n, 10) || 0));
    if (!n) {
      var l = row.loot || {};
      if (!f.lootDirty && (l.gp || l.sp || l.cp || (l.items || []).length)) f.lootDirty = true;
      f.rows.splice(f.rows.indexOf(row), 1);
    } else row.qty = n;
    f.dirty = true;
  }
  function removeOne(f, idx, n) {
    var row = f.rows[idx];
    if (!row) return;
    if (row.isPC) f.rows.splice(idx, 1);
    else { if (row.inits) row.inits.splice(n, 1); setQty(f, row, row.qty - 1); }
    f.dirty = true;
  }

  /* ── loading and saving ──────────────────────────────────── */
  function load() {
    var jobs = [sccFetch('combat_encounters', '&order=updated_at.desc')];
    if (!SCC_PLAYERS.length) jobs.push(sccLoadPlayers());
    if (!arr('REGIONS').length || !window.REGIONS_LOADED) jobs.push(sccFetch('regions').then(function (r) { if (Array.isArray(r) && r.length) { window.REGIONS = r; window.REGIONS_LOADED = true; } }).catch(function () {}));
    ['CREATURES:creatures', 'ITEMS:items', 'CHARACTERS:world_characters', 'CITIES:cities', 'POIS:pois', 'NATIONS:nations'].forEach(function (pair) {
      var p = pair.split(':');
      if (!arr(p[0]).length) jobs.push(sccFetch(p[1]).then(function (r) { if (Array.isArray(r) && r.length) window[p[0]] = r; }));
    });
    S.loading = true;
    return Promise.all(jobs).then(function (res) {
      if (!Array.isArray(res[0])) throw new Error('read');
      SCC_SAVED_ENCOUNTERS = res[0]; S.loading = false; S.ready = true; S.failed = false;
      render();
    }).catch(function () { S.loading = false; S.failed = true; render(); });
  }

  function save(f, done) {
    if (locked() || S.saving) return;
    if (!f.rows.some(function (r) { return !r.isPC; })) { toast('Add at least one creature before saving.', 'error'); return; }
    if (!f.name.trim()) { toast('Name this fight before saving.', 'error'); var n = document.getElementById('acs-name'); if (n) n.focus(); return; }
    S.saving = true; render();
    var now = new Date().toISOString();
    var body = { name: f.name.trim(), location: f.location.trim() || null, combatants: payloadRows(f), events: cleanEvents(f.events), quest_ids: f.quests };
    var url = SCC_URL + '/rest/v1/combat_encounters';
    if (f.id) {
      body.updated_at = now;
      url += '?id=eq.' + encodeURIComponent(f.id) + (f.stamp ? '&updated_at=eq.' + encodeURIComponent(f.stamp) : '');
    } else body.session_number = typeof SCC_SESSION !== 'undefined' && SCC_SESSION ? SCC_SESSION.session_number : null;
    fetch(url, {
      method: f.id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SCC_ANON, Authorization: 'Bearer ' + SCC_ANON, Prefer: 'return=representation' },
      body: JSON.stringify(body)
    }).then(function (r) { if (!r.ok) throw new Error('save'); return r.json(); }).then(function (rows) {
      S.saving = false;
      if (!rows.length) { toast('This fight changed somewhere else. Go back and open it again before saving.', 'error'); render(); return; }
      f.id = rows[0].id; f.stamp = rows[0].updated_at; f.dirty = false;
      f.rows.forEach(function (r, i) { r.loot = rows[0].combatants[i] ? rows[0].combatants[i].loot : r.loot; });
      f.lootDirty = false;
      var at = SCC_SAVED_ENCOUNTERS.map(function (e) { return e.id; }).indexOf(rows[0].id);
      if (at >= 0) SCC_SAVED_ENCOUNTERS.splice(at, 1);
      SCC_SAVED_ENCOUNTERS.unshift(rows[0]);
      toast('Saved: ' + rows[0].name);
      if (done) done();
      render();
    }).catch(function () { S.saving = false; toast('That did not save. Check the connection and press Save again.', 'error'); render(); });
  }

  function remove(id) {
    if (locked()) return;
    var enc = SCC_SAVED_ENCOUNTERS.filter(function (e) { return e.id === id; })[0];
    if (!enc || !confirm('Delete the saved fight "' + enc.name + '"? This can\'t be undone.')) return;
    fetch(SCC_URL + '/rest/v1/combat_encounters?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { apikey: SCC_ANON, Authorization: 'Bearer ' + SCC_ANON } }).then(function (r) {
      if (!r.ok) throw new Error('delete');
      SCC_SAVED_ENCOUNTERS = SCC_SAVED_ENCOUNTERS.filter(function (e) { return e.id !== id; });
      toast('Fight deleted'); render();
    }).catch(function () { toast('Delete failed.', 'error'); });
  }

  /* A fight that is won with its loot handed out leaves the list. The row stays, so the Field Guide can still open it. */
  function open_() { return SCC_SAVED_ENCOUNTERS.filter(function (e) { return !e.completed_at; }); }
  function markDone(id) {
    var enc = SCC_SAVED_ENCOUNTERS.filter(function (e) { return e.id === id; })[0];
    if (S.fight && (S.fight.id === id || S.fight.quickId === id)) { S.fight = null; S.view = 'list'; }
    if (!enc) return;
    var now = new Date().toISOString();
    enc.completed_at = now; render();
    fetch(SCC_URL + '/rest/v1/combat_encounters?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', apikey: SCC_ANON, Authorization: 'Bearer ' + SCC_ANON }, body: JSON.stringify({ completed_at: now })
    }).then(function (r) { if (!r.ok) throw new Error('done'); }).catch(function () {
      enc.completed_at = null; render(); toast('The finished fight could not be taken off Saved Encounters. Delete it from the list.', 'error');
    });
  }

  /* ── starting the fight ──────────────────────────────────── */
  function start(f) {
    if (locked()) return;
    if (!f.rows.some(function (r) { return !r.isPC && !isAlly(r); })) { toast('Add at least one enemy first.', 'error'); return; }
    fillRolls(f);
    f.rows.forEach(function (r) {
      if (r.isPC) { if (!r.inits || r.inits[0] == null) r.inits = [rollFor({ id: null })]; }
    });
    var combatants = f.rows.map(function (r, i) {
      var out = copy(payloadRows(f)[i]);
      out.initiative = r.inits[0]; out.inits = r.inits.slice();
      return out;
    });
    SCC_EDITING_ENCOUNTER_ID = f.id;
    // A fight that was never saved gets its own id, or it would pick up the last quick fight.
    f.quickId = f.id || f.quickId || 'adhoc-' + Date.now().toString(36);
    sccOpenCombatScreen({ id: f.quickId, name: f.name || 'Fight', events: cleanEvents(f.events), combatants: combatants });
  }

  function openReady(id, fromFg) {
    var enc = SCC_SAVED_ENCOUNTERS.filter(function (e) { return e.id === id; })[0];
    if (!enc) { toast('That saved fight was not found.', 'error'); S.view = 'list'; render(); return; }
    var f = fromRow(enc);
    if (!f.rows.some(function (r) { return r.isPC; })) addParty(f);
    fillRolls(f);
    S.fight = f; S.fromFg = !!fromFg; S.stats = null; S.view = 'ready'; S.editPlans = false; S.menu = null; S.who = null; S.adder = null;
    render();
  }
  function openCreate(id) {
    if (locked()) return;
    var enc = id && SCC_SAVED_ENCOUNTERS.filter(function (e) { return e.id === id; })[0];
    var f = enc ? fromRow(enc) : newFight();
    if (!enc) addParty(f);
    S.fight = f; S.stats = null; S.allCreatures = false; S.editPlans = false; S.view = 'create'; S.menu = null; S.search = ''; S.filters = {}; S.open = null; S.itemQ = ''; S.lootOpen = false; S.locOpen = false; S.who = null;
    render();
  }
  function goList() {
    if (S.fight && S.fight.dirty && !confirm('Leave without saving your changes to this fight?')) return;
    S.view = 'list'; S.fight = null; S.who = null; S.adder = null; S.menu = null; render();
  }

  /* ── "what might happen" ─────────────────────────────────── */
  var ACTIONS = { join_ally: ['Joins your side', 'userplus', 'ally'], join_foe: ['Joins against you', 'userplus', 'foe'], flee: ['Flees the fight', 'feet', 'flee'], remind: ['Reminds me', 'bell', 'remind'] };
  var CONDS_ = [['half', 'Below half HP'], ['down', 'First enemy falls'], ['manual', 'When I say so']];
  function ruleTitle(e) {
    var names = (e.who || []).map(function (w) { var c = creature(w.id); return w.id === '*' ? 'Each enemy' : (c ? c.name : w.id) + (w.qty > 1 ? ' \u00d7' + w.qty : ''); }).join(', ');
    var a = e.action;
    if (a === 'join_ally') return (names || 'Someone') + ' joins your side';
    if (a === 'join_foe') return (names || 'Someone') + ' joins against you';
    if (a === 'flee') return (names || 'Someone') + ' flees';
    return names ? 'Remember: ' + names : 'Reminder';
  }
  function cleanEvents(events) {
    return (events || []).map(function (e) {
      if (!e.action) return e;
      var note = e.note || '';
      return { id: e.id, round: e.trigger === 'round' ? (e.round || 1) : null, trigger: e.trigger, cond: e.cond || null, action: e.action, who: e.who || [], note: note,
        title: e.action === 'remind' && note ? note.split(/[.!?]/)[0].slice(0, 60) : ruleTitle(e),
        blocks: [{ type: 'box', category: 'dm_only', label: ruleTitle(e), html: note ? '<p>' + esc(note) + '</p>' : '' }] };
    });
  }
  function addRule(kind) {
    var f = S.fight;
    var foe = f.rows.filter(function (r) { return !r.isPC && !isAlly(r); })[0];
    var e = { id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e3), trigger: 'round', round: 2, cond: null, action: 'join_foe', who: [], note: '' };
    if (kind === 'flee') { e.trigger = 'if'; e.cond = 'half'; e.action = 'flee'; e.who = foe ? [{ id: foe.id, qty: 1 }] : []; }
    if (kind === 'remind') { e.trigger = 'entire'; e.action = 'remind'; }
    f.events.push(e); f.dirty = true; S.editPlans = true; render();
  }

  function plainText(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\[\[[a-z]+:[^|\]]+\|([^\]]+)\]\]/g, '$1').trim(); }
  function eventArt(e) {
    var ids = [];
    (e.who || []).forEach(function (w) { var c = creature(w.id); if (c && c.image) ids.push(c.image); });
    (e.blocks || []).forEach(function (b) {
      (b.speaker ? [b.speaker] : []).concat(b.featured || []).forEach(function (x) { var c = character(x.id) || creature(x.id); if (c && c.image && ids.indexOf(c.image) < 0) ids.push(c.image); });
      var m, re = /\[\[(?:character|creature):([^|\]]+)\|/g;
      while ((m = re.exec(b.html || ''))) { var c2 = character(m[1]) || creature(m[1]); if (c2 && c2.image && ids.indexOf(c2.image) < 0) ids.push(c2.image); }
    });
    return ids;
  }
  /* When a card happens: its heading, and where that heading sits in the list. */
  function trigger(e) {
    var dc = /\bDC\s*\d/.test((e.blocks || []).map(function (b) { return b.html || ''; }).join(' '));
    var round = e.action ? (e.trigger === 'round' ? e.round || 1 : 0) : e.round;
    if (round) return { label: 'Starts round ' + round, at: round };
    if (e.trigger === 'entire') return { label: 'Entire fight', at: 1000 };
    if (e.action) return { label: 'If: ' + ((CONDS_.filter(function (c) { return c[0] === e.cond; })[0] || ['', 'it happens'])[1]), at: 1001 };
    return dc ? { label: 'If a player tries it', at: 1002 } : { label: 'If it comes up', at: 1003 };
  }
  function cardGroups(cards) {
    cards.sort(function (a, b) { return a.at - b.at || a.label.localeCompare(b.label); });
    var out = '', last = null;
    cards.forEach(function (c) {
      if (c.label !== last) out += (last === null ? '' : '</div></div>') + '<div class="acs-group"><h4>' + esc(c.label) + '</h4><div class="acs-moments">';
      out += c.html; last = c.label;
    });
    return out ? out + '</div></div>' : '';
  }
  function eventCard(e, del) {
    var raw = (e.blocks || []).map(function (b) { return plainText(String(b.html || '').split('</p>').filter(function (x) { return !/<strong>[^<]*DC/.test(x); })[0]); }).filter(Boolean)[0] || e.note || '';
    var dc = ((e.blocks || []).map(function (b) { return b.html || ''; }).join(' ').match(/\bDC\s*(\d+)/) || [])[1];
    var line = raw.replace(/^\ud83c\udfb2\s*/, '').replace(/\[for:[^\]]*\]/g, '');
    if (line.length > 90) line = line.slice(0, 88).replace(/\s+\S*$/, '') + '\u2026';
    var art = eventArt(e);
    return '<div class="acs-moment"><div class="acs-moment-body">'
      + '<span class="acs-moment-art">' + (art[0] ? pic(art[0], 'acs-moment-img') : '<span class="acs-moment-img acs-noimg">' + ic('eye', 26) + '</span>') + (art[1] ? pic(art[1], 'acs-moment-mini') : '') + '</span>'
      + '<span class="acs-moment-text"><b>' + esc(e.title || ruleTitle(e)) + '</b><span>' + esc(line) + '</span></span>'
      + (dc ? '<span class="acs-dc"><small>DC</small>' + dc + '</span>' : '')
      + (del == null ? '' : '<button type="button" class="acs-x" data-act="rule-del" data-i="' + del + '" aria-label="Remove ' + esc(e.title || '') + '">\u00d7</button>') + '</div></div>';
  }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (String(v) === String(sel == null ? '' : sel) ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function ruleSelect(kind, icon, select) { return '<span class="acs-sel acs-sel-' + kind + '">' + ic(icon, 16) + select + '</span>'; }
  var RULE_HEAD = '<div class="acs-rule acs-rule-head" aria-hidden="true"><span>Trigger</span><span>When</span><span>What it does</span><span>Who</span><span>Note</span><span></span></div>';
  function ruleRow(e, i) {
    var a = ACTIONS[e.action];
    var when = e.trigger === 'round'
      ? '<span class="acs-rule-round">Round <button type="button" data-act="rule-round" data-i="' + i + '" data-n="-1">\u2212</button><input type="number" min="1" value="' + (e.round || 1) + '" data-in="rule-round" data-i="' + i + '" aria-label="Round"><button type="button" data-act="rule-round" data-i="' + i + '" data-n="1">+</button></span>'
      : e.trigger === 'if' ? ruleSelect('cond', e.cond === 'half' ? 'heart' : 'zap', '<select data-ch="rule-cond" data-i="' + i + '" aria-label="Condition">' + CONDS_.map(function (c) { return opt(c[0], c[1], e.cond); }).join('') + '</select>')
        : '<span class="acs-rule-every">Every turn</span>';
    var who = (e.who || []).map(function (w, j) {
      var c = creature(w.id);
      return '<span class="acs-who-chip">' + (c ? pic(c.image, 'acs-who-img', c.name) : '') + '<b>' + esc(w.id === '*' ? 'Each enemy' : c ? c.name : w.id) + '</b>'
        + '<input type="number" min="1" max="20" value="' + (w.qty || 1) + '" data-in="who-qty" data-i="' + i + '" data-j="' + j + '" aria-label="How many">'
        + '<button type="button" data-act="who-del" data-i="' + i + '" data-j="' + j + '" aria-label="Remove">\u00d7</button></span>';
    }).join('');
    return '<div class="acs-rule">'
      + ruleSelect('trigger', e.trigger === 'round' ? 'clock' : e.trigger === 'if' ? 'zap' : 'repeat', '<select data-ch="rule-trigger" data-i="' + i + '" aria-label="Trigger">' + opt('round', 'At a round', e.trigger) + opt('if', 'If', e.trigger) + opt('entire', 'Entire fight', e.trigger) + '</select>')
      + when
      + ruleSelect('do acs-do-' + a[2], a[1], '<select data-ch="rule-action" data-i="' + i + '" aria-label="What it does">' + Object.keys(ACTIONS).map(function (k) { return opt(k, ACTIONS[k][0], e.action); }).join('') + '</select>')
      + '<span class="acs-rule-who">' + who + '<button type="button" class="acs-gold acs-plus" data-act="who-open" data-i="' + i + '" aria-label="Pick who">+</button></span>'
      + '<input class="acs-input" type="text" value="' + esc(e.note) + '" placeholder="Note" data-in="rule-note" data-i="' + i + '" aria-label="Note">'
      + '<button type="button" class="acs-x" data-act="rule-del" data-i="' + i + '" aria-label="Remove">\u00d7</button></div>';
  }
  function planCount(f) { return f.events.filter(function (e) { return e.kind !== 'summary'; }).length; }
  function plans(f, editing) {
    var n = planCount(f);
    /* With nothing planned yet the add buttons show straight away. */
    var edit = editing || !n;
    var head = '<div class="acs-dm-head"><div><span class="acs-dm-badge">DM ONLY</span><h3>What might happen</h3></div><div class="acs-dm-actions">'
      + (edit ? '<button type="button" class="acs-gold" data-act="rule-add" data-k="join">' + ic('userplus', 16) + ' + Someone joins</button>'
        + '<button type="button" class="acs-gold" data-act="rule-add" data-k="flee">' + ic('feet', 16) + ' + Someone flees</button>'
        + '<button type="button" class="acs-gold" data-act="rule-add" data-k="remind">' + ic('bell', 16) + ' + Reminder</button>' : '')
      + (n ? '<button type="button" class="acs-link" data-act="plans-edit">' + (edit ? 'Done' : 'Edit') + '</button>' : '') + '</div></div>';
    var cards = [], rows = '';
    function card(e, del) { var t = trigger(e); cards.push({ label: t.label, at: t.at, html: eventCard(e, del) }); }
    f.events.forEach(function (e, i) {
      if (e.kind === 'summary') return;
      if (!edit) card(e);
      else if (e.action) rows += ruleRow(e, i);
      else card(e, i);
    });
    var body = cardGroups(cards)
      + (rows ? '<div class="acs-rules">' + RULE_HEAD + rows + '</div>' : '')
      + (!n ? '<p class="acs-muted">Nothing planned yet.</p>' : '');
    return '<section class="acs-dm">' + head + body + '</section>';
  }

  /* "Who" search popup, shared by the rules and the + Add cards. */
  function picker(title, q, list) {
    return '<div class="acs-pop-back" data-act="pop-close"></div><div class="acs-pop" role="dialog" aria-label="' + esc(title) + '"><div class="acs-pop-head"><b>' + esc(title) + '</b><button type="button" class="acs-link" data-act="pop-close">Done</button></div>'
      + '<input class="acs-input" id="acs-pop-q" type="text" placeholder="Search by name" value="' + esc(q) + '" data-in="pop-q" autocomplete="off">'
      + '<div class="acs-pop-list">' + list + '</div></div>';
  }
  /* The picker offers creatures that fight: hostile, Dimmed or Vareth-corrupted, with combat stats. The rest are behind "Show all". */
  var FIGHTERS = ['hostile', 'the-dimmed', 'vareth-corrupted'];
  function canFight(c) { return c.hp_max != null && FIGHTERS.indexOf(c.category) >= 0; }
  function creaturePool() { return S.allCreatures ? arr('CREATURES') : arr('CREATURES').filter(canFight); }
  function pickRows(q, count) {
    var t = q.toLowerCase();
    var rows = creaturePool().filter(function (c) { return !t || c.name.toLowerCase().indexOf(t) >= 0; })
      .sort(function (a, b) { return (a.challenge_rating == null) - (b.challenge_rating == null) || a.name.localeCompare(b.name); }).slice(0, 8);
    if (!rows.length) return '<p class="acs-muted">No match.</p>';
    return rows.map(function (c) {
      var n = count(c.id);
      return '<div class="acs-pick">' + pic(c.image, 'acs-pick-img', c.name) + '<span><b>' + esc(c.name) + '</b><small><em>CR ' + crText(c.challenge_rating) + '</em> \u00b7 HP ' + (c.hp_max == null ? '?' : c.hp_max) + '</small></span>'
        + (n ? stepper(n, 'pick', c.id) : '<button type="button" class="acs-gold" data-act="pick-add" data-id="' + esc(c.id) + '">Add</button>') + '</div>';
    }).join('');
  }
  function stepper(n, scope, id, quiet) {
    return '<span class="acs-step' + (quiet ? ' acs-step-quiet' : '') + '"><button type="button" data-act="' + scope + '-less" data-id="' + esc(id) + '" aria-label="One fewer">\u2212</button>'
      + '<input type="number" min="0" max="999" value="' + n + '" data-ch="' + scope + '-qty" data-id="' + esc(id) + '" aria-label="How many">'
      + '<button type="button" data-act="' + scope + '-more" data-id="' + esc(id) + '" aria-label="One more">+</button></span>';
  }
  /* The exact words written on a loot item (items.document_text). */
  function reader(it) {
    return '<div class="acs-pop-back" data-act="pop-close"></div><div class="acs-pop acs-pop-doc" role="dialog" aria-label="' + esc(it.name) + '"><div class="acs-pop-head"><b>' + esc(it.name) + '</b><button type="button" class="acs-link" data-act="pop-close">Done</button></div>'
      + '<div class="acs-pop-list"><div class="scc-doc-handout"><div class="scc-doc-handout-text">' + esc(it.document_text) + '</div></div></div></div>';
  }
  function popup() {
    var f = S.fight;
    var doc = S.doc && item(S.doc);
    if (doc && f) return reader(doc);
    if (S.who != null && f && f.events[S.who]) {
      var e = f.events[S.who];
      var each = e.action === 'flee' ? '<div class="acs-pick"><span class="acs-pick-img acs-noimg">*</span><span><b>Each enemy</b></span><button type="button" class="acs-gold" data-act="pick-add" data-id="*">Add</button></div>' : '';
      return picker(e.action === 'flee' ? 'Who flees?' : e.action === 'remind' ? 'Who is it about?' : (e.trigger === 'round' ? 'Who joins at round ' + (e.round || 1) + '?' : 'Who joins?'), S.adderQ,
        each + pickRows(S.adderQ, function (id) { var w = (e.who || []).filter(function (x) { return x.id === id; })[0]; return w ? w.qty : 0; }));
    }
    if (S.adder && f) {
      var side = S.adder;
      var party = side === 'ally' ? SCC_PLAYERS.filter(function (p) { return !f.rows.some(function (r) { return r.id === p.id; }); }).map(function (p) {
        return '<div class="acs-pick">' + pic(SCC_PLAYER_PHOTOS[p.id], 'acs-pick-img', p.name) + '<span><b>' + esc(p.name) + '</b><small>Level ' + (p.level || 1) + '</small></span><button type="button" class="acs-gold" data-act="pc-add" data-id="' + esc(p.id) + '">Add</button></div>';
      }).join('') : '';
      return picker(side === 'ally' ? 'Who joins your side?' : 'Who is against you?', S.adderQ,
        party + pickRows(S.adderQ, function (id) { var r = findRow(f, id, side === 'ally'); return r ? r.qty : 0; }));
    }
    return '';
  }

  /* ── view: saved list ────────────────────────────────────── */
  function stacks(enc) {
    return (enc.combatants || []).filter(function (r) { return !r.isPC && !isAlly(r); }).map(function (r) {
      var c = creature(r.id), q = Math.max(1, r.qty || 1), person = r.as && character(r.as), img = (person && person.image) || (c && c.image), back = '';
      for (var i = Math.min(3, q) - 1; i > 0; i--) back += '<span class="acs-stack-card" style="--n:' + i + '">' + pic(img, 'acs-stack-img', shortName(r)) + '</span>';
      return '<span class="acs-stack" style="--depth:' + (Math.min(3, q) - 1) + '" title="' + esc(shortName(r)) + '">' + back + '<span class="acs-stack-card" style="--n:0">' + pic(img, 'acs-stack-img', shortName(r)) + '</span><b>\u00d7' + q + '</b></span>';
    }).join('');
  }
  function ownSummary(events) { var e = (events || []).filter(function (x) { return x.kind === 'summary'; })[0]; return e ? e.text : ''; }
  /* One sentence about the fight. Only what was written as a description: cutting one out of the DM notes gave fragments. */
  var DESC_MAX = 120;
  function summary(enc) { return ownSummary(enc.events); }
  /* Sort choices: field, direction (1 = low to high, -1 = high to low), label. */
  var SORTS = [['recent', -1, 'Last changed'], ['name', 1, 'Name A to Z'], ['name', -1, 'Name Z to A'], ['diff', 1, 'Easiest first'], ['diff', -1, 'Hardest first'],
    ['xp', 1, 'Lowest XP'], ['xp', -1, 'Highest XP'], ['place', 1, 'Location'], ['session', -1, 'Newest session'], ['session', 1, 'Oldest session']];
  var SORT_KEY = 'anv-combat-sort';
  function sortKnown(by, dir) { return SORTS.some(function (o) { return o[0] === by && o[1] === dir; }); }
  (function () {
    try { var v = JSON.parse(localStorage.getItem(SORT_KEY)); if (v && sortKnown(v.by, v.dir)) { S.lsort = v.by; S.ldir = v.dir; } } catch (e) {}
  })();
  function setSort(value) {
    var p = String(value).split(':'), dir = +p[1];
    if (!sortKnown(p[0], dir)) return;
    S.lsort = p[0]; S.ldir = dir;
    try { localStorage.setItem(SORT_KEY, JSON.stringify({ by: p[0], dir: dir })); } catch (e) {}
  }
  function sortValue(enc) {
    if (S.lsort === 'name') return String(enc.name || '').toLowerCase();
    if (S.lsort === 'xp') return score(enc.combatants || []).xp;
    if (S.lsort === 'diff') {
      var sc = score(enc.combatants || []), at = LEVELS.map(function (l) { return l[0]; }).indexOf(sc.diff);
      return at < 0 ? null : at * 1e7 + sc.xp;
    }
    if (S.lsort === 'place') {
      if (!enc.location) return null;
      var hit = placeOf(enc.location);
      return (hit ? regionName(hit.p.region) + ' ' + hit.p.name : String(enc.location)).toLowerCase();
    }
    if (S.lsort === 'session') return enc.session_number == null ? null : enc.session_number;
    return Date.parse(enc.updated_at) || 0;
  }
  /* Fights with nothing to sort on stay at the bottom either way; ties go by name. */
  function sorted(rows) {
    return rows.map(function (enc) { return { enc: enc, v: sortValue(enc) }; }).sort(function (a, b) {
      if (a.v !== b.v) {
        if (a.v === null) return 1;
        if (b.v === null) return -1;
        return (typeof a.v === 'string' ? a.v.localeCompare(b.v) : a.v - b.v) * S.ldir;
      }
      return String(a.enc.name || '').localeCompare(String(b.enc.name || ''));
    }).map(function (x) { return x.enc; });
  }
  function sortMenu() {
    return '<label class="acs-sort">Sort by <select data-ch="sort">' + SORTS.map(function (o) { return opt(o[0] + ':' + o[1], o[2], S.lsort + ':' + S.ldir); }).join('') + '</select></label>';
  }
  function listRows() {
    var t = S.q.toLowerCase();
    var rows = open_().filter(function (enc) {
      if (t && (enc.name + ' ' + (enc.location || '')).toLowerCase().indexOf(t) < 0) return false;
      var hit = placeOf(enc.location);
      if (S.region && (!hit || hit.p.region !== S.region)) return false;
      if (S.diff && score(enc.combatants || []).diff !== S.diff) return false;
      return true;
    });
    if (!rows.length) return '<p class="acs-empty">' + (open_().length ? 'No saved fight matches.' : 'No saved fights yet. Press + Create Fight.') + '</p>';
    return sorted(rows).map(function (enc) {
      var sc = score(enc.combatants || []), hit = placeOf(enc.location), id = esc(enc.id);
      /* The full picture: the art is wide, and the 400px list copy looked blurry stretched across it. */
      var art = hit && hit.p.image ? ' style="background-image:url(&quot;' + esc(hit.p.image) + '&quot;)"' : '';
      var menu = S.menu === enc.id ? '<div class="acs-menu" role="menu">'
        + '<button type="button" role="menuitem" data-act="edit" data-id="' + id + '">Edit</button>'
        + '<button type="button" role="menuitem" class="acs-danger" data-act="delete" data-id="' + id + '">Delete</button></div>' : '';
      return '<article class="acs-row">'
        + '<div class="acs-row-art"' + art + '></div>'
        + '<div class="acs-row-main">' + locTag(enc.location) + '<h3>' + esc(enc.name) + '</h3><p>' + esc(summary(enc)) + '</p></div>'
        + '<div class="acs-row-foes">' + stacks(enc) + '</div>'
        + '<div class="acs-row-ring">' + ring(sc, '<b>' + sc.xp + '</b><small>XP</small>') + '</div>'
        + '<div class="acs-row-diff">' + diffWord(sc.diff) + '</div>'
        + '<div class="acs-row-go"><button type="button" class="acs-start" data-act="ready" data-id="' + id + '">' + ic('swords', 20) + ' Start Fight</button>'
        + '<button type="button" class="acs-more" data-act="menu" data-id="' + id + '" aria-label="More for ' + esc(enc.name) + '">' + ic('dots', 20) + '</button>' + menu + '</div></article>';
    }).join('');
  }
  function chip(label, on, act, v, icon, cls) { return '<button type="button" class="acs-chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-act="' + act + '" data-v="' + esc(v) + '">' + (icon ? ic(icon, 16) : '') + esc(label) + '</button>'; }
  function viewList() {
    var regions = [];
    open_().forEach(function (e) { var h = placeOf(e.location); if (h && h.p.region && regions.indexOf(h.p.region) < 0) regions.push(h.p.region); });
    arr('REGIONS').forEach(function (r) { if (regions.indexOf(r.id) < 0) regions.push(r.id); });
    regions.sort();
    return '<header class="acs-head"><h2>Saved Encounters</h2><span class="acs-grow"></span>'
      + '<input class="acs-input acs-search" id="acs-q" type="search" placeholder="Search saved fights" value="' + esc(S.q) + '" data-in="q">'
      + sortMenu()
      + '<button type="button" class="acs-gold acs-big" data-act="create">+ Create Fight</button></header>'
      + '<div class="acs-filters"><b>Filter</b><span class="acs-sep"></span><i>Region</i>' + chip('All', !S.region, 'region', '')
      + regions.map(function (r) { return chip(regionName(r), S.region === r, 'region', r); }).join('')
      + '<span class="acs-sep"></span><i>Difficulty</i>' + chip('All', !S.diff, 'diff', '')
      + LEVELS.map(function (l) { return chip(l[0], S.diff === l[0], 'diff', l[0], l[1], 'acs-d-' + l[0].toLowerCase()); }).join('') + '</div>'
      + '<div class="acs-list" id="acs-list">' + listRows() + '</div>';
  }

  /* ── view: ready to start ────────────────────────────────── */
  function cards(f, side) {
    var out = '', counts = {};
    f.rows.forEach(function (r, idx) {
      var mine = r.isPC || isAlly(r);
      if ((side === 'ally') !== mine) return;
      if (r.isPC) {
        var p = player(r.id) || {}, sh = SCC_SHEETS[r.id] || {};
        var down = sh.hp_current === 0;
        out += card(f, idx, 0, SCC_PLAYER_PHOTOS[r.id], 'Level ' + (p.level || 1), 'pc', String(p.name || r.name).split(' ')[0],
          sh.hp_max != null ? 'HP ' + sh.hp_current + ' of ' + sh.hp_max : '', down ? 0 : (sh.hp_max ? sh.hp_current / sh.hp_max : 1), r.inits && r.inits[0]);
        return;
      }
      var c = creature(r.id), ally = isAlly(r);
      var base = shortName(r), person = ally && arr('CHARACTERS').filter(function (x) { return base.indexOf(String(x.name).split(' ')[0]) >= 0; })[0];
      if (r.as) person = character(r.as) || person;
      var art = (person && person.image) || (c && c.image);
      for (var i = 0; i < r.qty; i++) {
        var n = counts[r.id] = (counts[r.id] || 0) + 1;
        var label = r.qty > 1 ? base.replace(/s$/, '') + ' ' + (i + 1) : base;
        out += card(f, idx, i, art, c ? 'CR ' + crText(c.challenge_rating) : 'No stats', ally ? 'ally' : 'foe', label, c && c.hp_max != null ? 'HP ' + c.hp_max : '', 1, r.inits && r.inits[i]);
      }
    });
    return out + '<button type="button" class="acs-add-card" data-act="adder" data-v="' + side + '">+<br>Add</button>';
  }
  function card(f, idx, n, art, badge, kind, name, hp, frac, init) {
    return '<div class="acs-unit acs-unit-' + kind + '"><div class="acs-portrait">' + (art ? '<img loading="lazy" decoding="async" src="' + esc(art) + '" alt="">' : '<span class="acs-noimg">' + esc(name.charAt(0)) + '</span>')
      + '<span class="acs-badge">' + esc(badge) + '</span><button type="button" class="acs-x" data-act="unit-del" data-i="' + idx + '" data-n="' + n + '" aria-label="Remove ' + esc(name) + '">\u00d7</button>'
      + '<span class="acs-unit-name"><b>' + esc(name) + '</b><small>' + esc(hp) + '</small></span><span class="acs-hp"><i style="width:' + Math.round(100 * Math.max(0, Math.min(1, frac))) + '%"></i></span></div>'
      + '<input type="number" class="acs-init" inputmode="numeric" placeholder="Roll" value="' + (init == null ? '' : init) + '" data-in="init" data-i="' + idx + '" data-n="' + n + '" aria-label="Initiative for ' + esc(name) + '">'
      + (kind === 'pc' ? '' : statsButton(f.rows[idx], name)) + '</div>';
  }
  function turnStrip(f) {
    var list = [];
    f.rows.forEach(function (r) {
      var art = r.isPC ? SCC_PLAYER_PHOTOS[r.id] : ((creature(r.id) || {}).image);
      if (isAlly(r) || r.as) { var base = shortName(r); var person = (r.as && character(r.as)) || arr('CHARACTERS').filter(function (x) { return base.indexOf(String(x.name).split(' ')[0]) >= 0; })[0]; if (person && person.image) art = person.image; }
      for (var i = 0; i < (r.isPC ? 1 : r.qty); i++) if (r.inits && r.inits[i] != null) list.push({ v: r.inits[i], art: art, name: shortName(r), k: r.isPC ? 'pc' : isAlly(r) ? 'ally' : 'foe' });
    });
    list.sort(function (a, b) { return b.v - a.v; });
    return list.map(function (u) { return '<span class="acs-turn acs-unit-' + u.k + '" title="' + esc(u.name) + '">' + pic(u.art, 'acs-turn-img', u.name) + '<b>' + u.v + '</b></span>'; }).join('');
  }
  function openStats(f) {
    var r = f.rows.filter(function (x) { return !x.isPC && statKey(x) === S.stats; })[0];
    if (!r) return '';
    return '<section class="acs-statpanel"><div class="acs-statpanel-head"><h3>' + esc(shortName(r)) + '</h3><button type="button" class="acs-link" data-act="stats" data-v="' + esc(statKey(r)) + '">Close</button></div>' + statBlock(r) + '</section>';
  }
  function viewReady() {
    var f = S.fight, sc = score(f.rows);
    var hit = placeOf(f.location);
    var loc = f.location ? '<span class="acs-head-loc">' + ic('pin', 18) + '<span>' + (hit ? '<i>' + esc([regionName(hit.p.region), nationName(hit.p.nation)].filter(Boolean).join(' \u203a ')) + '</i>' : '') + '<b>' + esc(f.location.split(',')[0]) + '</b></span></span>' : '';
    return '<header class="acs-head"><button type="button" class="acs-link" data-act="' + (S.fromFg ? 'guide' : 'back') + '">&lt; ' + (S.fromFg ? 'Field Guide' : 'Saved Encounters') + '</button><h2>' + esc(f.name || 'Fight') + '</h2><span class="acs-grow"></span>' + loc + '</header>'
      + '<div class="acs-sides"><section class="acs-side acs-side-you"><h3>Your side</h3><div class="acs-units">' + cards(f, 'ally') + '</div></section>'
      + '<section class="acs-side acs-side-foe"><div class="acs-side-head"><h3>Against you</h3><span class="acs-side-score">' + ring(sc, '<b>' + sc.xp + '</b><small>XP</small>') + diffWord(sc.diff) + '</span></div><div class="acs-units">' + cards(f, 'foe') + '</div></section></div>'
      + openStats(f)
      + plans(f, S.editPlans)
      + '<div class="acs-bar"><div class="acs-turns" id="acs-turns">' + turnStrip(f) + '</div><span class="acs-grow"></span>'
      + (f.dirty && f.id ? '<button type="button" class="acs-gold acs-big" data-act="save"' + (S.saving ? ' disabled' : '') + '>' + ic('save', 20) + ' Save changes</button>' : '')
      + '<button type="button" class="acs-start acs-start-big" data-act="start">' + ic('swords', 24) + ' Start Fight</button></div>';
  }

  /* ── view: create fight ──────────────────────────────────── */
  var FILTERS = [['cr', 'CR', true], ['category', 'Category', true], ['region', 'Region', true], ['org', 'Organization'], ['race', 'Race'], ['class', 'Class'], ['level', 'Level']];
  function catOf(id) { return CATS.filter(function (c) { return c[0] === id; })[0]; }
  function orgsOf(c) { return arr('ORGANIZATIONS').filter(function (o) { return sccCreatureFactionMatch(c, o.id); }).map(function (o) { return o.id; }); }
  function people() { return arr('CHARACTERS').filter(function (c) { return !/companion/.test((c.tags || []).join(' ')); }); }
  function values(c, key, isPerson) {
    if (isPerson) {
      if (key === 'race') return c.vis_species ? [c.vis_species] : [];
      if (key === 'category') return c.category ? [c.category] : [];
      if (key === 'org') return c.affiliation ? [].concat(c.affiliation) : [];
      return [];
    }
    if (key === 'cr') return c.challenge_rating == null ? [] : [String(Number(c.challenge_rating))];
    if (key === 'category') return c.category ? [c.category] : [];
    if (key === 'region') return c.regions || [];
    if (key === 'org') return orgsOf(c);
    if (key === 'race') return c.creature_type ? [c.creature_type] : [];
    return [];
  }
  function label(key, v) {
    if (key === 'cr') return 'CR ' + crText(v);
    if (key === 'category') return (catOf(v) || [v, v.replace(/-/g, ' ')])[1];
    if (key === 'region') return regionName(v);
    if (key === 'org') { var o = arr('ORGANIZATIONS').filter(function (x) { return x.id === v; })[0]; return o ? o.name : v; }
    return v;
  }
  function tableData() {
    var isP = S.tab === 'people', t = S.search.toLowerCase();
    return (isP ? people() : creaturePool()).filter(function (c) {
      if (t && c.name.toLowerCase().indexOf(t) < 0) return false;
      return Object.keys(S.filters).every(function (k) {
        var want = S.filters[k];
        return !want.length || values(c, k, isP).some(function (v) { return want.indexOf(v) >= 0; });
      });
    }).sort(function (a, b) {
      var k = S.sort, get = function (c) {
        return k === 'name' ? c.name : k === 'type' ? (c.creature_type || c.role || null) : k === 'hp' ? c.hp_max : k === 'ac' ? c.ac : k === 'cr' ? (c.challenge_rating == null ? null : Number(c.challenge_rating)) : (isP ? null : xpOf(c.id));
      };
      var x = get(a), y = get(b);
      if (x == null || y == null) return (x == null) - (y == null) || a.name.localeCompare(b.name);
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * S.dir || a.name.localeCompare(b.name);
    });
  }
  function hl(name) {
    var at = S.search ? name.toLowerCase().indexOf(S.search.toLowerCase()) : -1;
    return at < 0 ? esc(name) : esc(name.slice(0, at)) + '<mark>' + esc(name.slice(at, at + S.search.length)) + '</mark>' + esc(name.slice(at + S.search.length));
  }
  function stat(cls, v, sub) { return v == null ? '<span class="acs-muted">\u2014</span>' : '<span class="' + cls + '">' + v + (sub ? '<small>' + sub + '</small>' : '') + '</span>'; }
  function hiddenLine() {
    var button = function (text) { return '<button type="button" class="acs-link" data-act="all-creatures">' + text + '</button>'; };
    if (S.allCreatures) return '<div class="acs-showall">' + button('Show only creatures that fight') + '</div>';
    var t = S.search.trim().toLowerCase();
    var hidden = t ? arr('CREATURES').filter(function (c) { return !canFight(c) && c.name.toLowerCase().indexOf(t) >= 0; }).map(function (c) { return c.name; }).sort() : [];
    if (!hidden.length) return '<div class="acs-showall">' + button('Show all creatures, harmless ones too') + '</div>';
    var names = hidden.slice(0, 3).join(', ') + (hidden.length > 3 ? ' and ' + (hidden.length - 3) + ' more' : '');
    return '<div class="acs-showall"><span class="acs-muted">' + hidden.length + ' more match "' + esc(S.search.trim()) + '" but are harmless or have no stats yet: ' + esc(names) + '.</span> ' + button('Show them') + '</div>';
  }
  function tableBody() {
    var f = S.fight, isP = S.tab === 'people', rows = tableData();
    var more = isP ? '' : hiddenLine();
    if (!rows.length) return '<p class="acs-empty">Nothing matches.</p>' + more;
    return rows.map(function (c) {
      var cat = isP ? null : catOf(c.category);
      var row = isP ? f.rows.filter(function (r) { return r.as === c.id; })[0] : findRow(f, c.id, false);
      var type = isP ? (c.role || '') : (c.creature_type || '');
      return '<div class="acs-tr">'
        + '<div class="acs-td acs-td-name">' + pic(c.image, 'acs-thumb', c.name) + '<span><i>' + (cat ? ic(cat[2], 13) + esc(cat[1]) : esc(isP ? (c.category || '').replace(/-/g, ' ') : '')) + '</i><b>' + hl(c.name) + '</b></span></div>'
        + '<div class="acs-td acs-td-type">' + (type ? ic(/humanoid/i.test(type) ? 'user' : isP ? 'user' : 'paw', 16) + '<span>' + esc(type) + '</span>' : '<span class="acs-muted">\u2014</span>') + '</div>'
        + '<div class="acs-td">' + stat('acs-heart', isP ? null : c.hp_max) + '</div>'
        + '<div class="acs-td">' + stat('acs-shield', isP ? null : c.ac) + '</div>'
        + '<div class="acs-td acs-cr">' + (isP || c.challenge_rating == null ? '<span class="acs-muted">\u2014</span>' : crText(c.challenge_rating)) + '</div>'
        + '<div class="acs-td">' + stat('acs-gem', isP || xpOf(c.id) == null ? null : xpOf(c.id).toLocaleString('en-US'), 'XP') + '</div>'
        + '<div class="acs-td acs-td-add">' + (row ? stepper(row.qty, isP ? 'person' : 'row', c.id) : '<button type="button" class="acs-gold" data-act="' + (isP ? 'person-add' : 'row-add') + '" data-id="' + esc(c.id) + '">Add</button>') + '</div></div>';
    }).join('') + more;
  }
  function filterBar() {
    var isP = S.tab === 'people', pool = isP ? people() : creaturePool();
    var out = '<div class="acs-filters"><b>Filter</b><span class="acs-sep"></span>';
    FILTERS.forEach(function (fl, i) {
      var key = fl[0], on = (S.filters[key] || []).length;
      var menu = '';
      if (S.open === key) {
        var vals = [];
        pool.forEach(function (c) { values(c, key, isP).forEach(function (v) { if (vals.indexOf(v) < 0) vals.push(v); }); });
        vals.sort(function (a, b) { return key === 'cr' ? a - b : String(label(key, a)).localeCompare(String(label(key, b))); });
        menu = '<div class="acs-menu acs-menu-filter">' + (vals.length ? vals.map(function (v) {
          var cat = key === 'category' && catOf(v);
          return '<label><input type="checkbox" data-ch="filter" data-k="' + key + '" value="' + esc(v) + '"' + ((S.filters[key] || []).indexOf(v) >= 0 ? ' checked' : '') + '>' + (cat ? ic(cat[2], 16) : '') + esc(label(key, v)) + '</label>';
        }).join('') : '<p class="acs-muted">None recorded yet.</p>') + '</div>';
      }
      if (i === 3) out += '<span class="acs-sep"></span>';
      out += '<span class="acs-drop"><button type="button" class="acs-chip' + (on ? ' on' : '') + (fl[2] ? '' : ' acs-chip-quiet') + '" data-act="filter-open" data-v="' + key + '">' + fl[1] + ' \u25be</button>' + menu + '</span>';
    });
    out += '</div>';
    var active = [];
    Object.keys(S.filters).forEach(function (k) {
      if (S.filters[k].length) active.push('<button type="button" class="acs-pill" data-act="filter-drop" data-v="' + k + '">' + esc(S.filters[k].map(function (v) { return label(k, v); }).join(' or ')) + ' \u00d7</button>');
    });
    if (active.length) out += '<div class="acs-active">' + active.join('') + '<button type="button" class="acs-link" data-act="filter-clear">Clear</button></div>';
    return out;
  }
  function th(key, text) { return '<button type="button" class="acs-th' + (S.sort === key ? ' on' : '') + '" data-act="sort" data-v="' + key + '">' + text + ' ' + (S.sort === key ? (S.dir > 0 ? '<i>\u25b2</i>' : '<i>\u25bc</i>') : '\u21c5') + '</button>'; }

  function locationResults() {
    var t = S.locQ.toLowerCase(), F = S.locF;
    var list = places().filter(function (x) {
      var p = x.p;
      return (!t || p.name.toLowerCase().indexOf(t) >= 0) && (!F.continent || p.continent === F.continent) && (!F.region || p.region === F.region)
        && (!F.nation || p.nation === F.nation) && (!F.type || x.type === F.type);
    }).sort(function (a, b) { return a.p.name.localeCompare(b.p.name); });
    return '<b class="acs-muted">' + list.length + (list.length === 1 ? ' place' : ' places') + '</b>' + list.slice(0, 30).map(function (x) {
      return '<button type="button" class="acs-place" data-act="place" data-v="' + esc(x.p.name) + '">' + pic(x.p.image, 'acs-place-img', x.p.name) + '<span><b>' + esc(x.p.name) + '</b><small>'
        + esc([x.type, regionName(x.p.region), nationName(x.p.nation)].filter(Boolean).join(' \u00b7 ')) + '</small></span></button>';
    }).join('');
  }
  function locationPop() {
    if (!S.locOpen) return '';
    var all = places();
    function sel(key, title, list, nameOf) {
      return '<label>' + title + '<select data-ch="locf" data-k="' + key + '">' + opt('', 'All', S.locF[key]) + list.map(function (v) { return opt(v, nameOf(v), S.locF[key]); }).join('') + '</select></label>';
    }
    function distinct(get) { var out = []; all.forEach(function (x) { var v = get(x); if (v && out.indexOf(v) < 0) out.push(v); }); return out.sort(); }
    var filters = S.locMore ? '<div class="acs-locf">'
      + sel('continent', 'Continent', distinct(function (x) { return x.p.continent; }), regionName)
      + sel('region', 'Region', distinct(function (x) { return x.p.region; }), regionName)
      + sel('nation', 'Nation', distinct(function (x) { return x.p.nation; }), nationName)
      + sel('type', 'Settlement type', distinct(function (x) { return x.type; }), function (v) { return v; }) + '</div>' : '';
    return '<div class="acs-locpop"><div class="acs-locpop-head"><button type="button" class="acs-gold" data-act="loc-filters">Filters</button><button type="button" class="acs-link" data-act="loc-clear">Clear</button></div>'
      + filters + '<div class="acs-places" id="acs-places">' + locationResults() + '</div></div>';
  }

  function itemResults() {
    var t = S.itemQ.toLowerCase().trim();
    if (!t) return '';
    var list = arr('ITEMS').filter(function (i) { return i.name.toLowerCase().indexOf(t) >= 0; }).slice(0, 8);
    return list.length ? list.map(function (i) {
      return '<button type="button" class="acs-place" data-act="item-add" data-id="' + esc(i.id) + '">' + pic(i.image, 'acs-place-img', i.name) + '<span><b>' + esc(i.name) + '</b><small>' + esc(i.rarity || '') + '</small></span></button>';
    }).join('') : '<p class="acs-muted">No item with that name.</p>';
  }
  function lootBox(f) {
    var kinds = f.rows.filter(function (r) { return !r.isPC && !isAlly(r); }).length;
    var fold = kinds >= 3 && !S.lootOpen;
    var coins = [['gp', 'Gold', 'coin-gold'], ['sp', 'Silver', 'coin-silver'], ['cp', 'Copper', 'coin-copper']];
    if (fold) {
      return '<section class="acs-loot acs-loot-fold"><div class="acs-loot-head"><h3>Loot</h3><button type="button" class="acs-link" data-act="loot-open">Open \u25b4</button></div><div class="acs-loot-mini">'
        + coins.map(function (c) { return '<span><img src="img/combat/' + c[2] + '.webp" alt="' + c[1] + '">' + (f.loot[c[0]] || 0) + '</span>'; }).join('')
        + f.loot.items.map(function (i) { return '<span>' + pic((item(i.id) || {}).image, 'acs-loot-mini-img', i.name) + '\u00d7' + i.quantity + '</span>'; }).join('') + '</div></section>';
    }
    return '<section class="acs-loot"><div class="acs-loot-head"><h3>Loot</h3>' + (kinds >= 3 ? '<button type="button" class="acs-link" data-act="loot-open">Close \u25be</button>' : '') + '</div>'
      + '<div class="acs-coins">' + coins.map(function (c) { return '<label>' + c[1] + '<span><img src="img/combat/' + c[2] + '.webp" alt=""><input type="number" min="0" inputmode="numeric" value="' + (f.loot[c[0]] || 0) + '" data-in="coin" data-k="' + c[0] + '"></span></label>'; }).join('') + '</div>'
      + '<div class="acs-itemsearch"><input class="acs-input" id="acs-item-q" type="text" placeholder="Type an item to add it" value="' + esc(S.itemQ) + '" data-in="item-q" autocomplete="off"><div class="acs-itemres" id="acs-itemres">' + itemResults() + '</div></div>'
      + f.loot.items.map(function (i) {
        var it = item(i.id) || {};
        return '<div class="acs-lootcard" tabindex="0">' + pic(it.image, 'acs-loot-img', i.name) + '<b>' + esc(i.name) + '</b>'
          + (it.document_text ? '<button type="button" class="acs-gold acs-read" data-act="read-doc" data-id="' + esc(i.id) + '" aria-label="Read ' + esc(i.name) + '">Read</button>' : '') + stepper(i.quantity, 'loot', i.id)
          + '<div class="acs-tip">' + (it.image ? pic(it.image, 'acs-tip-img') : '') + '<span><b>' + esc(i.name) + '</b><span>' + esc(it.summary || it.read_aloud || i.summary || '') + '</span><i>' + esc(it.rarity || '') + '</i></span></div></div>';
      }).join('') + '</section>';
  }

  function summaryPanel(f) {
    var sc = score(f.rows);
    var foes = f.rows.filter(function (r) { return !r.isPC && !isAlly(r); });
    var faces = foes.slice(0, 3).map(function (r) { return pic(((r.as && character(r.as)) || creature(r.id) || {}).image, 'acs-face', shortName(r)); }).join('') + (foes.length > 3 ? '<span class="acs-face acs-noimg">+' + (foes.length - 3) + '</span>' : '');
    var pcs = f.rows.filter(function (r) { return r.isPC; });
    var each = pcs.length ? Math.round(sc.xp / pcs.length) : 0;
    return '<div class="acs-tally"><div class="acs-tally-foe"><span class="acs-faces">' + faces + '</span><b>' + sc.xp + ' XP</b><i>in total</i></div>'
      + '<div>' + ring(sc, sc.diff ? ic(levelIcon(sc.diff), 24) : '') + '<b class="acs-d-' + (sc.diff || 'none').toLowerCase() + '-text">' + (sc.diff || 'None') + '</b><i>difficulty</i></div>'
      + '<div class="acs-tally-pc"><span class="acs-faces">' + pcs.map(function (r) { return pic(SCC_PLAYER_PHOTOS[r.id], 'acs-face', r.name); }).join('') + '</span><b>+' + each + ' XP</b><i>each player</i></div></div>'
      + (sc.unknown.length ? '<p class="acs-warn">No XP recorded for ' + esc(sc.unknown.join(', ')) + ', so the total and difficulty leave them out.</p>' : '');
  }
  /* The creature's full stat block, the same one the old setup screen showed. */
  function statKey(r) { return r.id + (isAlly(r) ? ':ally' : '') + (r.as ? ':' + r.as : ''); }
  function statsButton(r, name) {
    var open = S.stats === statKey(r);
    return '<button type="button" class="acs-link acs-stats-btn" data-act="stats" data-v="' + esc(statKey(r)) + '" aria-expanded="' + open + '" aria-label="Stats for ' + esc(name) + '">Stats ' + (open ? '\u25b4' : '\u25be') + '</button>';
  }
  function statBlock(r) { return '<div class="acs-stats">' + sccBuildCreatureStatBlockHtml(creature(r.id)) + '</div>'; }
  function picked(f) {
    var list = f.rows.filter(function (r) { return !r.isPC; });
    if (!list.length) return '<p class="acs-muted">Nothing picked yet. Press Add in the list.</p>';
    return list.map(function (r) {
      var c = creature(r.id), cat = c && catOf(c.category), idx = f.rows.indexOf(r);
      var person = r.as && character(r.as);
      var img = (person && person.image) || (c && c.image);
      return '<div class="acs-picked"><span class="acs-picked-art' + (r.qty > 1 ? ' many' : '') + '">' + pic(img, 'acs-thumb', shortName(r)) + '</span><span class="acs-picked-name"><i>' + (isAlly(r) ? 'Your side' : cat ? ic(cat[2], 13) + esc(cat[1]) : '') + '</i><b>' + esc(shortName(r)) + (r.as && c ? ' <small>' + esc(c.name) + ' stats</small>' : '') + '</b>' + statsButton(r, shortName(r)) + '</span>'
        + stepper(r.qty, 'picked', String(idx), true) + '</div>' + (S.stats === statKey(r) ? statBlock(r) : '');
    }).join('');
  }
  function statsPop() {
    if (!S.person) return '';
    var p = character(S.person);
    return picker('Which stats does ' + (p ? p.name : 'this person') + ' use?', S.adderQ, arr('CREATURES').filter(function (c) {
      return c.challenge_rating != null && (!S.adderQ || c.name.toLowerCase().indexOf(S.adderQ.toLowerCase()) >= 0);
    }).map(function (c) {
      return '<div class="acs-pick">' + pic(c.image, 'acs-pick-img', c.name) + '<span><b>' + esc(c.name) + '</b><small><em>CR ' + crText(c.challenge_rating) + '</em> \u00b7 HP ' + c.hp_max + '</small></span><button type="button" class="acs-gold" data-act="person-stats" data-id="' + esc(c.id) + '">Use</button></div>';
    }).join(''));
  }
  function viewCreate() {
    var f = S.fight, isP = S.tab === 'people';
    return '<div class="acs-create"><div class="acs-create-left"><header class="acs-head"><button type="button" class="acs-link" data-act="back">&lt; Saved Encounters</button><h2>' + (f.id ? 'Edit Fight' : 'Create Fight') + '</h2></header>'
      + '<div class="acs-searchrow"><span class="acs-switch"><button type="button" class="' + (isP ? '' : 'on') + '" data-act="tab" data-v="creatures">Creatures</button><button type="button" class="' + (isP ? 'on' : '') + '" data-act="tab" data-v="people">People</button></span>'
      + '<input class="acs-input acs-grow" id="acs-search" type="search" placeholder="Search by name" value="' + esc(S.search) + '" data-in="search" autocomplete="off"></div>'
      + filterBar()
      + '<div class="acs-table"><div class="acs-tr acs-thead">' + th('name', 'Name') + th('type', 'Type') + th('hp', 'HP') + th('ac', 'AC') + th('cr', 'CR') + th('xp', 'XP') + '<span></span></div>'
      + '<div class="acs-tbody" id="acs-tbody">' + tableBody() + '</div></div>'
      + (planCount(f) ? '<div class="acs-create-plans">' + plans(f, S.editPlans) + '</div>' : '') + '</div>'
      + '<aside class="acs-create-right"><section class="acs-infight"><h3>In this fight</h3>'
      + '<label class="acs-label" for="acs-name">Fight name</label><input class="acs-input" id="acs-name" type="text" maxlength="120" placeholder="Name this fight" value="' + esc(f.name) + '" data-in="name">'
      + '<label class="acs-label" for="acs-desc">One-sentence description</label><textarea class="acs-input acs-desc" id="acs-desc" rows="3" maxlength="' + DESC_MAX + '" placeholder="What this fight is about" data-in="desc">' + esc(ownSummary(f.events)) + '</textarea>'
      + '<span class="acs-count" id="acs-desc-count">' + ownSummary(f.events).length + ' of ' + DESC_MAX + '</span>'
      + '<label class="acs-label" for="acs-loc">Location</label><div class="acs-locwrap">' + ic('pin', 16) + '<span class="acs-loc-arrow" aria-hidden="true">\u25be</span><input class="acs-input" id="acs-loc" type="text" maxlength="120" placeholder="' + (S.locOpen ? 'Search a city or place' : 'Add a location') + '" value="' + esc(f.location) + '" data-in="loc" autocomplete="off">' + locationPop() + '</div>'
      + '<div id="acs-summary">' + summaryPanel(f) + '</div><div class="acs-pickedlist">' + picked(f) + '</div></section>'
      + lootBox(f)
      + '<div class="acs-create-actions"><button type="button" class="acs-gold acs-big" data-act="save"' + (S.saving ? ' disabled' : '') + '>' + ic('save', 20) + ' ' + (S.saving ? 'Saving\u2026' : 'Save') + '</button>'
      + '<button type="button" class="acs-start" data-act="next">' + ic('swords', 20) + ' Start Fight</button></div></aside></div>';
  }

  /* ── drawing ─────────────────────────────────────────────── */
  function root() {
    var el = document.getElementById('acs-root');
    if (el) return el;
    var panel = document.getElementById('scc-panel-combat');
    if (!panel) return null;
    el = document.createElement('div');
    el.id = 'acs-root'; el.className = 'acs';
    (panel.querySelector('.scc-panel-inner') || panel).appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.addEventListener('focusin', function (e) { if (e.target.id === 'acs-loc' && !S.locOpen) { S.locOpen = true; S.locQ = ''; render(); } });
    return el;
  }
  function render() {
    var el = root();
    if (!el) return;
    var a = document.activeElement, focus = a && el.contains(a) && a.id ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null;
    var keep = {};
    ['.acs-tbody', '.acs-pickedlist', '.acs-pop-list', '.acs-places'].forEach(function (s) { var x = el.querySelector(s); if (x) keep[s] = x.scrollTop; });
    var html;
    if (S.failed) html = '<p class="acs-empty">The fights did not load. <button type="button" class="acs-link" data-act="retry">Try again</button></p>';
    else if (!S.ready) html = '<p class="acs-empty">Loading\u2026</p>';
    else html = (S.view === 'ready' ? viewReady() : S.view === 'create' ? viewCreate() : viewList()) + popup() + statsPop();
    el.innerHTML = html;
    el.className = 'acs acs-view-' + S.view;
    if (S.shown !== S.view) { if (S.shown && el.offsetParent) el.scrollIntoView({ block: 'start' }); S.shown = S.view; }
    Object.keys(keep).forEach(function (s) { var x = el.querySelector(s); if (x) x.scrollTop = keep[s]; });
    if (focus) {
      var n = document.getElementById(focus.id);
      if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(focus.s, focus.e); } catch (e) { /* number and search inputs have no caret to restore */ } }
    }
    if ((S.who != null || S.adder || S.person) && !focus) { var q = document.getElementById('acs-pop-q'); if (q) q.focus({ preventScroll: true }); }
  }
  function patch(id, html) { var x = document.getElementById(id); if (x) x.innerHTML = html; }

  /* ── events ──────────────────────────────────────────────── */
  function onClick(ev) {
    var b = ev.target.closest('[data-act]');
    var f = S.fight;
    if (!b) {
      if (!ev.target.closest('.acs-menu') && !ev.target.closest('.acs-locwrap') && !ev.target.closest('.acs-pop') && (S.menu || S.open || S.locOpen)) { S.menu = S.open = null; S.locOpen = false; render(); }
      return;
    }
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v');
    var i = +b.getAttribute('data-i'), n = +b.getAttribute('data-n'), j = +b.getAttribute('data-j');
    if (act === 'retry') { S.failed = false; S.ready = false; render(); load(); return; }
    if (act === 'menu') { S.menu = S.menu === id ? null : id; }
    else if (act === 'edit') { openCreate(id); return; }
    else if (act === 'create') { openCreate(); return; }
    else if (act === 'delete') { S.menu = null; render(); remove(id); return; }
    else if (act === 'stats') S.stats = S.stats === v ? null : v;
    else if (act === 'ready') { openReady(id, false); return; }
    else if (act === 'region') S.region = v;
    else if (act === 'diff') S.diff = v;
    else if (act === 'all-creatures') { S.allCreatures = !S.allCreatures; S.filters = {}; }
    else if (act === 'back') { goList(); return; }
    else if (act === 'guide') { var enc = f.id; S.view = 'list'; S.fight = null; render(); sccBackToFightCard(enc); return; }
    else if (act === 'start') { start(f); return; }
    else if (act === 'next') {
      if (!f.rows.some(function (r) { return !r.isPC && !isAlly(r); })) { toast('Add at least one enemy first.', 'error'); return; }
      fillRolls(f); S.view = 'ready'; S.fromFg = false; S.editPlans = false; S.locOpen = false;
    }
    else if (act === 'save') { save(f); return; }
    else if (act === 'adder') { S.adder = v; S.adderQ = ''; }
    else if (act === 'read-doc') S.doc = id;
    else if (act === 'pop-close') { S.adder = null; S.who = null; S.person = null; S.doc = null; }
    else if (act === 'pc-add') { var p = player(id); if (p) { f.rows.push({ id: p.id, name: p.name, isPC: true, qty: 1, inits: [], loot: { gp: 0, sp: 0, cp: 0, items: [] } }); f.dirty = true; } }
    else if (act === 'pick-add' || act === 'pick-more' || act === 'pick-less') {
      var d = act === 'pick-less' ? -1 : 1;
      if (S.who != null) {
        var e = f.events[S.who]; e.who = e.who || [];
        var w = e.who.filter(function (x) { return x.id === id; })[0];
        if (!w) e.who.push({ id: id, qty: 1 }); else { w.qty += d; if (w.qty < 1) e.who.splice(e.who.indexOf(w), 1); }
        f.dirty = true;
      } else if (S.adder) {
        var row = findRow(f, id, S.adder === 'ally');
        if (!row) addCreature(f, id, S.adder === 'ally'); else setQty(f, row, row.qty + d);
        fillRolls(f);
      }
    }
    else if (act === 'unit-del') removeOne(f, i, n);
    else if (act === 'plans-edit') S.editPlans = !S.editPlans;
    else if (act === 'rule-add') { addRule(v || b.getAttribute('data-k')); return; }
    else if (act === 'rule-del') { if (!f.events[i].action && !confirm('Remove "' + f.events[i].title + '" from this fight? It was written for the Field Guide and can\'t be brought back here.')) return; f.events.splice(i, 1); f.dirty = true; }
    else if (act === 'rule-round') { f.events[i].round = Math.max(1, (f.events[i].round || 1) + n); f.dirty = true; }
    else if (act === 'who-open') { S.who = i; S.adderQ = ''; }
    else if (act === 'who-del') { f.events[i].who.splice(j, 1); f.dirty = true; }
    else if (act === 'row-add') addCreature(f, id, false);
    else if (act === 'row-more' || act === 'row-less') { var r = findRow(f, id, false); setQty(f, r, r.qty + (act === 'row-more' ? 1 : -1)); }
    else if (act === 'picked-more' || act === 'picked-less') { var pr = f.rows[+id]; setQty(f, pr, pr.qty + (act === 'picked-more' ? 1 : -1)); }
    else if (act === 'person-add') { S.person = id; S.adderQ = ''; }
    else if (act === 'person-stats') {
      var who = character(S.person);
      if (who) f.rows.push({ id: id, name: who.name, as: who.id, isPC: false, qty: 1, inits: [], loot: { gp: 0, sp: 0, cp: 0, items: [] } });
      f.dirty = true; S.person = null;
    }
    else if (act === 'person-more' || act === 'person-less') { var pp = f.rows.filter(function (x) { return x.as === id; })[0]; setQty(f, pp, pp.qty + (act === 'person-more' ? 1 : -1)); }
    else if (act === 'tab') { S.tab = v; S.filters = {}; S.open = null; }
    else if (act === 'filter-open') S.open = S.open === v ? null : v;
    else if (act === 'filter-drop') delete S.filters[v];
    else if (act === 'filter-clear') S.filters = {};
    else if (act === 'sort') { if (S.sort === v) S.dir = -S.dir; else { S.sort = v; S.dir = 1; } }
    else if (act === 'loc-filters') S.locMore = !S.locMore;
    else if (act === 'loc-clear') { S.locF = { continent: '', region: '', nation: '', type: '' }; S.locQ = ''; f.location = ''; f.dirty = true; }
    else if (act === 'place') { f.location = v; f.dirty = true; S.locOpen = false; }
    else if (act === 'loot-open') S.lootOpen = !S.lootOpen;
    else if (act === 'item-add') {
      var it = item(id), have = f.loot.items.filter(function (x) { return x.id === id; })[0];
      if (have) have.quantity++; else if (it) f.loot.items.push({ id: it.id, name: it.name, summary: it.summary || '', quantity: 1 });
      S.itemQ = ''; f.lootDirty = f.dirty = true;
    }
    else if (act === 'loot-more' || act === 'loot-less') {
      var li = f.loot.items.filter(function (x) { return x.id === id; })[0];
      li.quantity += act === 'loot-more' ? 1 : -1;
      if (li.quantity < 1) f.loot.items.splice(f.loot.items.indexOf(li), 1);
      f.lootDirty = f.dirty = true;
    }
    render();
  }
  function onInput(ev) {
    var t = ev.target, k = t.getAttribute('data-in'), f = S.fight;
    if (!k) return;
    if (k === 'q') { S.q = t.value; patch('acs-list', listRows()); }
    else if (k === 'search') { S.search = t.value; patch('acs-tbody', tableBody()); }
    else if (k === 'name') { f.name = t.value; f.dirty = true; }
    else if (k === 'desc') {
      f.events = f.events.filter(function (x) { return x.kind !== 'summary'; });
      var text = t.value.replace(/\s*\n\s*/g, ' ').slice(0, DESC_MAX);
      if (text.trim()) f.events.push({ id: 'summary', kind: 'summary', text: text });
      patch('acs-desc-count', text.length + ' of ' + DESC_MAX);
      f.dirty = true;
    }
    else if (k === 'loc') { f.location = t.value; f.dirty = true; S.locQ = t.value; if (!S.locOpen) { S.locOpen = true; render(); } else patch('acs-places', locationResults()); }
    else if (k === 'coin') { f.loot[t.getAttribute('data-k')] = Math.max(0, parseInt(t.value, 10) || 0); f.lootDirty = f.dirty = true; }
    else if (k === 'item-q') { S.itemQ = t.value; patch('acs-itemres', itemResults()); }
    else if (k === 'pop-q') { S.adderQ = t.value; render(); }
    else if (k === 'init') {
      var r = f.rows[+t.getAttribute('data-i')], v = parseInt(t.value, 10);
      r.inits = r.inits || []; r.inits[+t.getAttribute('data-n')] = isNaN(v) ? null : v;
      patch('acs-turns', turnStrip(f));
    }
    else if (k === 'rule-note') { f.events[+t.getAttribute('data-i')].note = t.value; f.dirty = true; }
    else if (k === 'rule-round') { f.events[+t.getAttribute('data-i')].round = Math.max(1, parseInt(t.value, 10) || 1); f.dirty = true; }
    else if (k === 'who-qty') { f.events[+t.getAttribute('data-i')].who[+t.getAttribute('data-j')].qty = Math.max(1, parseInt(t.value, 10) || 1); f.dirty = true; }
  }
  function onChange(ev) {
    var t = ev.target, k = t.getAttribute('data-ch'), f = S.fight;
    if (!k) return;
    var id = t.getAttribute('data-id'), i = +t.getAttribute('data-i');
    if (k === 'sort') setSort(t.value);
    else if (k === 'rule-trigger') { var e = f.events[i]; e.trigger = t.value; if (e.trigger === 'if' && !e.cond) e.cond = 'half'; if (e.trigger === 'round' && !e.round) e.round = 2; f.dirty = true; }
    else if (k === 'rule-cond') { f.events[i].cond = t.value; f.dirty = true; }
    else if (k === 'rule-action') { f.events[i].action = t.value; f.dirty = true; }
    else if (k === 'filter') {
      var key = t.getAttribute('data-k'), list = S.filters[key] || (S.filters[key] = []);
      var at = list.indexOf(t.value);
      if (t.checked && at < 0) list.push(t.value); else if (!t.checked && at >= 0) list.splice(at, 1);
    }
    else if (k === 'locf') S.locF[t.getAttribute('data-k')] = t.value;
    else if (k === 'row-qty') setQty(f, findRow(f, id, false), t.value);
    else if (k === 'picked-qty') setQty(f, f.rows[+id], t.value);
    else if (k === 'person-qty') setQty(f, f.rows.filter(function (x) { return x.as === id; })[0], t.value);
    else if (k === 'pick-qty') {
      if (S.who != null) {
        var w = f.events[S.who].who.filter(function (x) { return x.id === id; })[0];
        var n = parseInt(t.value, 10) || 0;
        if (w) { if (n < 1) f.events[S.who].who.splice(f.events[S.who].who.indexOf(w), 1); else w.qty = n; }
      } else setQty(f, findRow(f, id, S.adder === 'ally'), t.value);
    }
    else if (k === 'loot-qty') {
      var li = f.loot.items.filter(function (x) { return x.id === id; })[0], q = parseInt(t.value, 10) || 0;
      if (q < 1) f.loot.items.splice(f.loot.items.indexOf(li), 1); else li.quantity = q;
      f.lootDirty = f.dirty = true;
    } else return;
    render();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !(S.menu || S.open || S.locOpen || S.who != null || S.adder || S.person || S.doc)) return;
    S.menu = S.open = S.who = S.adder = S.person = S.doc = null; S.locOpen = false; render();
  });
  document.addEventListener('click', function (e) {
    var el = document.getElementById('acs-root');
    if (!el || el.contains(e.target) || !e.target.isConnected || !(S.menu || S.open || S.locOpen)) return;
    S.menu = S.open = null; S.locOpen = false; render();
  });

  /* ── hooks DM Tools already calls ────────────────────────── */
  window.sccRenderSavedEncounters = function () { render(); };
  window.sccLoadSavedEncounters = function () { render(); return load(); };
  /* The Field Guide's Start Combat button lands here. */
  window.sccLoadSavedEncounter = function (id) { openReady(id, true); };
  var after = window.sccAfterCombat;
  window.sccAfterCombat = function (encId, staged) { S.view = 'list'; S.fight = null; render(); return after(encId, staged); };

  window.CombatSetup = { state: S, render: render, list: goList, score: score, payloadRows: payloadRows, fromRow: fromRow, cleanEvents: cleanEvents, open: openReady, markDone: markDone };
  if (document.getElementById('scc-panel-combat')) render();
})();
