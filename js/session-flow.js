/* Session Flow: DM-only, zoomable top-to-bottom flow chart for session prep.
   Top = where the players left off last session. Bottom = the ways this
   session can end. Built live from Supabase every time it opens:
     field_guide_sessions.blocks  -> scenes (h2), choices (scenario_cards,
                                     combat_outcomes), triggers, endings
     session_notes                -> where they left off, active quests
     quests + quest_progress      -> questline badges and progress
     combat_encounters            -> combat moments
     session_flow_marks           -> the DM's own overrides per node
   Read-only against every table except session_flow_marks.
   Graphics come from the redesigned character sheet (window.R6C from
   sheet/next/v2/consts.js) plus the real entity/quest images. */
(function () {
  'use strict';

  var SB_URL = 'https://ebppsgaftzyvftemfeom.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  var LIVE_HOST = 'carlosknightiii.github.io';

  var R6 = window.R6C || { U: {}, I: {}, SKI: {} };
  function gfx(name) { return R6.U && R6.U[name] ? 'sheet/next/v2/assets/' + R6.U[name] + '.webp' : ''; }
  function svgIcon(path, cls) {
    return '<svg class="' + (cls || 'sf-ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (path || '') + '</svg>';
  }
  var ONE_WAY = '<path d="M4 12h12"/><path d="M12 6l6 6-6 6"/><path d="M20 4v16"/>';

  /* The five kinds the DM asked to see. Graphics are the sheet's own art. */
  var KINDS = {
    quest:   { label: 'Quest',            img: 'board',      cls: 'quest', def: 'Moves one of the party\'s quests forward' },
    flavor:  { label: 'Story',            img: 'talk_masks', cls: 'flavor', def: 'Color and characters only, no quest and no fight' },
    irrev:   { label: 'No turning back',  img: null,         cls: 'irrev', svg: ONE_WAY, def: 'A choice that cannot be undone' },
    combat:  { label: 'Combat',           img: 'init',       cls: 'combat', def: 'A fight can happen here' },
    ending:  { label: 'Possible ending',  img: 'rest_long',  cls: 'ending', def: 'The night can reasonably stop here' }
  };
  var KIND_ORDER = ['quest', 'flavor', 'irrev', 'combat', 'ending'];

  var SKILL_KEYS = {
    investigation: 'invest', insight: 'insight', persuasion: 'persuade', nature: 'nature',
    survival: 'survival', perception: 'perception', athletics: 'athletics', stealth: 'stealth',
    arcana: 'arcana', history: 'history', religion: 'religion', 'animal handling': 'animal',
    medicine: 'medicine', deception: 'deceive', intimidation: 'intim', performance: 'perform',
    acrobatics: 'acrobatics', 'sleight of hand': 'sleight'
  };

  /* ── tiny helpers ─────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
  function plain(html) {
    var t = String(html || '')
      .replace(/\[\[[a-z]+:[^\]|]+\|([^\]]+)\]\]/g, '$1')
      .replace(/\[\[[a-z]+:([^\]]+)\]\]/g, '$1')
      .replace(/\[for:[^\]]*\]/g, '')
      .replace(/<\/p>|<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '');
    var ta = document.createElement('textarea');
    ta.innerHTML = t;
    return ta.value.replace(/\s+/g, ' ').trim();
  }
  function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : s; }
  function api(path) {
    return fetch(SB_URL + '/rest/v1/' + path, { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } })
      .then(function (r) { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); });
  }
  function apiWrite(method, path, body, prefer) {
    return fetch(SB_URL + '/rest/v1/' + path, {
      method: method,
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', Prefer: prefer || 'return=minimal' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { if (!r.ok) throw new Error(method + ' ' + path + ' ' + r.status); return r; });
  }
  /* DM decision: no photos on this page (saves Supabase egress). Local icons use gfx(), not this. */
  var SHOW_PHOTOS = false;
  function absImg(u) {
    if (!u || !SHOW_PHOTOS) return '';
    if (/^https?:|^data:/.test(u)) return u;
    return u.replace(/^\//, '');
  }

  /* ── gate ─────────────────────────────────────────────────── */
  function isLocal(h) { return h === 'localhost' || h === '127.0.0.1' || h === '[::1]'; }
  function boot() {
    var embedded = new URLSearchParams(location.search).get('embed') === '1';
    if (embedded) document.body.classList.add('is-embed');
    if (location.hostname !== LIVE_HOST && !embedded) {
      var b = document.getElementById('sf-env-banner');
      b.textContent = '\u26A0 LOCAL DEV BUILD \u2014 NOT LIVE \u2014 ' + (location.host || 'local file');
      b.hidden = false;
      document.documentElement.style.setProperty('--sf-banner-h', b.offsetHeight + 'px');
    }
    if (isLocal(location.hostname)) { try { sessionStorage.setItem('dm_auth', '1'); } catch (e) {} }
    // Remembered sign-in shared with dm.html (localStorage dm_auth).
    try { if (localStorage.getItem('dm_auth') === '1') sessionStorage.setItem('dm_auth', '1'); } catch (e) {}
    var authed = false;
    try { authed = sessionStorage.getItem('dm_auth') === '1'; } catch (e) {}
    if (authed) return start();
    var gate = document.getElementById('sf-gate');
    gate.hidden = false;
    document.getElementById('sf-gate-input').focus();
    document.getElementById('sf-gate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('sf-gate-input');
      if (inp.value === 'anavale-dm') {
        try { sessionStorage.setItem('dm_auth', '1'); localStorage.setItem('dm_auth', '1'); } catch (err) {}
        gate.hidden = true;
        start();
      } else {
        document.getElementById('sf-gate-error').hidden = false;
        inp.value = '';
      }
    });
  }

  /* ── data ─────────────────────────────────────────────────── */
  var D = { sessions: [], notes: {}, quests: {}, progress: {}, ent: {}, photos: {}, encounters: [], marks: {} };
  var CUR = null; // current session number

  function loadShared() {
    return Promise.all([
      api('field_guide_sessions?select=session_number&order=session_number'),
      api('session_notes?select=session_number,session_date,session_status,session_summary,player_decisions,loose_threads,opening_recap_read_aloud,opening_recap_dm_notes,opening_location_ref,quest_ids_active&order=session_number'),
      api('quests?select=id,name,status,stakes,scope,thumbnail,personal_pc,short_description,beats,level_up_trigger,suggested_level'),
      api('quest_progress?select=quest_id,beat_order,status,completed_in_session'),
      api('world_characters?select=id,name,image,category'),
      api('creatures?select=id,name,image,tier'),
      api('cities?select=id,name,image,continent,region,nation,map_coords'),
      api('pois?select=id,name,image,continent,region,nation,summary,tags'),
      api('nations?select=id,name,image,region'),
      api('items?select=id,name,image'),
      api('organizations?select=id,name,image'),
      api('player_characters?select=id,name'),
      api('character_photo?select=character_id,storage_path')
    ]).then(function (r) {
      D.sessions = r[0].map(function (x) { return x.session_number; });
      r[1].forEach(function (n) { D.notes[n.session_number] = n; });
      r[2].forEach(function (q) { D.quests[q.id] = q; });
      r[3].forEach(function (p) { (D.progress[p.quest_id] = D.progress[p.quest_id] || []).push(p); });
      var put = function (type, arr) { D.ent[type] = {}; arr.forEach(function (e) { D.ent[type][e.id] = e; }); };
      put('character', r[4]); put('creature', r[5]); put('city', r[6]); put('poi', r[7]);
      put('nation', r[8]); put('item', r[9]); put('organization', r[10]); put('pc', r[11]);
      r[12].forEach(function (p) { D.photos[p.character_id] = SB_URL + '/storage/v1/object/public/character-photos/' + p.storage_path; });
    });
  }
  function entity(type, id) {
    if (!id) return null;
    type = { npc: 'character' }[type] || type;
    var tables = type === 'city' ? ['city', 'poi', 'nation'] : type === 'poi' ? ['poi', 'city'] : [type];
    for (var i = 0; i < tables.length; i++) {
      var e = D.ent[tables[i]] && D.ent[tables[i]][id];
      if (e) {
        var img = tables[i] === 'pc' ? D.photos[id] : e.image;
        var face = type === 'character' || type === 'pc' || (type === 'creature' && e.tier === 'humanoid');
        return { id: id, type: tables[i], name: e.name, img: absImg(img), face: face };
      }
    }
    return null;
  }

  /* ── parse the Field Guide into a flow graph ─────────────── */
  function walk(blocks, fn) {
    (blocks || []).forEach(function (b) {
      fn(b);
      (b.cards || []).forEach(function (c) { walk(c.blocks, fn); });
      (b.outcomes || []).forEach(function (o) { walk(o.blocks, fn); });
    });
  }
  function scanInfo(blocks) {
    var info = { featured: [], quests: [], checks: [], combat: [], comedy: 0, jumps: [], links: [], outline: [] };
    var seenF = {};
    walk(blocks, function (b) {
      (b.featured || []).forEach(function (f) {
        var k = f.type + ':' + f.id;
        if (!seenF[k]) { seenF[k] = 1; info.featured.push(f); }
      });
      if (b.category === 'quest_beats' && b.quest_id) info.quests.push(b.quest_id);
      if (b.category === 'comedy') info.comedy++;
      if (b.combat_encounter_id) info.combat.push({ id: b.combat_encounter_id, label: b.label || '' });
      if (b.category === 'combat_outcomes') info.combat.push({ id: null, label: b.label || 'Combat' });
      var html = (b.html || '') + ' ' + (b.text || '');
      var m, re = /\[\[([a-z]+):([^\]|]+)(?:\|[^\]]*)?\]\]/g;
      while ((m = re.exec(html))) {
        if (m[1] === 'quest') info.quests.push(m[2]);
        else if (m[1] === 'block') info.jumps.push(m[2]);
        else info.links.push({ type: m[1], id: m[2] });
      }
      var ck = /\uD83C\uDFB2\s*(?:<em>)?([\s\S]*?)(?:<\/em>)?\s*<strong>([^<]*?)\s*DC\s*(\d+)\s*<\/strong>/g;
      while ((m = ck.exec(html))) info.checks.push({ name: plain(m[1]), skill: plain(m[2]), dc: +m[3] });
      if (b.type === 'box' && b.label && b.category !== 'scenario_cards') {
        info.outline.push({ cat: b.category || 'box', label: b.label });
      }
    });
    var uq = {}; info.quests = info.quests.filter(function (q) { return D.quests[q] && !uq[q] && (uq[q] = 1); });
    return info;
  }

  function isTriggerBox(b) {
    return b.type === 'box' && b.category === 'dm_only' && /^trigger\b/i.test(b.label || '');
  }
  function isPacingBox(b) {
    return b.type === 'box' && /pacing checkpoint|stop here|good place to stop/i.test(b.label || '');
  }
  function isDetour(sec) {
    if (/^(detour|optional|side trip)\b/i.test(sec.title)) return true;
    var first = sec.blocks.find(function (b) { return b.category === 'dm_only'; });
    return !!(first && /^\s*optional\b/i.test(plain(first.html)));
  }

  function sectionsOf(blocks) {
    var secs = [], cur = null, title = '';
    blocks.forEach(function (b, i) {
      if (b.type === 'h1' && !title) { title = b.text || b.title || ''; return; }
      if (b.type === 'h2') {
        cur = { key: b.id || 'h2-' + slug(b.text || b.title || i), title: b.text || b.title || 'Scene', h2: b, blocks: [] };
        secs.push(cur);
        return;
      }
      if (!cur) { cur = { key: 'opening', title: title || 'Opening', h2: null, blocks: [] }; secs.push(cur); }
      cur.blocks.push(b);
    });
    return { title: title, sections: secs };
  }

  function buildGraph(num, fg) {
    var nodes = [], edges = [], byKey = {}, anchorToSection = {};
    function add(n) { n.kinds = n.kinds || {}; nodes.push(n); byKey[n.key] = n; return n; }
    function link(a, b, style) { if (a && b) edges.push({ from: a.key || a, to: b.key || b, style: style || 'main' }); }

    var parsed = sectionsOf(fg.blocks || []);
    var secs = parsed.sections;
    secs.forEach(function (s) {
      if (s.h2 && s.h2.id) anchorToSection[s.h2.id] = s.key;
      walk(s.blocks, function (b) { if (b.id) anchorToSection[b.id] = s.key; });
      s.detour = isDetour(s);
    });
    var secIndex = {}; secs.forEach(function (s, i) { secIndex[s.key] = i; });

    /* start: where they left off */
    var prev = D.notes[num - 1] || null, here = D.notes[num] || {};
    var start = add({
      key: '__start', type: 'start', row: 0, lane: 'main',
      title: 'Where they left off',
      prev: prev, here: here, sessionTitle: parsed.title
    });

    // Scenes that only a forward jump leads into. When every scene from here to
    // the end of its lane is like that, they are alternatives that each end the
    // session, so they take no tails from the scene before them.
    var jumpTargets = {};
    secs.forEach(function (s, si) {
      s.blocks.forEach(function (b) {
        if (b.category !== 'scenario_cards' && b.category !== 'combat_outcomes') return;
        (b.category === 'scenario_cards' ? (b.cards || []) : (b.outcomes || [])).forEach(function (c) {
          scanInfo(c.blocks || []).jumps.forEach(function (j) {
            var t = anchorToSection[j];
            if (t && t !== s.key && secIndex[t] > si && secs[secIndex[t]].detour === s.detour) jumpTargets[t] = true;
          });
        });
      });
    });
    var rows = 1;
    function lane(list, laneName, firstRow, entry) {
      var row = firstRow, tails = entry ? [entry] : [];
      var tailStyle = laneName === 'detour' ? 'optional' : 'main';
      list.forEach(function (s, si) {
        var info = scanInfo(s.blocks);
        var sec = add({
          key: 'sec:' + s.key, type: 'section', row: row++, lane: laneName, title: s.title,
          info: info, blocks: s.blocks, detour: s.detour, secKey: s.key, h2: s.h2,
          firstScene: si === 0 && laneName === 'main', opening: (D.notes[num] || {}).opening_location_ref || null
        });
        if (info.quests.length) sec.kinds.quest = true;
        if (info.combat.length) sec.kinds.combat = true;
        var exclusive = si > 0 && list.slice(si).every(function (x) { return jumpTargets[x.key]; });
        if (exclusive) {
          // alternatives: the previous scene's loose ends are session endings
          tails.forEach(function (t) { if (t.type === 'option') { t.kinds.ending = true; t.isEnding = true; } });
        } else {
          tails.forEach(function (t) { link(t, sec, tailStyle); });
        }
        tails = [sec];
        s.blocks.forEach(function (b, bi) {
          if (isTriggerBox(b) || (b.combat_encounter_id && b.category !== 'scenario_cards' && b.category !== 'combat_outcomes')) {
            var inline = !!b.combat_encounter_id; // a planned fight sits on the main line
            var trig = add({
              key: 'b:' + (b.id || slug(b.label) || bi), type: 'event', row: row++, lane: laneName, side: inline ? 0 : 1,
              title: (b.label || 'Event').replace(/^trigger:\s*/i, ''), info: scanInfo([b]), blocks: [b], encounter: b.combat_encounter_id || null
            });
            if (b.combat_encounter_id) trig.kinds.combat = true;
            if (trig.info.quests.length) trig.kinds.quest = true;
            tails.forEach(function (t) { link(t, trig, inline ? 'main' : 'side'); });
            if (inline) tails = [trig];
            return;
          }
          if (isPacingBox(b)) {
            var stop = add({
              key: 'b:' + (b.id || slug(b.label) || bi), type: 'ending', early: true, row: row++, lane: laneName, side: -1,
              title: 'Early stop', sub: b.label, info: scanInfo([b]), blocks: [b]
            });
            stop.kinds.ending = true;
            tails.forEach(function (t) { link(t, stop, 'side'); });
            return;
          }
          var isChoice = b.category === 'scenario_cards' || b.category === 'combat_outcomes';
          if (!isChoice) return;
          var opts = b.category === 'scenario_cards' ? (b.cards || []) : (b.outcomes || []);
          if (!opts.length) return;
          var ckey = b.id || (b.beat_label ? slug(b.beat_label) : slug(b.label) || 'choice-' + bi);
          var choice = add({
            key: 'c:' + ckey, type: 'choice', row: row++, lane: laneName, title: b.label || b.beat_label || 'What do they do?',
            combatChoice: b.category === 'combat_outcomes', blocks: [b], info: { quests: [], featured: [], checks: [], combat: [], outline: [] }
          });
          if (choice.combatChoice) choice.kinds.combat = true;
          tails.forEach(function (t) { link(t, choice, 'main'); });
          var optRow = row++, newTails = [];
          opts.forEach(function (c, ci) {
            var oinfo = scanInfo(c.blocks || []);
            if (c.decision && c.decision.affects_quest_id && D.quests[c.decision.affects_quest_id] && oinfo.quests.indexOf(c.decision.affects_quest_id) < 0) {
              oinfo.quests.push(c.decision.affects_quest_id);
            }
            var opt = add({
              key: 'o:' + ckey + '/' + (c.id || slug(c.title || c.label) || ci), type: 'option', row: optRow, lane: laneName,
              title: c.title || c.label || 'Option', entityRef: c.entity || null, decision: c.decision || null,
              duration: c.duration_label || '', info: oinfo, blocks: c.blocks || [], encounter: c.combat_encounter_id || null,
              description: c.description || ''
            });
            if (oinfo.quests.length) opt.kinds.quest = true;
            if (oinfo.combat.length || c.combat_encounter_id || choice.combatChoice) opt.kinds.combat = true;
            link(choice, opt, 'branch');
            // A card that sends the table to another scene: draw that jump
            // forward only. Backward jumps become a "can go back to" note.
            var fwd = null, back = [];
            oinfo.jumps.forEach(function (j) {
              var target = anchorToSection[j];
              if (!target || target === s.key) return;
              var tsec = secs[secIndex[target]];
              if (tsec.detour !== s.detour) { opt.sideTrip = tsec.title; return; }
              if (secIndex[target] > secIndex[s.key]) { if (!fwd) fwd = target; } else back.push(target);
            });
            opt.backTo = back.map(function (k) { return secs[secIndex[k]].title; });
            if (fwd) { opt.jumpTo = 'sec:' + fwd; opt.jumpedInto = true; } else newTails.push(opt);
          });
          // a hub whose options all send the table elsewhere has no tail:
          // the scenes it points at are reached by their jump lines
          tails = newTails;
        });
      });
      return { row: row, tails: tails };
    }

    var mainSecs = secs.filter(function (s) { return !s.detour; });
    var detSecs = secs.filter(function (s) { return s.detour; });
    var mainRes = lane(mainSecs, 'main', 1, start);

    // endings: the options of the last choice in the last main scene; if the
    // last scene has no choice, the scene itself is the ending.
    var mainNodes = nodes.filter(function (n) { return n.lane === 'main'; });
    var lastRow = Math.max.apply(null, mainNodes.map(function (n) { return n.row; }));
    var lastOpts = mainNodes.filter(function (n) { return n.row === lastRow && n.type === 'option'; });
    if (lastOpts.length) {
      lastOpts.forEach(function (o) { o.kinds.ending = true; o.isEnding = true; });
    } else {
      var endNode = add({ key: '__end', type: 'ending', row: lastRow + 1, lane: 'main', title: 'Session ends', sub: 'After the last scene', info: scanInfo([]) });
      endNode.kinds.ending = true;
      mainRes.tails.forEach(function (t) { link(t, endNode, 'main'); });
    }

    if (detSecs.length) {
      var dres = lane(detSecs, 'detour', 1, null);
      var firstDet = byKey['sec:' + detSecs[0].key];
      link(start, firstDet, 'optional');
      var dNodes = nodes.filter(function (n) { return n.lane === 'detour'; });
      var dLast = Math.max.apply(null, dNodes.map(function (n) { return n.row; }));
      dNodes.forEach(function (n) { if (n.row === dLast && n.type === 'option') { n.kinds.ending = true; n.isEnding = true; n.detourEnd = true; } });
    }

    // forward jumps from hub options; a scene that a hub points at is an
    // optional visit, so the plain line into it is drawn dashed
    var jumpTargets = {};
    nodes.forEach(function (n) { if (n.jumpTo && byKey[n.jumpTo]) { link(n, byKey[n.jumpTo], 'jump'); jumpTargets[n.jumpTo] = 1; } });
    edges.forEach(function (e) { if (e.style === 'main' && jumpTargets[e.to]) e.style = 'optional'; });

    // de-duplicate edges
    var seen = {};
    edges = edges.filter(function (e) { var k = e.from + '>' + e.to; if (seen[k]) return false; seen[k] = 1; return true; });

    // unlinked prepared encounters for this session
    var linked = {};
    nodes.forEach(function (n) { (n.info && n.info.combat || []).forEach(function (c) { if (c.id) linked[c.id] = 1; }); if (n.encounter) linked[n.encounter] = 1; });
    var loose = D.encounters.filter(function (e) { return !linked[e.id]; });
    start.looseEncounters = loose;

    // flavor = no questline, no combat, no decision that ends the night
    nodes.forEach(function (n) {
      if (n.type === 'start' || n.type === 'choice') return;
      if (!n.kinds.quest && !n.kinds.combat && !n.kinds.ending && !(n.decision && n.decision.affects_quest_id)) n.kinds.flavor = true;
    });
    nodes.forEach(function (n) { n.auto = JSON.parse(JSON.stringify(n.kinds)); });
    return { nodes: nodes, edges: edges, byKey: byKey, title: parsed.title };
  }

  /* apply the DM's saved overrides on top of auto-detected kinds */
  function effectiveKinds(n) {
    var k = {}, auto = n.auto || {}, m = (D.marks[n.key] && D.marks[n.key].marks) || {};
    KIND_ORDER.forEach(function (kind) {
      k[kind] = Object.prototype.hasOwnProperty.call(m, kind) ? !!m[kind] : !!auto[kind];
    });
    if (k.quest || k.combat || k.irrev) k.flavor = Object.prototype.hasOwnProperty.call(m, 'flavor') ? !!m.flavor : false;
    return k;
  }

  /* ── rendering ────────────────────────────────────────────── */
  var G = null, VIEW = { x: 0, y: 0, s: 1 }, HILITE = null;

  function avatar(ref, size, cls) {
    var e = ref && entity(ref.type, ref.id);
    if (!e) return '';
    var inner = e.img
      ? '<img src="' + esc(e.img) + '" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'sf-av-letter\',textContent:' + esc(JSON.stringify(e.name.charAt(0))) + '}))">'
      : '<span class="sf-av-letter">' + esc(e.name.charAt(0)) + '</span>';
    return '<span class="sf-av ' + (e.face ? 'is-face ' : '') + (e.type === 'pc' ? 'is-pc ' : '') + (cls || '') + '" style="--sf-av:' + size + 'px" title="' + esc(e.name) + '">' + inner + '</span>';
  }
  function kindBadge(kind, small) {
    var K = KINDS[kind];
    var art = K.img ? '<img src="' + gfx(K.img) + '" alt="">' : svgIcon(K.svg, 'sf-ico');
    return '<span class="sf-kind sf-kind--' + K.cls + (small ? ' is-small' : '') + '" title="' + esc(K.label) + '">' + art + (small ? '' : '<span>' + esc(K.label) + '</span>') + '</span>';
  }
  function questChip(qid) {
    var q = D.quests[qid]; if (!q) return '';
    var prog = D.progress[qid] || [], done = prog.filter(function (p) { return p.status === 'completed'; }).length;
    var total = Array.isArray(q.beats) ? q.beats.length : prog.length;
    return '<button type="button" class="sf-qchip" data-quest="' + esc(qid) + '" title="Open quest details: ' + esc(q.name) + '">' + (absImg(q.thumbnail) ? '<img src="' + esc(absImg(q.thumbnail)) + '" alt="">' : '') +
      '<span>' + esc(q.name) + (total ? ' <em>' + done + '/' + total + '</em>' : '') + '</span></button>';
  }
  function checkChip(c) {
    var k = SKILL_KEYS[(c.skill.split(/\s+or\s+/i)[0] || '').toLowerCase()];
    var ic = k && R6.SKI && R6.SKI[k] ? svgIcon(R6.SKI[k], 'sf-ico sf-ico-sm') : '';
    return '<span class="sf-check" title="' + esc(c.name + ': ' + c.skill + ' DC ' + c.dc) + '">' + ic + esc(c.skill) + ' <b>DC ' + c.dc + '</b></span>';
  }
  function cast(info, max) {
    var seen = {}, out = [];
    (info.featured || []).concat(info.links || []).forEach(function (f) {
      if (out.length >= max) return;
      var t = f.type === 'npc' ? 'character' : f.type;
      if (['character', 'creature', 'pc'].indexOf(t) < 0) return;
      var k = t + ':' + f.id; if (seen[k]) return; seen[k] = 1;
      var a = avatar({ type: t, id: f.id }, 30); if (a) out.push(a);
    });
    return out.length ? '<div class="sf-cast">' + out.join('') + '</div>' : '';
  }
  function placeImage(info, n) {
    var all = (info.featured || []).concat(info.links || []);
    if (n && n.blocks) {
      // the scene's own location first: the h2's featured place, then a
      // place named in its first read-aloud, then (first scene only) the
      // session's opening location
      var lead = [];
      if (n.h2 && n.h2.featured) lead = lead.concat(n.h2.featured);
      var ra = n.blocks.find(function (b) { return b.category === 'read_aloud'; });
      if (ra) lead = lead.concat(scanInfo([ra]).featured, scanInfo([ra]).links);
      if (n.firstScene && n.opening) lead.push(n.opening);
      lead = lead.filter(function (f) { return ['poi', 'city', 'nation'].indexOf(f.type) >= 0; });
      all = lead.concat(all);
    }
    var pick = function (types) {
      for (var i = 0; i < all.length; i++) {
        if (types.indexOf(all[i].type) < 0) continue;
        var e = entity(all[i].type, all[i].id);
        if (e && e.img) return e;
      }
      return null;
    };
    return pick(['poi', 'city', 'nation']) || pick(['creature', 'character', 'item']) || null;
  }
  function badgesRow(n, k) {
    var out = KIND_ORDER.filter(function (kind) { return k[kind]; }).map(function (kind) { return kindBadge(kind, true); });
    return out.length ? '<div class="sf-badges">' + out.join('') + '</div>' : '';
  }

  /* Short, scannable version of a recap: its sentences as brief bullets. */
  function bullets(text, max, each) {
    var parts = plain(text).split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(function (x) { return x.trim(); }).filter(Boolean);
    return parts.slice(0, max).map(function (x) { return clip(x.replace(/\.$/, ''), each); });
  }
  function recapOf(n) {
    var here = n.here || {}, prev = n.prev;
    return here.opening_recap_dm_notes || (prev && prev.session_summary) || '';
  }
  function nodeHtml(n) {
    var k = effectiveKinds(n);
    var classes = ['sf-node', 'sf-node--' + n.type];
    KIND_ORDER.forEach(function (kind) { if (k[kind]) classes.push('is-' + KINDS[kind].cls); });
    if (n.lane === 'detour') classes.push('is-detour');
    if (n.side) classes.push('is-side');
    var note = D.marks[n.key] && D.marks[n.key].note;
    var noteHtml = note ? '<div class="sf-node-note">' + svgIcon(R6.I && R6.I.pencil, 'sf-ico sf-ico-sm') + esc(clip(note, 90)) + '</div>' : '';
    var h = '';
    if (n.type === 'start') {
      var prev = n.prev, here = n.here || {};
      var loc = here.opening_location_ref ? entity(here.opening_location_ref.type, here.opening_location_ref.id) : null;
      var party = Object.keys(D.ent.pc || {}).map(function (id) { return avatar({ type: 'pc', id: id }, 40); }).join('');
      var quests = (here.quest_ids_active || []).map(questChip).join('');
      var recap = here.opening_recap_dm_notes || (prev && prev.session_summary) || '';
      h = '<div class="sf-start-parch" style="background-image:url(' + gfx('parch') + ')">' +
        '<div class="sf-start-head"><img class="sf-start-quill" src="' + gfx('quill') + '" alt="">' +
        '<div><div class="sf-eyebrow sf-eyebrow--ink">' + (prev ? 'End of Session ' + prev.session_number : 'Start of the campaign') + '</div>' +
        '<div class="sf-start-title">Where they left off</div></div>' +
        (loc ? '<div class="sf-start-loc">' + (loc.img ? '<img src="' + esc(loc.img) + '" alt="">' : '') + '<span>' + esc(loc.name) + '</span></div>' : '') + '</div>' +
        '<ul class="sf-start-list">' + bullets(recap, 5, 80).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="sf-start-foot">' +
        (party ? '<div class="sf-start-party">' + party + '</div>' : '') +
        (quests ? '<div class="sf-eyebrow">Active quests</div><div class="sf-qrow">' + quests + '</div>' : '') +
        (n.looseEncounters && n.looseEncounters.length ? '<div class="sf-eyebrow">Combat prepped for this session</div><div class="sf-qrow">' +
          n.looseEncounters.map(function (e) { return '<a class="sf-enc" href="dm.html?tab=session&panel=combat&encounter=' + encodeURIComponent(e.id) + '" target="_blank" rel="opener">' + kindBadge('combat', true) + esc(e.name) + '</a>'; }).join('') + '</div>' : '') +
        '</div>';
    } else if (n.type === 'section') {
      var img = placeImage(n.info, n);
      var bg = img ? img.img : gfx(n.lane === 'detour' ? 'explorer' : 'loc');
      h = '<div class="sf-sec-banner" style="background-image:url(' + esc(bg) + ')">' +
        '<div class="sf-sec-shade"></div>' +
        '<div class="sf-sec-head"><div class="sf-eyebrow">' + (n.detour ? 'Optional detour' : 'Scene') + (img ? ' &middot; ' + esc(img.name) : '') + '</div>' +
        '<div class="sf-sec-title">' + esc(n.title) + '</div></div></div>' +
        '<div class="sf-sec-body">' + badgesRow(n, k) + cast(n.info, 7) +
        (n.info.quests.length ? '<div class="sf-qrow">' + n.info.quests.map(questChip).join('') + '</div>' : '') +
        (n.info.checks.length ? '<div class="sf-qrow">' + n.info.checks.slice(0, 4).map(checkChip).join('') + (n.info.checks.length > 4 ? '<span class="sf-more">+' + (n.info.checks.length - 4) + '</span>' : '') + '</div>' : '') +
        (n.info.comedy ? '<div class="sf-mini"><img src="' + gfx('talk_masks') + '" alt="">' + n.info.comedy + ' comedy beat' + (n.info.comedy > 1 ? 's' : '') + '</div>' : '') +
        noteHtml + '</div>';
    } else if (n.type === 'choice') {
      h = '<div class="sf-choice-icon"><img src="' + gfx(n.combatChoice ? 'oppattack' : 'talk_bubbles') + '" alt=""></div>' +
        '<div class="sf-choice-text"><div class="sf-eyebrow">' + (n.combatChoice ? 'How the fight ends' : 'The table decides') + '</div><div class="sf-choice-title">' + esc(n.title) + '</div>' + noteHtml + '</div>';
    } else if (n.type === 'option') {
      var ent = n.entityRef ? entity(n.entityRef.type, n.entityRef.id) : null;
      h = (n.isEnding ? '<div class="sf-end-ribbon"><img src="' + gfx(n.detourEnd ? 'explorer' : 'rest_long') + '" alt="">' + (n.detourEnd ? 'Detour ends' : 'Session can end here') + '</div>' : '') +
        '<div class="sf-opt-head">' + (ent ? avatar(n.entityRef, 52) : '<span class="sf-av sf-av--icon" style="--sf-av:52px"><img src="' + gfx('bubbles3') + '" alt=""></span>') +
        '<div class="sf-opt-title">' + esc(n.title) + (n.duration ? '<div class="sf-opt-sub">' + esc(n.duration) + '</div>' : '') + '</div></div>' +
        (n.decision ? '<div class="sf-decision">' + svgIcon(R6.I && R6.I.link, 'sf-ico sf-ico-sm') + '<span>' + esc(n.decision.label || 'Logged decision') + '</span></div>' : '') +
        badgesRow(n, k) +
        (n.info.quests.length ? '<div class="sf-qrow">' + n.info.quests.map(questChip).join('') + '</div>' : '') +
        (n.info.checks.length ? '<div class="sf-qrow">' + n.info.checks.slice(0, 2).map(checkChip).join('') + '</div>' : '') +
        (n.jumpTo ? '<div class="sf-mini sf-mini--jump">' + svgIcon(R6.I && R6.I.chevd, 'sf-ico sf-ico-sm') + 'Goes to ' + esc(G.byKey[n.jumpTo] ? G.byKey[n.jumpTo].title : 'another scene') + '</div>' : '') +
        (n.sideTrip ? '<div class="sf-mini sf-mini--jump">' + svgIcon(R6.I && R6.I.compass, 'sf-ico sf-ico-sm') + 'Can lead to ' + esc(n.sideTrip) + '</div>' : '') +
        (n.backTo && n.backTo.length ? '<div class="sf-mini">Can go back to ' + esc(n.backTo.join(', ')) + '</div>' : '') +
        noteHtml;
    } else if (n.type === 'event') {
      h = '<div class="sf-event-head"><img src="' + gfx(n.encounter ? 'init' : 'alert') + '" alt=""><div><div class="sf-eyebrow">' + (n.encounter ? 'Combat' : 'Only if this happens') + '</div>' +
        '<div class="sf-event-title">' + esc(n.title) + '</div></div></div>' +
        '<p class="sf-event-text">' + esc(clip(plain(n.blocks[0] && n.blocks[0].html), 150)) + '</p>' + badgesRow(n, k) + noteHtml;
    } else if (n.type === 'ending') {
      h = '<div class="sf-end-ribbon"><img src="' + gfx(n.early ? 'camp_night' : 'rest_long') + '" alt="">' + (n.early ? 'Stop early if the table is tired' : 'Session ends') + '</div>' +
        '<div class="sf-opt-title">' + esc(n.title) + (n.sub ? '<div class="sf-opt-sub">' + esc(n.sub) + '</div>' : '') + '</div>' + noteHtml;
    }
    var far = n.type === 'start' ? 'Where they left off' : n.type === 'ending' && n.early ? 'Early stop' : n.title;
    return '<div class="' + classes.join(' ') + '" data-key="' + esc(n.key) + '" tabindex="0" role="button">' + h + '<div class="sf-far-label" aria-hidden="true">' + esc(far) + '</div></div>';
  }

  var COLW = { start: 460, section: 320, choice: 300, option: 220, event: 250, ending: 230 };
  var GAP_X = 26, GAP_Y = 70, LANE_GAP = 140;

  function layout() {
    var inSrc = {}, seen = {};
    G.edges.forEach(function (e) {
      if (e.style === 'side') return;
      var k = e.to + '|' + e.from; if (seen[k]) return; seen[k] = 1;
      inSrc[e.to] = (inSrc[e.to] || 0) + 1;
    });
    var nodesEl = document.getElementById('sf-nodes');
    nodesEl.innerHTML = G.nodes.map(nodeHtml).join('');
    var els = {};
    nodesEl.querySelectorAll('.sf-node').forEach(function (el) { els[el.getAttribute('data-key')] = el; });
    G.nodes.forEach(function (n) {
      var el = els[n.key]; el.style.width = (COLW[n.type] || 240) + 'px';
      n.w = COLW[n.type] || 240; n.h = el.offsetHeight; n.el = el;
    });
    // rows per lane
    function rowsOf(laneName) {
      var r = {};
      G.nodes.forEach(function (n) { if (n.lane === laneName) (r[n.row] = r[n.row] || []).push(n); });
      return r;
    }
    var main = rowsOf('main'), det = rowsOf('detour');
    function rowWidth(list) {
      var center = list.filter(function (n) { return !n.side; });
      var w = center.reduce(function (a, n) { return a + n.w; }, 0) + Math.max(0, center.length - 1) * GAP_X;
      return w;
    }
    var mainHalf = 0;
    Object.keys(main).forEach(function (r) {
      var w = rowWidth(main[r]) / 2;
      main[r].forEach(function (n) { if (n.side) w = Math.max(w, 180 + n.w); });
      mainHalf = Math.max(mainHalf, w);
    });
    var detHalf = 0;
    Object.keys(det).forEach(function (r) {
      var w = rowWidth(det[r]) / 2;
      det[r].forEach(function (n) { if (n.side) w = Math.max(w, 180 + n.w); });
      detHalf = Math.max(detHalf, w);
    });
    var mainCx = mainHalf + 40, detCx = mainCx + mainHalf + LANE_GAP + detHalf;
    // y per row: each lane stacks its own rows
    function place(rows, cx) {
      var y = 40;
      Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
        var list = rows[r], center = list.filter(function (n) { return !n.side; });
        // leave room above a scene that many separate options merge into
        var merge = 0;
        center.forEach(function (n) { merge = Math.max(merge, inSrc[n.key] || 0); });
        if (merge > 1) y += (merge - 1) * 14;
        var w = rowWidth(list), x = cx - w / 2, maxH = 0;
        center.forEach(function (n) { n.x = x; n.y = y; x += n.w + GAP_X; maxH = Math.max(maxH, n.h); });
        list.forEach(function (n) {
          if (!n.side) return;
          n.x = n.side > 0 ? cx + 150 : cx - 150 - n.w; n.y = y; maxH = Math.max(maxH, n.h);
        });
        y += maxH + GAP_Y;
      });
      return y;
    }
    var mainBottom = place(main, mainCx);
    // detour lane starts level with the first scene
    var firstScene = G.nodes.find(function (n) { return n.type === 'section' && n.lane === 'main'; });
    var detBottom = 0;
    if (Object.keys(det).length) {
      var offY = firstScene ? firstScene.y : 40;
      var tmp = place(det, detCx);
      G.nodes.forEach(function (n) { if (n.lane === 'detour') n.y += offY - 40; });
      detBottom = tmp + offY;
    }
    G.width = (Object.keys(det).length ? detCx + detHalf : mainCx + mainHalf) + 80;
    G.height = Math.max(mainBottom, detBottom) + 40;
    G.nodes.forEach(function (n) { n.el.style.left = n.x + 'px'; n.el.style.top = n.y + 'px'; });
    var stage = document.getElementById('sf-stage');
    stage.style.width = G.width + 'px'; stage.style.height = G.height + 'px';
    drawEdges();
  }

  function drawEdges() {
    var svg = document.getElementById('sf-edges');
    svg.setAttribute('width', G.width); svg.setAttribute('height', G.height);
    svg.setAttribute('viewBox', '0 0 ' + G.width + ' ' + G.height);
    var defs = '<defs>' + ['main', 'branch', 'jump', 'optional', 'side', 'lit'].map(function (s) {
      return '<marker id="sf-arrow-' + s + '" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="sf-arrowhead sf-arrowhead--' + s + '"/></marker>';
    }).join('') + '</defs>';
    var inN = {}, inI = {}, jN = 0;
    G.edges.forEach(function (e) { if (e.style !== 'side') inN[e.to] = (inN[e.to] || 0) + 1; });
    // Spread edges so no two different routes share a line. Edges fanning out of
    // one choice (branch) deliberately share one bus line.
    var rk = {};
    function rank(group, id, item) { var g = rk[group] = rk[group] || []; if (g.indexOf(item) < 0) g.push(item); return { i: g.indexOf(item) }; }
    var info = G.edges.map(function (e) {
      var o = {};
      if (e.style === 'side') {
        o.sOut = rank('so:' + e.from, e, e).i; o.sIn = rank('si:' + e.to, e, e).i;
      } else {
        if (e.style !== 'branch') o.nOut = rank('no:' + e.from, e, e).i;
        o.srcIn = rank('sn:' + e.to, e, e.from).i;
      }
      return o;
    });
    G.edges.forEach(function (e, i) {
      var o = info[i];
      if (e.style === 'side') { o.sOutN = rk['so:' + e.from].length; o.sInN = rk['si:' + e.to].length; }
      else { o.nOutN = (rk['no:' + e.from] || []).length; o.srcInN = rk['sn:' + e.to].length; }
    });
    var paths = G.edges.map(function (e, ei) {
      var o = info[ei];
      var a = G.byKey[e.from], b = G.byKey[e.to];
      if (!a || !b || a.x == null || b.x == null) return '';
      var x1, y1, x2, y2, d, jc = -1;
      function poly(pts) { return 'M' + pts.map(function (q) { return q[0] + ' ' + q[1]; }).join(' L'); }
      if (e.style === 'side') {
        var right = b.x > a.x + a.w / 2;
        x1 = right ? a.x + a.w : a.x; y1 = a.y + Math.min(a.h / 2, 60) + (o.sOut - (o.sOutN - 1) / 2) * 16;
        x2 = right ? b.x : b.x + b.w; y2 = b.y + Math.min(b.h / 2, 40) + (o.sIn - (o.sInN - 1) / 2) * 16;
        var xv = right ? x2 - 36 - o.sIn * 10 : x2 + 36 + o.sIn * 10;
        if (right ? x1 <= xv : x1 >= xv) {
          d = poly([[x1, y1], [xv, y1], [xv, y2], [x2, y2]]);
        } else {
          var bx = right ? a.x + a.w - 24 - o.sOut * 14 : a.x + 24 + o.sOut * 14;
          d = poly([[bx, a.y + a.h], [bx, y2], [x2, y2]]);
        }
      } else if (b.y <= a.y + 4) {
        x1 = a.x + a.w; y1 = a.y + 40; x2 = b.x + b.w; y2 = b.y + 40;
        var xr = Math.max(a.x + a.w, b.x + b.w) + 40;
        d = poly([[x1, y1], [xr, y1], [xr, y2], [x2, y2]]);
      } else {
        x1 = a.x + a.w / 2 + (o.nOutN > 1 ? (o.nOut - (o.nOutN - 1) / 2) * 22 : 0); y1 = a.y + a.h; y2 = b.y - 4;
        var ix = inI[e.to] = (inI[e.to] || 0) + 1, nIn = inN[e.to] || 1;
        x2 = nIn > 1 ? b.x + Math.min(b.w - 20, 60 + (ix - 1) * Math.max(18, (b.w - 120) / Math.max(nIn - 1, 1))) : b.x + b.w / 2;
        jc = e.style === 'jump' ? (jN++ % 5) : -1;
        if (e.style === 'jump' && y2 - y1 > 420) {
          var side = x2 >= x1 ? 1 : -1, outer = (side > 0 ? Math.max(a.x + a.w, b.x + b.w) : Math.min(a.x, b.x)) + side * (50 + jc * 22);
          var yj = y2 - 30 - (o.srcInN > 1 ? o.srcIn * 14 : 0);
          d = poly([[x1, y1], [x1, y1 + 30], [outer, y1 + 30], [outer, yj], [x2, yj], [x2, y2]]);
        } else {
          var ym = Math.round(Math.max(y1 + 8, y2 - 26 - (o.srcInN > 1 ? o.srcIn * 14 : 0) + (jc >= 0 ? (jc - 2) * 5 : 0)));
          d = x1 === x2 ? poly([[x1, y1], [x2, y2]]) : poly([[x1, y1], [x1, ym], [x2, ym], [x2, y2]]);
        }
      }
      return '<path class="sf-edge sf-edge--' + e.style + (jc >= 0 ? ' sf-jc' + jc : '') + '" data-from="' + esc(e.from) + '" data-to="' + esc(e.to) + '" d="' + d + '" marker-end="url(#sf-arrow-' + e.style + ')"/>';
    }).join('');
    svg.innerHTML = defs + paths;
    applyHilite();
  }

  /* ── legend + highlight ──────────────────────────────────── */
  function renderLegend() {
    var el = document.getElementById('sf-legend');
    if (!el) return;
    el.innerHTML = KIND_ORDER.map(function (kind) {
      return '<button class="sf-legend-btn' + (HILITE === kind ? ' is-on' : '') + '" data-kind="' + kind + '" title="' + esc(KINDS[kind].label + ': ' + KINDS[kind].def) + ' (click to highlight)">' + kindBadge(kind) + '</button>';
    }).join('');
  }
  function applyHilite() {
    var stage = document.getElementById('sf-stage');
    stage.classList.toggle('is-hilite', !!HILITE);
    if (!G) return;
    G.nodes.forEach(function (n) {
      if (!n.el) return;
      n.el.classList.toggle('is-match', !!HILITE && effectiveKinds(n)[HILITE]);
    });
    var farEl = document.getElementById('sf-far');
    if (farEl) {
      farEl.classList.toggle('is-hilite', !!HILITE);
      farEl.querySelectorAll('.sf-fc').forEach(function (e2) { e2.classList.toggle('is-match', !!HILITE && e2.classList.contains('is-' + KINDS[HILITE].cls)); });
    }
  }

  /* ── far zoom: the chart turns into big readable scene cards ───
     Same canvas and positions. Zoomed out, the detail cards fade and each
     scene becomes one card with its place (continent, kingdom, town or
     landmark), quest banners, fights, level-ups and its routes, with the
     travel distance written on every line between scenes. */
  var QC_COUNT = 6;
  function cap(s) { return s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : ''; }

  function nationContinent(nid) {
    var out = null;
    ['city', 'poi'].forEach(function (t) {
      Object.keys(D.ent[t] || {}).forEach(function (id) { var e = D.ent[t][id]; if (!out && e.nation === nid && e.continent) out = e.continent; });
    });
    return out;
  }
  /* a landmark has no coordinates of its own: borrow the town it belongs to */
  function anchorCity(p) {
    var hay = ((p.name || '') + ' ' + (p.summary || '')).toLowerCase(), best = null;
    Object.keys(D.ent.city || {}).forEach(function (id) {
      var c = D.ent.city[id];
      if (!c.map_coords || c.map_coords.x_pct == null) return;
      if (p.nation && c.nation && p.nation !== c.nation) return;
      var tok = id.split('-')[0];
      if (p.id.indexOf(id) >= 0 || (tok.length >= 5 && p.id.indexOf(tok) >= 0) || (c.name && hay.indexOf(c.name.toLowerCase()) >= 0)) { if (!best) best = c; }
    });
    return best;
  }
  function placeRefOf(n) {
    var lead = [];
    if (n.h2 && n.h2.featured) lead = lead.concat(n.h2.featured);
    var ra = (n.blocks || []).find(function (b) { return b.category === 'read_aloud'; });
    if (ra) { var ri = scanInfo([ra]); lead = lead.concat(ri.featured, ri.links); }
    if (n.firstScene && n.opening) lead.push(n.opening);
    // Only a place the scene itself declares or opens with counts. A place that is just mentioned somewhere in the text
    // (paper from Prismhold, a town the party is heading to) never sets where the scene happens.
    if (n.h2 && n.h2.location && n.h2.location.id) lead.unshift({ type: n.h2.location.type || 'poi', id: n.h2.location.id, declared: true });
    var cands = [];
    for (var i = 0; i < lead.length; i++) {
      var f = lead[i];
      if (['poi', 'city', 'nation'].indexOf(f.type) < 0) continue;
      var e = D.ent[f.type] && D.ent[f.type][f.id];
      if (e) cands.push({ type: f.type, id: f.id, e: e, declared: !!f.declared });
    }
    // a place named in the scene's own title wins over one that is only mentioned (the Ferry scene is at the ferry, not at the town it is heading to)
    var title = ' ' + String(n.title || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ') + ' ';
    var named = cands.filter(function (cd) {
      return String(cd.e.name || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').some(function (wd) { return wd.length >= 4 && ['the', 'of', 'at', 'and'].indexOf(wd) < 0 && title.indexOf(' ' + wd + ' ') >= 0; });
    });
    var decl = cands.filter(function (cd) { return cd.declared; })[0];
    var pickd = decl || named[0] || cands[0] || null;
    if (pickd) { pickd.named = !!named[0] || !!decl; pickd.src = decl ? 'declared' : named[0] ? 'title' : 'narration'; }
    return pickd;
  }
  function locOf(ref) {
    if (!ref) return null;
    var e = ref.e, nid = ref.type === 'nation' ? ref.id : e.nation;
    var nat = nid && D.ent.nation[nid];
    var cont = ref.type === 'nation' ? nationContinent(nid) : e.continent;
    var xy = ref.type === 'city' ? e.map_coords : null, anchor = null;
    if (ref.type === 'poi') { anchor = anchorCity(e); if (anchor) xy = anchor.map_coords; }
    // the town a place belongs to: a city named in its tags, so the inn and the bridge share a column
    var town = null;
    if (ref.type === 'city') town = { id: ref.id, name: e.name, img: absImg(e.image) };
    else if (ref.type === 'poi' && e.tags) {
      (e.tags || []).some(function (t) { var cc = D.ent.city && D.ent.city[t]; if (cc) { town = { id: t, name: cc.name, img: absImg(cc.image) }; return true; } return false; });
    }
    // a place with no coordinates of its own is measured from the town it belongs to
    if ((!xy || xy.x_pct == null) && town && D.ent.city && D.ent.city[town.id]) xy = D.ent.city[town.id].map_coords;
    return {
      key: ref.type + ':' + ref.id, id: ref.id, type: ref.type, name: e.name, img: absImg(e.image),
      continent: cont ? cap(cont) : '', nation: nat ? nat.name : (nid ? cap(nid) : ''),
      xy: xy, anchor: anchor ? anchor.name : null, anchorId: anchor ? anchor.id : null, town: town
    };
  }
  function trip(a, b) {
    if (!a || !b) return { unknown: true, text: 'Distance unknown' };
    if (a.key === b.key) return { same: true, text: 'Same place' };
    if (a.anchorId && a.anchorId === b.anchorId) return { same: true, text: 'Same town, a short walk' };
    if (!a.xy || !b.xy || a.xy.x_pct == null || b.xy.x_pct == null) return { unknown: true, text: 'Needs a map position: ' + ((!a.xy || a.xy.x_pct == null) ? a.name : b.name) };
    var dx = (a.xy.x_pct - b.xy.x_pct) / 100 * 4096, dy = (a.xy.y_pct - b.xy.y_pct) / 100 * 4096;
    var mi = Math.round(Math.sqrt(dx * dx + dy * dy) * 0.4826 / 5) * 5;
    if (mi < 5) return { same: true, text: 'Under 5 mi, same area' };
    var days = mi / 24;
    var fmt = function (dd) { if (dd < 1) return 'under a day'; var hh = Math.round(dd * 2) / 2; return hh + (hh === 1 ? ' day' : ' days'); };
    // mounted speed is not in canon: twice the 24 mi/day on foot is an assumption
    return { mi: mi, text: '~' + mi + ' mi', foot: fmt(days), mount: fmt(mi / 48), sub: days < 1 ? 'under a day on foot' : 'about ' + (Math.round(days * 2) / 2) + ' days on foot' };
  }
  function qcClass(qid, order) { return 'sf-qc' + (order.indexOf(qid) % QC_COUNT); }

  function stopData() {
    var secs = G.nodes.filter(function (n) { return n.type === 'section'; })
      .sort(function (a, b) { return (a.lane === b.lane ? 0 : a.lane === 'main' ? -1 : 1) || a.row - b.row; });
    var stops = secs.map(function (s, i) {
      return { n: s, i: i, num: i + 1, kids: [], quests: [], kinds: {}, ref: placeRefOf(s) };
    });
    var byKey = {}; stops.forEach(function (st) { byKey[st.n.key] = st; });
    // attach the choice, options and events that belong to each scene
    stops.forEach(function (st) {
      var next = stops.filter(function (x) { return x.n.lane === st.n.lane && x.n.row > st.n.row; })[0];
      var hi = next ? next.n.row : 1e9;
      var cur = null;
      G.nodes.filter(function (n) { return n.lane === st.n.lane && n.row > st.n.row && n.row < hi && n.type !== 'section' && n.type !== 'ending'; })
        .sort(function (a, b) { return a.row - b.row; }).forEach(function (n) {
          if (n.type === 'choice') { cur = { choice: n, opts: [] }; st.kids.push(cur); }
          else if (n.type === 'option') { if (!cur) { cur = { choice: null, opts: [] }; st.kids.push(cur); } cur.opts.push(n); }
          else if (n.type === 'event') st.kids.push({ event: n });
        });
    });
    stops.forEach(function (st) {
      var k = effectiveKinds(st.n);
      var add = function (n) { var kk = effectiveKinds(n); ['quest', 'combat', 'irrev', 'ending'].forEach(function (x) { if (kk[x]) st.kinds[x] = true; }); (n.info && n.info.quests || []).forEach(function (q) { if (st.quests.indexOf(q) < 0) st.quests.push(q); }); };
      ['quest', 'combat', 'irrev', 'ending'].forEach(function (x) { if (k[x]) st.kinds[x] = true; });
      (st.n.info.quests || []).forEach(function (q) { if (st.quests.indexOf(q) < 0) st.quests.push(q); });
      st.kids.forEach(function (g) { if (g.event) add(g.event); else g.opts.forEach(add); });
      if (!st.kinds.quest && !st.kinds.combat && !st.kinds.irrev) st.kinds.flavor = true;
      st.loc = locOf(st.ref);
    });
    // a scene that names no place of its own stays where the scene before it was
    var carry = {};
    stops.forEach(function (st) {
      var lane = st.n.lane;
      // a detour scene that only mentions another place stays where its detour already is
      if (st.loc && lane !== 'main' && carry[lane] && st.ref && !st.ref.named) { st.loc = Object.assign({}, carry[lane], { inherited: true }); st.locSrc = 'inherited'; }
      else if (st.loc) { carry[lane] = st.loc; st.locSrc = st.ref ? st.ref.src : 'inferred'; }
      else if (carry[lane] && !(lane === 'main' && !G.edges.some(function (e) { return e.to === st.n.key && e.style !== 'jump' && e.style !== 'side'; }))) {
        st.loc = Object.assign({}, carry[lane], { inherited: true }); st.locSrc = 'inherited';
      }
      if (!st.loc) st.locSrc = 'none';
    });
    try { window.SF_AUDIT = stops.map(function (st) { return { num: st.num, title: st.n.title, lane: st.n.lane, place: st.loc ? st.loc.name : null, src: st.locSrc || (st.loc && st.loc.inherited ? 'inherited' : 'none') }; }); } catch (e) {}
    return { stops: stops, byKey: byKey };
  }


  var LVL_SVG = '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>';
  var FAR_AT = 0.7, FAR_COMPACT = 0.2, FAR = null, INFAR = false;

  function farCard(st, order, active, endsByStop) {
    var n = st.n, k = st.kinds;
    var cls = ['sf-fc'];
    ['quest', 'combat', 'irrev', 'ending', 'flavor'].forEach(function (x) { if (k[x]) cls.push('is-' + KINDS[x].cls); });
    if (n.lane !== 'main') cls.push('is-detour');
    var l = st.loc, pk = l ? (l.anchorId || l.key) : 'none';
    if (FAR.pc[pk] == null) FAR.pc[pk] = Object.keys(FAR.pc).length % 6;
    cls.push('sf-pc' + FAR.pc[pk]);
    var h = '<div class="' + cls.join(' ') + '" data-key="' + esc(n.key) + '">';
    var qs = k.quest ? st.quests : [], big = qs.length > 0;
    if (big) {
      var q0 = D.quests[qs[0]];
      cls.push('has-qhead');
      h = h.replace('class="sf-fc ', 'class="sf-fc has-qhead ');
      h += '<button type="button" class="sf-fc-badge" data-quest="' + esc(qs[0]) + '" title="Open quest details">' + (absImg(q0.thumbnail) ? '<img src="' + esc(absImg(q0.thumbnail)) + '" alt="">' : '<span class="ph"></span>') + '</button>' +
        '<div class="sf-fc-qhead"><div class="sf-fc-qkind">Quest</div><div class="sf-fc-qname">' + esc(qs.map(function (q) { return D.quests[q].name; }).join(' and ')) + '</div></div>';
    } else if (k.quest) h += '<div class="sf-fc-ribbon">Quest scene</div>';
    if (l) {
      var kd = { city: 'City', poi: 'Landmark', nation: 'Kingdom' }[l.type] || '';
      h += '<div class="sf-fc-place' + (big ? ' sf-fc-place--big' : '') + '">' + (l.img ? '<img src="' + esc(l.img) + '" alt="">' : '<span class="sf-fc-noimg">' + esc(l.name.charAt(0)) + '</span>') + '<div><b>' + esc(l.name) + '</b><span>' + [l.continent, l.nation.replace(/^The /, '')].filter(Boolean).map(esc).join(' &rsaquo; ') + '</span><em>' + esc(kd) + (l.anchor ? ' near ' + esc(l.anchor) : '') + '</em></div></div>';
    }
    st.quests.forEach(function (q) {
      var qq = D.quests[q], sp = FAR.span[q], mi = FAR.main.indexOf(st);
      var beats = (qq.beats || []).slice().sort(function (x, y) { return x.order - y.order; });
      var prog = D.progress[q] || [], isDone = function (o) { return prog.some(function (p) { return p.beat_order === o && p.status === 'completed'; }); };
      var cur = beats.filter(function (b) { return !isDone(b.order); })[0] || beats[beats.length - 1];
      if (beats.length) {
        h += '<div class="sf-fc-beats">' + beats.map(function (b) {
          var cls2 = isDone(b.order) ? 'is-done' : (cur && b.order === cur.order ? 'is-cur' : 'is-lock');
          return '<span class="' + cls2 + '">' + (cls2 === 'is-done' ? '&#10003; ' : '') + 'Beat ' + esc(b.order) + '</span>';
        }).join('') + '</div>';
        if (cur) h += '<div class="sf-fc-beat">' + (st.quests.length > 1 ? '<em>' + esc(qq.name) + '</em>' : '') + esc(cur.title) + '</div>';
      }
      if (qq.level_up_trigger && sp && mi >= 0 && sp.last === mi) h += '<div class="sf-fc-lvl">' + svgIcon(LVL_SVG, 'sf-ico') + '<span><b>Level up</b> ' + esc(clip(qq.level_up_trigger, 90)) + '</span></div>';
    });
    var tags = [];
    if (k.quest && !big) tags.push('<span class="sf-tag sf-tag--quest">Quest</span>');
    if (k.combat) tags.push('<span class="sf-tag sf-tag--combat">Combat</span>');
    if (k.irrev) tags.push('<span class="sf-tag sf-tag--irrev">No turning back</span>');
    if (k.ending) tags.push('<span class="sf-tag sf-tag--ending">Possible ending</span>');
    if (!k.quest && !k.combat && !k.irrev) tags.push('<span class="sf-tag sf-tag--flavor">Story only</span>');
    h += '<div class="sf-fc-head"><span class="sf-fc-num" title="A scene is one section of the Field Guide that the table can run, in the order it can be reached">Scene ' + st.num + '</span>' + tags.join('') + '</div>';
    h += '<div class="sf-fc-title">' + esc(n.title) + '</div>';
    var castHtml = (function () {
      var seen = {}, out = [];
      ((n.info && n.info.featured) || []).concat((n.info && n.info.links) || []).forEach(function (f) {
        var t = f.type === 'npc' ? 'character' : f.type;
        if (out.length >= 4 || ['character', 'creature'].indexOf(t) < 0) return;
        var key = t + ':' + f.id; if (seen[key]) return; seen[key] = 1;
        var e = entity(t, f.id); if (!e) return;
        out.push('<span class="sf-fc-npc">' + avatar({ type: t, id: f.id }, 110) + '<em>' + esc(e.name.split(' ')[0]) + '</em></span>');
      });
      return out.length ? '<div class="sf-fc-cast">' + out.join('') + '</div>' : '';
    })();
    h += castHtml;
    var fights = [];
    st.kids.forEach(function (g) { if (g.event && effectiveKinds(g.event).combat) fights.push(g.event.title); });
    if (st.kinds.combat && !fights.length) fights.push('Combat');
    fights.forEach(function (t) { h += '<div class="sf-fc-fight">' + kindBadge('combat', true) + '<span>' + esc(t) + '</span></div>'; });
    var routes = 0, ends = 0;
    st.kids.forEach(function (g) { if (g.opts) g.opts.forEach(function (o) { routes++; if (o.isEnding) ends++; }); });
    if (routes) h += '<div class="sf-fc-routes">' + routes + ' route' + (routes > 1 ? 's' : '') + (ends ? ', ' + ends + ' end the night' : '') + '</div>';
    if (st.kinds.ending) h += '<div class="sf-fc-endbar">END &middot; the night can stop here</div>';
    return h + '</div>';
  }
  function farStart() {
    return '<div class="sf-fc sf-fc--start" data-key="__start"><i class="sf-st-play"></i><b>START</b><span>Where they left off</span></div>';
  }
  function stopOf(n, stops) {
    if (n.type === 'start') return stops.start;
    var best = null;
    stops.list.forEach(function (st) { if (st.n.lane === n.lane && st.n.row <= n.row && (!best || st.n.row > best.n.row)) best = st; });
    return best;
  }

  var CARD_W = 700, CARD2_W = 460, LANE = 36;

  // a scene that names no place borrows the nearest scene before it (or after it) that does
  function nearLoc(st) {
    if (st.isStart || st.loc) return st.loc;
    var list = FAR.stops.filter(function (x) { return x.n.lane === st.n.lane; }), i = list.indexOf(st), k;
    for (k = i - 1; k >= 0; k--) if (list[k].loc) return list[k].loc;
    for (k = i + 1; k < list.length; k++) if (list[k].loc) return list[k].loc;
    return null;
  }
  var FOOT_ICO = '<svg class="sf-fl-ico" viewBox="0 0 24 24" aria-label="On foot"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>';
  var HORSE_ICO = '<svg class="sf-fl-ico" viewBox="0 0 24 24" aria-label="Mounted"><path d="M5 21c0-4.5 1.2-7 3.6-9.2L7 9.4C6.6 7 8 4.6 10.4 3.6L11 1.8l1.6 1.5c3.8.2 6.6 2.8 7.4 6.6l.9 3.6-3.6 1.2-2.2-1.6C14.6 14.600 14.800 17.600 16 21"/><circle cx="13.2" cy="7.4" r="0.9"/></svg>';
  function renderFar() {
    var layer = document.getElementById('sf-far');
    var d = stopData(), stops = d.stops;
    var main = stops.filter(function (s) { return s.n.lane === 'main'; });
    var dets = stops.filter(function (s) { return s.n.lane !== 'main'; });
    var order = [], span = {};
    main.forEach(function (st, mi) {
      st.quests.forEach(function (q) {
        if (order.indexOf(q) < 0) order.push(q);
        if (!span[q]) span[q] = { first: mi, last: mi }; else span[q].last = mi;
      });
    });
    stops.forEach(function (st) { st.quests.forEach(function (q) { if (order.indexOf(q) < 0) order.push(q); }); });
    var start = { n: G.byKey.__start, loc: null, isStart: true, kinds: {}, quests: [] };
    FAR = { stops: stops, main: main, span: span, order: order, start: start, byKey: d.byKey, edges: [], pc: {} };
    var active = (D.notes[CUR] || {}).quest_ids_active || [];
    var h = '<svg class="sf-far-edges" id="sf-far-edges"></svg>' + farStart();
    stops.forEach(function (st) { h += farCard(st, order, active); });
    h += '<div id="sf-far-labels"></div>';
    layer.innerHTML = h;
    var cardEls = layer.querySelectorAll('.sf-fc');
    var all = [start].concat(main, dets);
    FAR.cards = all;
    all.forEach(function (st, i) { st.el = cardEls[i]; st.idx = i; });
    // scene-to-scene links, from the same graph the chart draws
    var ls = { list: stops, start: start }, seen = {};
    G.edges.forEach(function (e) {
      var a = stopOf(G.byKey[e.from], ls), b = stopOf(G.byKey[e.to], ls);
      if (!a || !b || a === b || e.style === 'side') return;
      var key = a.n.key + '>' + b.n.key;
      if (seen[key]) { if (e.style === 'jump') seen[key].style = 'jump'; return; }
      seen[key] = { a: a, b: b, style: e.style === 'jump' ? 'jump' : e.style === 'optional' ? 'optional' : 'main' };
      FAR.edges.push(seen[key]);
    });
    var jn = 0; FAR.edges.forEach(function (ed) { if (ed.style === 'jump') ed.jc = jn++ % 5; ed.trip = ed.a.isStart ? null : trip(nearLoc(ed.a), nearLoc(ed.b)); });
    buildFarGroups();
    var lab = '';
    FAR.gedges.forEach(function (ge, i) {
      var t = ge.trip; if (!t || t.same) return;
      lab += '<div class="sf-fl ' + (t.mi ? 'is-far' : 'is-unknown') + '" data-e="' + i + '">' + (t.mi ? '<b>' + esc(t.text) + '</b><span>' + FOOT_ICO + esc(t.foot) + '</span><span>' + HORSE_ICO + esc(t.mount) + '</span>' : '<span>' + esc(t.text) + '</span>') + '</div>';
    });
    document.getElementById('sf-far-labels').innerHTML = lab;
    measureFar();
    FAR.dim = {};
    layoutFar(1); layoutFar(2);
    var m = VIEW.s >= FAR_COMPACT ? 1 : 2;
    setFarMode(m); INFAR = VIEW.s < FAR_AT;
    applyFar(); applyHilite();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasureFar);
    setTimeout(remeasureFar, 1200);
  }
  /* Related scenes are grouped: a run of scenes in one town that belong to
     the same quest (or are plain story) is one group; each optional detour is
     its own group. Rows are towns, time runs left to right. */
  function buildFarGroups() {
    var groups = [], cur = null, lastKey = null;
    function townKey(st) { var l = st.loc; return l ? (l.town ? 'town:' + l.town.id : l.key) : '__none'; }
    var S = { isStart: true, kind: 'start', main: true, stops: [FAR.start], combat: false };
    groups.push(S); FAR.start.group = S;
    FAR.main.forEach(function (st) {
      var q = st.kinds.quest && st.quests.length ? st.quests[0] : null;
      var key = townKey(st) + '|' + (q || 'story');
      if (!cur || key !== lastKey) { cur = { kind: q ? 'quest' : 'story', q: q, main: true, stops: [] }; groups.push(cur); lastKey = key; }
      cur.stops.push(st);
    });
    var dl = {};
    FAR.stops.forEach(function (st) {
      if (st.n.lane === 'main') return;
      var g = dl[st.n.lane];
      if (!g) { g = dl[st.n.lane] = { kind: 'detour', main: false, stops: [] }; groups.push(g); }
      g.stops.push(st);
    });
    groups.forEach(function (g, i) {
      g.id = i;
      g.stops.forEach(function (s) { s.group = g; });
      if (g.isStart) return;
      g.combat = g.stops.some(function (s) { return s.kinds.combat; });
      var f = g.stops[0], l = f.loc;
      g.rowKey = townKey(f);
      g.rowName = l ? (l.town ? l.town.name : l.name) : 'Location not set';
      g.rowImg = l ? (l.town ? l.town.img : l.img) : '';
      // a place name only labels a group when every scene in it really is there; otherwise the group is labelled by its town
      var strong = function (x) { return x.locSrc === 'declared' || x.locSrc === 'title' || x.locSrc === 'narration'; };
      var sure = l && strong(f) && g.stops.every(function (x) { return x.loc && x.loc.id === l.id && (strong(x) || g.kind === 'detour'); });
      var lbl = !l ? null : (sure || !l.town) ? l : l.town;
      g.name = g.kind === 'quest' ? D.quests[g.q].name : (lbl ? lbl.name : f.n.title);
      g.qimg = g.kind === 'quest' ? (D.quests[g.q].thumbnail ? absImg(D.quests[g.q].thumbnail) : '') : (lbl && lbl.img ? lbl.img : '');
      g.kicker = g.kind === 'quest' ? 'Quest' : g.kind === 'detour' ? 'Optional detour' : 'Story';
    });
    var first = groups[1]; S.rowKey = first ? first.rowKey : '__none'; S.rowName = first ? first.rowName : ''; S.rowImg = first ? first.rowImg : '';
    // links between groups (links inside a group are not drawn)
    FAR.groups = groups; FAR.gedges = [];
    var gs = {};
    FAR.edges.forEach(function (ed) {
      var A = ed.a.group, B = ed.b.group; if (!A || !B || A === B) return;
      var k = A.id + '>' + B.id, ge = gs[k];
      if (!ge) { ge = gs[k] = { a: A, b: B, style: ed.style, trip: ed.trip, jc: ed.jc, geo: {} }; FAR.gedges.push(ge); }
      else { if (ed.style === 'jump') ge.style = 'jump'; if (!ge.trip && ed.trip) ge.trip = ed.trip; }
    });
    // columns: the main run goes left to right, a detour sits under the scene it leaves from
    var prev = null;
    groups.forEach(function (g) { if (g.main) { g.col = prev ? prev.col + 1 : 0; prev = g; } });
    groups.forEach(function (g) {
      if (g.main) return;
      var c = 0, any = false;
      FAR.gedges.forEach(function (ge) { if (ge.b === g && ge.a.col != null) { c = Math.max(c, ge.a.col + 1); any = true; } });
      g.col = any ? c : (prev ? prev.col : 1);
    });
    // rows: one per town, in order of first appearance; a detour gets a thin row of its own under its town
    var rows = [], byKey = {};
    groups.forEach(function (g) {
      if (!g.main) return;
      var r = byKey[g.rowKey];
      if (!r) { r = byKey[g.rowKey] = { key: g.rowKey, name: g.rowName, img: g.rowImg, groups: [], detour: false, ci: Object.keys(byKey).length }; rows.push(r); }
      r.groups.push(g); g.row = r;
    });
    groups.forEach(function (g) {
      if (g.main) return;
      var par = null;
      FAR.gedges.forEach(function (ge) { if (!par && ge.b === g && ge.a.row) par = ge.a.row; });
      par = par || byKey[g.rowKey] || rows[rows.length - 1];
      var at = rows.indexOf(par) + 1;
      while (rows[at] && rows[at].detour && rows[at].parent === par) at++;
      var r = { key: 'd' + g.id, parent: par, detour: true, ci: par.ci, groups: [g] };
      rows.splice(at, 0, r); g.row = r;
    });
    FAR.rows = rows;
  }
  function measureFar() {
    var layer = document.getElementById('sf-far');
    layer.classList.remove('is-compact');
    FAR.cards.forEach(function (st) { st.el.style.transform = 'none'; st.el.style.height = ''; st.el.style.width = CARD_W + 'px'; });
    FAR.cards.forEach(function (st) { st.hFull = st.isStart ? 0 : st.el.offsetHeight; });
    layer.classList.add('is-compact');
    FAR.cards.forEach(function (st) { st.el.style.width = CARD2_W + 'px'; });
    FAR.cards.forEach(function (st) { st.hComp = st.isStart ? 0 : st.el.offsetHeight; });
    layer.classList.toggle('is-compact', FAR.mode === 2);
  }
  function remeasureFar() {
    if (!FAR || !FAR.cards) return;
    measureFar(); layoutFar(1); layoutFar(2); setFarMode(FAR.mode); applyFar();
  }

  /* U scales the big far-zoom type and spacing: 1 for the overview, smaller when the cards are readable */
  var FARM = {
    1: { U: 0.34, cw: CARD_W, cgap: 70, stack: false, pad: 50, HW: 1500, lab: 900, start: 400, hk: 'hFull' },
    2: { U: 1, cw: CARD2_W, off: 110, stack: true, pad: 70, HW: 3700, lab: 1800, start: 780, hk: 'hComp', cs: 3.2 }
  };
  function layoutFar(mode) {
    var d = layoutOnce(mode);
    FAR.dim[mode] = d; d.apply();
  }
  function layoutOnce(mode) {
    var P = FARM[mode], U = P.U, hk = P.hk, cs = P.cs || 1, tf = 280 * U, groups = FAR.groups, rows = FAR.rows;
    var nCols = 0; groups.forEach(function (g) { nCols = Math.max(nCols, g.col + 1); });
    groups.forEach(function (g) {
      if (g.isStart) { g.gw = g.gh = P.start; return; }
      g.padL = (g.combat ? 500 : 0) + (g.kind === 'quest' ? 500 : 0);
      var n = g.stops.length;
      var inner = P.stack ? (P.cw + P.off * (n - 1)) * cs : n * P.cw + (n - 1) * P.cgap;
      var est = g.name.length * 1.0 * tf, longest = Math.max.apply(null, g.name.split(' ').map(function (w) { return w.length; })) * 0.98 * tf, lw = Math.max(inner, Math.min(P.lab, est), longest) + g.padL * U;
      if (P.stack && n > 1) lw = Math.max(lw, Math.max.apply(null, g.stops.map(function (s) { return s.n.title.length; })) * 140 * U + 330 * U + g.padL * U);
      g.lw = lw; g.lines = Math.min(3, Math.max(1, Math.ceil(est / lw)));
      g.listed = !!(P.stack && n > 1);
      g.head = (340 * U + g.lines * tf * 1.1) * (P.stack ? 0.9 : 1) + (g.listed ? n * 290 * U + 140 * U : 0);
      g.cardsH = g.listed ? 0 : Math.max.apply(null, g.stops.map(function (s) { return s[hk] * cs; }));
      g.gw = lw + 2 * P.pad;
    });
    // rows: top to bottom
    var y = 0, rowPad = 120 * U;
    rows.forEach(function (r) {
      var real = r.groups.filter(function (g) { return !g.isStart; }), hasStart = r.groups.some(function (g) { return g.isStart; });
      r.headMax = Math.max.apply(null, real.map(function (g) { return g.head; }).concat([0]));
      r.minCards = real.length ? Math.min.apply(null, real.map(function (g) { return g.cardsH; })) : P.start;
      var maxGh = Math.max.apply(null, real.map(function (g) { return r.headMax + g.cardsH + P.pad; }).concat([0]));
      var run = 0, prevG = null;
      real.slice().sort(function (p, q) { return p.col - q.col; }).forEach(function (g) { run = prevG && prevG.col === g.col - 1 ? run + 1 : 0; g.sidx = run; prevG = g; });
      r.stag = real.some(function (g) { return g.sidx > 0; }) ? 0.3 * maxGh : 0;
      real.forEach(function (g) { g.gh = g.head + g.cardsH + P.pad; g.rowGh = maxGh; });
      var aoff = maxGh / 2, shift = hasStart ? Math.max(0, P.start / 2 - aoff) : 0;
      r.h = rowPad * 2 + shift + r.stag + Math.max(maxGh, hasStart ? aoff + P.start / 2 : 0);
      r.y = y; r.top = y + rowPad + shift; r.anchor = r.top + aoff; y += r.h;
    });
    // columns, with wider gaps where a distance label has to fit
    var labW = 2700 * U, colW = [], gap = [], rkN = {}, maxRk = [];
    for (var c = 0; c < nCols; c++) { colW[c] = 0; gap[c] = 560 * U; maxRk[c] = 0; }
    groups.forEach(function (g) { colW[g.col] = Math.max(colW[g.col], g.gw); });
    FAR.gedges.forEach(function (ge) {
      ge.skip = ge.b.col <= ge.a.col;
      if (ge.skip) return;
      ge.rk = rkN[ge.b.col] = (rkN[ge.b.col] == null ? 0 : rkN[ge.b.col] + 1);
      maxRk[ge.b.col] = Math.max(maxRk[ge.b.col], ge.rk);
      var lab = ge.trip && !ge.trip.same;
      gap[ge.b.col] = Math.max(gap[ge.b.col], (lab ? labW + 560 * U : 560 * U) + ge.rk * 110 * U);
    });
    var colX = [], x = P.HW + 700 * U;
    for (c = 0; c < nCols; c++) { colX[c] = x + (c ? gap[c] : 0); x = colX[c] + colW[c]; }
    var W = x + 260 * U;
    var itemW = 5200 * U, per = Math.max(1, Math.floor((W - 200 * U) / itemW)), legH = Math.ceil(9 / per) * 600 * U + 500 * U;
    // stretch the rows so the whole chart has the same shape as the screen and leaves no empty bands
    var vpr = document.getElementById('sf-viewport').getBoundingClientRect();
    var want = W * Math.max(0.3, (vpr.height - 40) / Math.max(400, vpr.width - 40)) - legH - 160 * U;
    var extra = Math.max(0, Math.min((want - y) / rows.length, 1600 * U));
    rows.forEach(function (r, i) { r.y += i * extra; r.top += i * extra + extra / 2; r.anchor += i * extra + extra / 2; r.h += extra; });
    y += extra * rows.length;
    groups.forEach(function (g) {
      g.x = colX[g.col];
      g.y = g.isStart ? g.row.anchor - P.start / 2 : g.row.top + (g.rowGh - g.gh) / 2 + (g.sidx % 2) * g.row.stag;
      g.ay = g.y + (g.isStart ? P.start / 2 : g.gh / 2);
      g.cpos = g.stops.map(function (s, i) {
        var n = g.stops.length, ox = P.stack ? (P.off || 0) * cs * i : (P.cw + P.cgap) * i;
        return { st: s, cx: g.x + P.pad + ox + P.cw * cs / 2, cy: g.y + g.head + s[hk] * cs / 2, z: n - i };
      });
    });
    // routes: straight along each row, with one jog in the gap when the rows differ
    var gates = [], outN = {}, inN = {};
    FAR.gedges.forEach(function (ge) { if (ge.skip) return; outN[ge.a.id] = (outN[ge.a.id] || 0) + 1; inN[ge.b.id] = (inN[ge.b.id] || 0) + 1; });
    var inSeen = {};
    FAR.gedges.forEach(function (ge) {
      if (ge.skip) { ge.geo[mode] = null; return; }
      var a = ge.a, b = ge.b, x1 = a.x + a.gw, y1 = a.ay, x2 = b.x, y2 = b.ay;
      var xm = y1 === y2 ? x1 : colX[a.col] + colW[a.col] + 230 * U + ge.rk * 110 * U;
      var pts = y1 === y2 ? [[x1, y1], [x2, y2]] : [[x1, y1], [xm, y1], [xm, y2], [x2, y2]];
      var k = inSeen[b.id] = (inSeen[b.id] || 0) + 1;
      ge.geo[mode] = { pts: pts, lx: (xm + x2) / 2, ly: y2 + (k > 1 ? 330 * U : 0), below: k > 1 };
    });
    groups.forEach(function (g) {
      if (outN[g.id] > 1) gates.push({ txt: 'OR', cls: 'is-or', x: g.x + g.gw + 115 * U, y: g.ay });
      if (inN[g.id] > 1) {
        var alt = FAR.gedges.some(function (ge) { return !ge.skip && ge.b === g && ge.style !== 'main'; });
        gates.push({ txt: alt ? 'OR' : 'AND', cls: alt ? 'is-or' : 'is-and', x: g.x - 170 * U, y: g.ay });
      }
    });
    var H = y + 160 * U + legH;
    var snap = function (o) { return Object.assign({}, o); };
    return { W: W, H: H, F: 1, U: U, P: P, rows: rows.map(snap), groups: groups.map(snap), gates: gates, legY: y + 160 * U, legH: legH, mode: mode,
      apply: function () {
        groups.forEach(function (g) {
          g.cpos.forEach(function (p) { var s = p.st; s['cx' + mode] = p.cx; s['cy' + mode] = p.cy; s['w' + mode] = g.isStart ? P.start : P.cw * cs; s['h' + mode] = g.isStart ? P.start : s[hk] * cs; s['z' + mode] = p.z; });
        });
        FAR.start['cx' + mode] = FAR.start.group.x + P.start / 2; FAR.start['cy' + mode] = FAR.start.group.y + P.start / 2;
      } };
  }
  var SHIELD_SVG = '<svg viewBox="0 0 100 120" class="sf-grp-shield" aria-label="Combat can happen here"><path d="M50 4 L92 18 V58 C92 88 70 108 50 116 C30 108 8 88 8 58 V18 Z"/><g><path d="M28 30 L66 82 M72 30 L34 82"/><path d="M67.3 65.1 L49.5 78.1 M32.7 65.1 L50.5 78.1"/></g></svg>';
  function farLegend() {
    var it = function (sw, t) { return '<span class="sf-lg-i">' + sw + '<em>' + t + '</em></span>'; };
    var sp = function (c) { return '<i class="sf-lg-sw ' + c + '"></i>'; };
    return '<div class="sf-legend">' +
      it(sp('sf-lg-sw--quest'), 'Quest') + it(sp('sf-lg-sw--story'), 'Story') + it(sp('sf-lg-sw--detour'), 'Optional detour') +
      it(SHIELD_SVG.replace('sf-grp-shield', 'sf-lg-shield'), 'Combat') +
      it('<svg class="sf-lg-ico sf-lg-ico--irrev" viewBox="0 0 24 24">' + ONE_WAY + '</svg>', 'No turning back') +
      it(sp('sf-lg-sw--ending'), 'Possible ending') + it('<i class="sf-lg-start"></i>', 'Start') +
      it('<i class="sf-lg-line"></i>', 'Main route') + it('<i class="sf-lg-line sf-lg-line--opt"></i>', 'Optional route') +
      '</div>';
  }
  function splitName(nm) {
    var w = nm.split(' ');
    if (nm.length <= 11 || w.length < 2) return [nm];
    var best = null;
    for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m: m, l: [a, b] }; }
    return best.l;
  }
  function setFarMode(mode) {
    var d = FAR.dim[mode], layer = document.getElementById('sf-far'), P = d.P, U = d.U;
    FAR.mode = mode; FAR.W = d.W; FAR.H = d.H; FAR.lastSw = null;
    layer.classList.toggle('is-compact', mode === 2);
    layer.style.setProperty('--sf-u', U); layer.style.setProperty('--sf-u0', U);
    FAR.cards.forEach(function (st) {
      st.cx = st['cx' + mode]; st.cy = st['cy' + mode]; st.fw = st['w' + mode]; st.fh = st['h' + mode];
      var csc = st.isStart ? 1 : (P.cs || 1);
      st.el.style.width = (st.fw / csc) + 'px'; st.el.style.left = st.cx + 'px'; st.el.style.top = st.cy + 'px';
      st.el.style.height = st.isStart ? st.fh + 'px' : '';
      st.el.style.zIndex = st['z' + mode] || 1;
      st.el.classList.toggle('is-listed', !!(P.stack && !st.isStart && st.group && st.group.stops.length > 1));
      st.el.style.transform = 'translate(-50%,-50%)' + (csc !== 1 ? ' scale(' + csc + ')' : '');
    });
    layer.querySelectorAll('.sf-rowband, .sf-rowhead, .sf-grp, .sf-gt, .sf-legend').forEach(function (e) { e.parentNode.removeChild(e); });
    var ph = '';
    d.rows.forEach(function (r, ri) {
      ph += '<div class="sf-rowband sf-colband--' + (r.ci % 5) + (r.detour ? ' is-detour' : '') + '" style="left:0;top:' + r.y + 'px;width:' + d.W + 'px;height:' + r.h + 'px"></div>';
    });
    d.rows.forEach(function (r, ri) {
      if (r.detour) return;
      // the town header runs the full height of the town, detour sub-rows included
      var hh = r.h;
      for (var k = ri + 1; k < d.rows.length && d.rows[k].detour; k++) hh += d.rows[k].h;
      var lines = splitName(r.name), mx = Math.max.apply(null, lines.map(function (s) { return s.length; }));
      var fs = Math.max(60 * U, Math.min(700 * U, 0.92 * P.HW / (mx * 0.95), 0.8 * hh / (lines.length * 1.15))), nw = mx * 0.95 * fs + 60 * U;
      ph += '<div class="sf-rowhead" style="left:0;top:' + r.y + 'px;width:' + P.HW + 'px;height:' + hh + 'px">' + (r.img ? '<img src="' + esc(r.img) + '" alt="">' : '') +
        '<i class="sf-rowshade" style="width:' + Math.min(P.HW, nw + 170 * U + 60 * U) + 'px"></i><span class="sf-rowname" style="left:' + (60 * U) + 'px;font-size:' + fs + 'px">' + lines.map(esc).join('<br>') + '</span></div>';
    });
    d.groups.forEach(function (g) {
      if (g.isStart) return;
      var n = g.stops.length;
      ph += '<div class="sf-grp sf-grp--' + g.kind + (g.combat ? ' has-shield' : '') + (g.qimg ? ' has-badge' : '') + '" style="left:' + g.x + 'px;top:' + g.y + 'px;width:' + g.gw + 'px;height:' + g.gh + 'px">' +
        '<div class="sf-grp-k" style="left:' + P.pad + 'px">' + esc(g.kicker) + '</div><div class="sf-grp-t" style="left:' + P.pad + 'px;width:' + (g.lw - g.padL * U - 20 * U) + 'px">' + esc(g.name) + '</div>' +
        (n > 1 && P.stack ? '<div class="sf-grp-ls" style="left:' + P.pad + 'px;top:calc(var(--sf-s) * ' + Math.round(300 + g.lines * 280 * 1.08) + ');width:' + (g.lw - g.padL * U - 20 * U) + 'px">' + g.stops.map(function (s) { return '<div data-key="' + esc(s.n.key) + '"><b>' + s.num + '</b>' + esc(s.n.title) + '</div>'; }).join('') + '</div>' : '') +
        (n > 1 && P.stack ? '<i class="sf-grp-n">' + n + '</i>' : '') + (g.combat ? SHIELD_SVG : '') + (g.qimg ? '<img class="sf-grp-q' + (g.kind === 'quest' ? '' : ' is-place') + '" src="' + esc(g.qimg) + '" alt="">' : '') + '</div>';
    });
    d.gates.forEach(function (gt) {
      ph += '<div class="sf-gt ' + gt.cls + '" style="left:' + gt.x + 'px;top:' + gt.y + 'px;transform:translate(-50%,-50%)">' + gt.txt + '</div>';
    });
    ph += '<div class="sf-legend-wrap" style="left:' + (100 * U) + 'px;top:' + d.legY + 'px;width:' + (d.W - 200 * U) + 'px">' + farLegend() + '</div>';
    layer.insertAdjacentHTML('afterbegin', ph);
    FAR.gedges.forEach(function (ge, i) {
      var el = document.querySelector('#sf-far-labels .sf-fl[data-e="' + i + '"]'); if (!el) return;
      var g = ge.geo[mode];
      if (!g) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.left = g.lx + 'px'; el.style.top = g.ly + 'px';
      el.style.transform = 'translate(-50%,-50%)';
    });
    var stg = document.getElementById('sf-stage');
    stg.style.width = Math.max(G.width, FAR.W) + 'px'; stg.style.height = Math.max(G.height, FAR.H) + 'px';
    layer.style.width = FAR.W + 'px'; layer.style.height = FAR.H + 'px';
  }
  function routeFar() {}

  function applyFar() {
    if (!FAR || !G || !FAR.W) return;
    var d = FAR.dim[FAR.mode], U = d.U, zinv = 1 / VIEW.s;
    // below the switch the overview type shrinks smoothly toward the size the readable view has at the switch, so nothing jumps
    var kU = FAR.mode === 2 ? Math.min(0.85, Math.max(0.34, 19 * zinv / 280)) : 1;
    document.getElementById('sf-far').style.setProperty('--sf-u', (U * kU).toFixed(3));
    var sw = Math.round(Math.max(36 * U, 3 * zinv)), tag = FAR.mode + ':' + sw;
    if (FAR.lastSw === tag) return;
    FAR.lastSw = tag;
    var svg = document.getElementById('sf-far-edges'), out = '';
    svg.setAttribute('width', FAR.W); svg.setAttribute('height', FAR.H);
    var al = sw * 3, aw = sw * 1.7;
    FAR.gedges.forEach(function (ge) {
      var g = ge.geo[FAR.mode]; if (!g) return;
      var pts = g.pts.map(function (q) { return q.slice(); }), tip = pts[pts.length - 1].slice();
      pts[pts.length - 1] = [tip[0] - al, tip[1]];
      var col = ge.jc != null ? ' sf-jc' + ge.jc : '', dash = ge.style === 'optional' ? ';stroke-dasharray:' + (sw * 1.5) + ' ' + (sw * 1.1) : '';
      out += '<path class="sf-fe sf-fe--' + ge.style + col + '" style="stroke-width:' + sw + 'px' + dash + '" d="M' + pts.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L') + '"/>' +
        '<path class="sf-fa sf-fa--' + ge.style + col + '" d="M' + tip[0].toFixed(1) + ' ' + tip[1].toFixed(1) + ' L' + (tip[0] - al).toFixed(1) + ' ' + (tip[1] - aw).toFixed(1) + ' L' + (tip[0] - al).toFixed(1) + ' ' + (tip[1] + aw).toFixed(1) + 'z"/>';
    });
    svg.innerHTML = out;
  }
  /* crossing a zoom threshold swaps layouts: keep the scene nearest the
     middle of the screen at the middle of the screen, at a similar size */
  function syncFarMode() {
    if (!FAR || !FAR.dim) return;
    var want = VIEW.s >= FAR_AT ? 0 : VIEW.s >= FAR_COMPACT ? 1 : 2;
    var have = INFAR ? FAR.mode : 0;
    if (want === have) return;
    var vp = document.getElementById('sf-viewport').getBoundingClientRect();
    var cx = (vp.width / 2 - VIEW.x) / VIEW.s, cy = (vp.height / 2 - VIEW.y) / VIEW.s;
    var best = null, bd = 1e12;
    FAR.cards.forEach(function (st) {
      var x = have ? st.cx : st.n.x + st.n.w / 2, y = have ? st.cy : st.n.y + st.n.h / 2, dd = Math.hypot(x - cx, y - cy);
      if (dd < bd) { bd = dd; best = st; }
    });
    if (want) setFarMode(want);
    INFAR = !!want;
    if (best) {
      var nx = want ? best.cx : best.n.x + best.n.w / 2, ny = want ? best.cy : best.n.y + best.n.h / 2;
      VIEW.x = vp.width / 2 - nx * VIEW.s; VIEW.y = vp.height / 2 - ny * VIEW.s;
    }
  }

  /* ── pan & zoom ──────────────────────────────────────────── */
  function applyView() {
    syncFarMode();
    document.getElementById('sf-stage').style.transform = 'translate(' + VIEW.x + 'px,' + VIEW.y + 'px) scale(' + VIEW.s + ')';
    document.getElementById('sf-zoom-pct').textContent = Math.round(VIEW.s * 100) + '%';
    var st = document.getElementById('sf-stage');
    st.classList.toggle('is-far', VIEW.s < FAR_AT);
    st.style.setProperty('--sf-zinv', (1 / VIEW.s).toFixed(3));
    applyFar();
    // keep the town images pinned to the left edge of the screen while panning
    var sx = Math.max(0, -VIEW.x / VIEW.s);
    var vw = document.getElementById('sf-viewport') ? document.getElementById('sf-viewport').clientWidth : window.innerWidth;
    st.querySelectorAll('.sf-rowhead').forEach(function (e) {
      var full = e.__hw || (e.__hw = parseFloat(e.style.width)), w = sx > 0 ? Math.min(full, 0.2 * vw / VIEW.s) : full, k = 1;
      e.style.transform = sx > 0 ? 'translateX(' + sx + 'px)' : '';
      e.style.width = w + 'px';
      var nm = e.querySelector('.sf-rowname'); if (nm) { nm.style.transform = ''; if (sx > 0) { k = Math.min(1, (w * 0.9 - parseFloat(nm.style.left)) / nm.offsetWidth); nm.style.transformOrigin = 'left center'; nm.style.transform = k < 1 ? 'scale(' + k + ')' : ''; } }
      var sh = e.querySelector('.sf-rowshade'); if (sh) sh.style.maxWidth = w + 'px';
    });
  }
  function zoomAt(f, cx, cy) {
    var ns = Math.min(2.5, Math.max(0.008, VIEW.s * f));
    VIEW.x = cx - (cx - VIEW.x) * (ns / VIEW.s);
    VIEW.y = cy - (cy - VIEW.y) * (ns / VIEW.s);
    VIEW.s = ns; applyView();
  }
  function fit() {
    var vp = document.getElementById('sf-viewport').getBoundingClientRect();
    if (FAR && FAR.dim) {
      // fit the whole timeline (towns as rows, time left to right) on one screen
      var wf = function (m) { return Math.min((vp.width - 40) / FAR.dim[m].W, (vp.height - 40) / FAR.dim[m].H); };
      var mode = wf(1) >= FAR_COMPACT ? 1 : 2;
      var sc = Math.min(wf(mode), mode === 1 ? FAR_AT - 0.02 : FAR_COMPACT - 0.01);
      setFarMode(mode); INFAR = true;
      VIEW.s = Math.max(0.008, sc);
      VIEW.x = (vp.width - FAR.W * VIEW.s) / 2; VIEW.y = Math.max(20, (vp.height - FAR.H * VIEW.s) / 2); applyView();
      return;
    }
    INFAR = false;
    var s = Math.min(vp.width / G.width, vp.height / G.height, 1) * 0.96;
    VIEW.s = Math.max(0.12, s);
    VIEW.x = (vp.width - G.width * VIEW.s) / 2; VIEW.y = 10; applyView();
  }
  function toTop() {
    INFAR = false;
    var vp = document.getElementById('sf-viewport').getBoundingClientRect();
    var st = G.byKey.__start;
    VIEW.s = Math.min(1, vp.width / 760);
    VIEW.x = vp.width / 2 - (st.x + st.w / 2) * VIEW.s; VIEW.y = 20 - st.y * VIEW.s + 10; applyView();
  }
  function bindPanZoom() {
    var vp = document.getElementById('sf-viewport');
    var pts = {}, last = null, moved = 0, pinch = null;
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = vp.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else if (e.shiftKey && !e.deltaX) { VIEW.x -= e.deltaY; applyView(); }
      else { VIEW.x -= e.deltaX; VIEW.y -= e.deltaY; applyView(); }
    }, { passive: false });
    vp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button,select,input,textarea')) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      moved = 0; last = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      }
      vp.classList.add('is-grabbing');
    });
    window.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 2 && pinch) {
        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        var r = vp.getBoundingClientRect();
        zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        pinch.d = d; moved += 10; return;
      }
      if (!last) return;
      var dx = e.clientX - last.x, dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      VIEW.x += dx; VIEW.y += dy; last = { x: e.clientX, y: e.clientY }; applyView();
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (Object.keys(pts).length < 2) pinch = null;
      if (!Object.keys(pts).length) {
        vp.classList.remove('is-grabbing');
        if (moved < 6) {
          var node = e.target.closest && e.target.closest('.sf-node,.sf-fc,.sf-grp-ls div');
          if (node) openDrawer(node.getAttribute('data-key'));
        }
        last = null;
      }
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    vp.addEventListener('keydown', function (e) {
      var r = vp.getBoundingClientRect();
      if (e.key === '+' || e.key === '=') zoomAt(1.2, r.width / 2, r.height / 2);
      else if (e.key === '-') zoomAt(1 / 1.2, r.width / 2, r.height / 2);
      else if (e.key === '0') fit();
      else if (e.key === 'ArrowUp') { VIEW.y += 80; applyView(); }
      else if (e.key === 'ArrowDown') { VIEW.y -= 80; applyView(); }
      else if (e.key === 'ArrowLeft') { VIEW.x += 80; applyView(); }
      else if (e.key === 'ArrowRight') { VIEW.x -= 80; applyView(); }
      else if (e.key === 'Enter' && document.activeElement.classList.contains('sf-node')) openDrawer(document.activeElement.getAttribute('data-key'));
      else return;
      e.preventDefault();
    });
    document.getElementById('sf-zoom-in').onclick = function () { var r = vp.getBoundingClientRect(); zoomAt(1.25, r.width / 2, r.height / 2); };
    document.getElementById('sf-zoom-out').onclick = function () { var r = vp.getBoundingClientRect(); zoomAt(0.8, r.width / 2, r.height / 2); };
    document.getElementById('sf-zoom-fit').onclick = fit;
    document.getElementById('sf-zoom-top').onclick = toTop;
    if (document.getElementById('sf-legend')) document.getElementById('sf-legend').addEventListener('click', function (e) {
      var b = e.target.closest('.sf-legend-btn'); if (!b) return;
      var k = b.getAttribute('data-kind'); HILITE = HILITE === k ? null : k;
      renderLegend(); applyHilite();
    });
  }

  /* ── detail drawer ───────────────────────────────────────── */
  var CAT_LABEL = {
    read_aloud: 'Read aloud', spoken_dialogue: 'Dialogue', dm_only: 'DM only', comedy: 'Comedy', background: 'Background',
    question_panel: 'If asked', why_this_works: 'Why it works', quest_beats: 'Quest beat', scene_cast: 'Scene cast',
    dont_blow_this: 'Don\u2019t blow this', combat_outcomes: 'Combat outcome', player_decision: 'Decision', loot_shop: 'Loot'
  };
  var OPEN = null;
  function setLit(p, on) {
    p.classList.toggle('is-lit', on);
    var st = (p.getAttribute('class').match(/sf-edge--(\w+)/) || [])[1];
    p.setAttribute('marker-end', 'url(#sf-arrow-' + (on ? 'lit' : st) + ')');
  }
  function openDrawer(key) {
    var n = G.byKey[key]; if (!n) return;
    OPEN = key;
    G.nodes.forEach(function (x) { if (x.el) x.el.classList.toggle('is-open', x.key === key); });
    document.querySelectorAll('#sf-edges .sf-edge').forEach(function (p) {
      setLit(p, p.getAttribute('data-from') === key || p.getAttribute('data-to') === key);
    });
    var k = effectiveKinds(n), m = D.marks[key] || {}, saved = m.marks || {};
    var info = n.info || { featured: [], links: [], quests: [], checks: [], outline: [] };
    var h = '<div class="sf-eyebrow">' + esc({ start: 'Top of the session', section: n.detour ? 'Optional detour' : 'Scene', choice: 'The table decides', option: n.isEnding ? 'Possible ending' : 'Option', event: 'Only if this happens', ending: 'Ending' }[n.type] || '') + '</div>' +
      '<h2 class="sf-drawer-title">' + esc(n.title) + '</h2>';
    if (n.type !== 'start') {
      h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Prep marks</div><div class="sf-marks">' +
        KIND_ORDER.filter(function (kind) { return kind === 'irrev'; }).map(function (kind) {
          var isAuto = !Object.prototype.hasOwnProperty.call(saved, kind);
          return '<label class="sf-mark sf-mark--' + KINDS[kind].cls + '"><input type="checkbox" data-kind="' + kind + '"' + (k[kind] ? ' checked' : '') + '>' +
            kindBadge(kind, true) + '<span>' + esc(KINDS[kind].label) + '</span><em>' + (isAuto ? 'auto' : 'you set') + '</em></label>';
        }).join('') + '</div>' +
        '<textarea class="sf-note" id="sf-note" rows="3" placeholder="Prep note for this moment (only you see it)">' + esc(m.note || '') + '</textarea>' +
        '<div class="sf-save-state" id="sf-save-state"></div></div>';
    }
    if (n.type === 'start') {
      var prev = n.prev, here = n.here || {};
      h += '<ul class="sf-start-list sf-start-list--drawer">' + bullets(recapOf(n), 6, 140).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
      var more = [];
      if (prev && prev.session_summary) more.push('<div class="sf-eyebrow">Session ' + prev.session_number + ' summary</div><p>' + esc(plain(prev.session_summary)) + '</p>');
      if (prev && prev.player_decisions) more.push('<div class="sf-eyebrow">Decisions they made</div><p>' + esc(plain(prev.player_decisions)) + '</p>');
      if (prev && prev.loose_threads) more.push('<div class="sf-eyebrow">Loose threads</div><p>' + esc(plain(prev.loose_threads)) + '</p>');
      if (more.length) h += '<details class="sf-more-details"><summary>Full Session ' + (prev ? prev.session_number : '') + ' notes</summary>' + more.join('') + '</details>';
    }
    if (n.decision) h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Logged decision</div><p>' + esc(n.decision.label || n.title) + '</p></div>';
    if (n.duration) h += '<p class="sf-muted">' + esc(n.duration) + '</p>';
    if (n.jumpTo && G.byKey[n.jumpTo]) h += '<p class="sf-muted">Goes to: ' + esc(G.byKey[n.jumpTo].title) + '</p>';
    if (n.backTo && n.backTo.length) h += '<p class="sf-muted">Can go back to: ' + esc(n.backTo.join(', ')) + '</p>';
    if (n.type === 'event' && n.blocks[0]) h += '<div class="sf-drawer-sec"><p>' + esc(plain(n.blocks[0].html)) + '</p></div>';
    if (n.type === 'ending' && n.blocks && n.blocks[0]) h += '<div class="sf-drawer-sec"><p>' + esc(plain(n.blocks[0].html)) + '</p></div>';
    if (n.type === 'option' && n.blocks.length) {
      var dm = n.blocks.filter(function (b) { return b.category === 'dm_only' && b.html; }).map(function (b) { return plain(b.html); }).join(' ');
      if (dm) h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">What happens</div><p>' + esc(clip(dm, 280)) + '</p></div>';
    }
    if (info.quests && info.quests.length) {
      h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Questlines</div>' + info.quests.map(function (q) {
        return '<div class="sf-drawer-quest">' + questChip(q) + '</div>';
      }).join('') + '</div>';
    }
    var encs = (info.combat || []).filter(function (c) { return c.id; }).map(function (c) { return c.id; });
    if (n.encounter) encs.push(n.encounter);
    if (encs.length) {
      h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Combat</div>' + encs.map(function (id) {
        var e = D.encounters.find(function (x) { return x.id === id; });
        return '<a class="sf-enc" href="dm.html?tab=session&panel=combat&encounter=' + encodeURIComponent(id) + '" target="_blank" rel="opener">' + kindBadge('combat', true) + esc(e ? e.name : 'Open encounter') + '</a>';
      }).join('') + '</div>';
    }
    if (info.checks && info.checks.length) {
      h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Checks</div><ul class="sf-list">' + info.checks.map(function (c) {
        return '<li>' + checkChip(c) + ' <span>' + esc(c.name) + '</span></li>';
      }).join('') + '</ul></div>';
    }
    var people = [], seen = {};
    (info.featured || []).concat(info.links || []).forEach(function (f) {
      var e = entity(f.type, f.id); if (!e || seen[e.type + e.id]) return; seen[e.type + e.id] = 1; people.push({ ref: f, e: e });
    });
    if (people.length) {
      h += '<div class="sf-drawer-sec"><div class="sf-eyebrow">Who and what is here</div><div class="sf-people">' + people.slice(0, 18).map(function (p) {
        return '<div class="sf-person">' + (avatar({ type: p.e.type, id: p.e.id }, 36) || '') + '<span>' + esc(p.e.name) + '</span></div>';
      }).join('') + '</div></div>';
    }
    h += '<a class="sf-btn sf-btn-gold sf-open-fg" href="dm.html" target="_blank" rel="opener">Open the Field Guide</a>';
    document.getElementById('sf-drawer-body').innerHTML = h;
    var dr = document.getElementById('sf-drawer'); dr.hidden = false;
    dr.querySelectorAll('.sf-marks input').forEach(function (inp) {
      inp.addEventListener('change', function () { saveMark(n, inp.getAttribute('data-kind'), inp.checked); });
    });
    var note = document.getElementById('sf-note');
    if (note) note.addEventListener('change', function () { saveNote(n, note.value); });
  }
  function openQuest(qid) {
    var q = D.quests[qid]; if (!q) return;
    var m = document.getElementById('sf-quest');
    document.getElementById('sf-quest-title').textContent = q.name;
    var fr = document.getElementById('sf-quest-frame');
    var url = 'dm.html?tab=quests&quest=' + encodeURIComponent(qid);
    document.getElementById('sf-quest-full').href = url;
    fr.src = url + '&solo=1';
    m.hidden = false;
  }
  function closeQuest() {
    var m = document.getElementById('sf-quest'); m.hidden = true;
    document.getElementById('sf-quest-frame').src = 'about:blank';
  }
  function closeDrawer() {
    OPEN = null; document.getElementById('sf-drawer').hidden = true;
    G && G.nodes.forEach(function (x) { if (x.el) x.el.classList.remove('is-open'); });
    document.querySelectorAll('#sf-edges .sf-edge.is-lit').forEach(function (p) { setLit(p, false); });
  }

  function persist(n) {
    var row = D.marks[n.key] || { marks: {}, note: null };
    var st = document.getElementById('sf-save-state');
    if (st) st.textContent = 'Saving\u2026';
    return apiWrite('POST', 'session_flow_marks?on_conflict=session_number,node_key',
      { session_number: CUR, node_key: n.key, marks: row.marks, note: row.note },
      'resolution=merge-duplicates,return=minimal')
      .then(function () { if (st) st.textContent = 'Saved'; })
      .catch(function (e) { if (st) st.textContent = 'Could not save: ' + e.message; });
  }
  function saveMark(n, kind, on) {
    var row = D.marks[n.key] = D.marks[n.key] || { marks: {}, note: null };
    var autoVal = !!(n.auto && n.auto[kind]);
    if (on === autoVal && kind !== 'flavor') delete row.marks[kind]; else row.marks[kind] = on;
    rerenderNode(n);
    persist(n).then(function () { if (OPEN === n.key) openDrawer(n.key); });
  }
  function saveNote(n, text) {
    var row = D.marks[n.key] = D.marks[n.key] || { marks: {}, note: null };
    row.note = text.trim() || null;
    rerenderNode(n);
    persist(n);
  }
  function rerenderNode(n) {
    var tmp = document.createElement('div'); tmp.innerHTML = nodeHtml(n);
    var fresh = tmp.firstChild; fresh.style.cssText = n.el.style.cssText;
    n.el.replaceWith(fresh); n.el = fresh;
    if (OPEN === n.key) fresh.classList.add('is-open');
    var h = fresh.offsetHeight;
    if (Math.abs(h - n.h) > 2) layout(); else applyHilite();
    renderFar();
  }

  /* ── load a session ──────────────────────────────────────── */
  function loadSession(num) {
    CUR = num;
    closeDrawer();
    document.getElementById('sf-loading').hidden = false;
    var url = new URL(location.href); url.searchParams.set('session', num); history.replaceState(null, '', url);
    return Promise.all([
      api('field_guide_sessions?select=session_number,blocks&session_number=eq.' + num),
      api('combat_encounters?select=id,name,location,quest_ids,session_number&session_number=eq.' + num),
      api('session_flow_marks?select=node_key,marks,note&session_number=eq.' + num)
    ]).then(function (r) {
      D.encounters = r[1];
      D.marks = {}; r[2].forEach(function (m) { D.marks[m.node_key] = { marks: m.marks || {}, note: m.note }; });
      G = buildGraph(num, r[0][0] || { blocks: [] });
      document.title = 'Session ' + num + ' Flow (DM) - Anavale';
      layout();
      toTop();
      renderFar();
      document.getElementById('sf-loading').hidden = true;
    }).catch(function (e) {
      document.getElementById('sf-loading').textContent = 'Could not load Session ' + num + ': ' + e.message;
    });
  }

  function start() {
    document.getElementById('sf-app').hidden = false;
    renderLegend();
    bindPanZoom();
    document.getElementById('sf-drawer-close').onclick = closeDrawer;
    document.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('[data-quest]');
      if (c) { e.stopPropagation(); e.preventDefault(); openQuest(c.getAttribute('data-quest')); }
    }, true);
    document.getElementById('sf-quest-close').onclick = closeQuest;
    document.getElementById('sf-quest').addEventListener('click', function (e) { if (e.target === this) closeQuest(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.getElementById('sf-quest').hidden) closeQuest(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    loadShared().then(function () {
      var sel = document.getElementById('sf-session');
      sel.innerHTML = D.sessions.map(function (n) {
        var note = D.notes[n], st = note && note.session_status;
        var tag = st === 'next_session' ? ' (next)' : st === 'in_progress' ? ' (live)' : '';
        return '<option value="' + n + '">Session ' + n + tag + '</option>';
      }).join('');
      var want = +(new URLSearchParams(location.search).get('session'));
      if (!want || D.sessions.indexOf(want) < 0) {
        var pick = D.sessions.filter(function (n) { return D.notes[n] && D.notes[n].session_status === 'in_progress'; })[0] ||
          D.sessions.filter(function (n) { return D.notes[n] && D.notes[n].session_status === 'next_session'; })[0] ||
          D.sessions[D.sessions.length - 1];
        want = pick;
      }
      sel.value = String(want);
      sel.onchange = function () { loadSession(+sel.value); };
      var rzT; window.addEventListener('resize', function () { if (!G) return; clearTimeout(rzT); rzT = setTimeout(function () { if (FAR) { layoutFar(1); layoutFar(2); setFarMode(FAR.mode); applyFar(); } applyView(); }, 150); });
      return loadSession(want);
    }).catch(function (e) {
      document.getElementById('sf-loading').textContent = 'Could not load: ' + e.message;
    });
  }

  window.SF_DEBUG = function () { return G; };
  window.SF_GOTO = function (key, scale) {
    var n = G && G.byKey[key]; if (!n) return;
    var vp = document.getElementById('sf-viewport').getBoundingClientRect();
    VIEW.s = scale || 0.8;
    VIEW.x = vp.width / 2 - (n.x + n.w / 2) * VIEW.s; VIEW.y = 40 - n.y * VIEW.s; applyView();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
