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
    quest:   { label: 'Questline',        img: 'board',      cls: 'quest' },
    flavor:  { label: 'Flavor path',      img: 'talk_masks', cls: 'flavor' },
    irrev:   { label: 'No turning back',  img: null,         cls: 'irrev', svg: ONE_WAY },
    combat:  { label: 'Combat',           img: 'init',       cls: 'combat' },
    ending:  { label: 'Possible ending',  img: 'rest_long',  cls: 'ending' }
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
  function absImg(u) {
    if (!u) return '';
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
    var gate = document.getElementById('sf-gt');
    gate.hidden = false;
    document.getElementById('sf-gt-input').focus();
    document.getElementById('sf-gt-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('sf-gt-input');
      if (inp.value === 'anavale-dm') {
        try { sessionStorage.setItem('dm_auth', '1'); localStorage.setItem('dm_auth', '1'); } catch (err) {}
        gate.hidden = true;
        start();
      } else {
        document.getElementById('sf-gt-error').hidden = false;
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
    return '<button type="button" class="sf-qchip" data-quest="' + esc(qid) + '" title="Open quest details: ' + esc(q.name) + '">' + (q.thumbnail ? '<img src="' + esc(absImg(q.thumbnail)) + '" alt="">' : '') +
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
    el.innerHTML = KIND_ORDER.map(function (kind) {
      return '<button class="sf-legend-btn' + (HILITE === kind ? ' is-on' : '') + '" data-kind="' + kind + '" title="Highlight: ' + esc(KINDS[kind].label) + '">' + kindBadge(kind) + '</button>';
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
    lead = lead.concat((n.info && n.info.featured) || [], (n.info && n.info.links) || []);
    var cands = [];
    for (var i = 0; i < lead.length; i++) {
      var f = lead[i];
      if (['poi', 'city', 'nation'].indexOf(f.type) < 0) continue;
      var e = D.ent[f.type] && D.ent[f.type][f.id];
      if (e) cands.push({ type: f.type, id: f.id, e: e });
    }
    // a place named in the scene's own title wins over one that is only mentioned (the Ferry scene is at the ferry, not at the town it is heading to)
    var title = ' ' + String(n.title || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ') + ' ';
    var named = cands.filter(function (cd) {
      return String(cd.e.name || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').some(function (wd) { return wd.length >= 4 && ['the', 'of', 'at', 'and'].indexOf(wd) < 0 && title.indexOf(' ' + wd + ' ') >= 0; });
    });
    var pickd = named[0] || cands[0] || null;
    if (pickd) pickd.named = !!named[0];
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
    if (!a.xy || !b.xy || a.xy.x_pct == null || b.xy.x_pct == null) return { unknown: true, text: 'Distance unknown (not on the map yet)' };
    var dx = (a.xy.x_pct - b.xy.x_pct) / 100 * 4096, dy = (a.xy.y_pct - b.xy.y_pct) / 100 * 4096;
    var mi = Math.round(Math.sqrt(dx * dx + dy * dy) * 0.4826 / 5) * 5;
    if (mi < 5) return { same: true, text: 'Under 5 mi, same area' };
    var days = mi / 24;
    return { mi: mi, text: '~' + mi + ' mi', sub: days < 1 ? 'under a day on foot' : 'about ' + (Math.round(days * 2) / 2) + ' days on foot' };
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
      if (st.loc && lane !== 'main' && carry[lane] && st.ref && !st.ref.named) st.loc = Object.assign({}, carry[lane], { inherited: true });
      else if (st.loc) carry[lane] = st.loc;
      else if (carry[lane] && !(lane === 'main' && !G.edges.some(function (e) { return e.to === st.n.key && e.style !== 'jump' && e.style !== 'side'; }))) {
        st.loc = Object.assign({}, carry[lane], { inherited: true });
      }
    });
    return { stops: stops, byKey: byKey };
  }


  var LVL_SVG = '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>';
  var FAR_AT = 0.7, FAR_COMPACT = 0.3, FAR = null, INFAR = false;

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
      h += '<button type="button" class="sf-fc-badge" data-quest="' + esc(qs[0]) + '" title="Open quest details">' + (q0.thumbnail ? '<img src="' + esc(absImg(q0.thumbnail)) + '" alt="">' : '<span class="ph"></span>') + '</button>' +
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
    var here = D.notes[CUR] || {}, prev = D.notes[CUR - 1];
    var party = Object.keys(D.ent.pc || {}).map(function (id) { return avatar({ type: 'pc', id: id }, 44); }).join('');
    var rec = bullets(recapOf({ here: here, prev: prev }), 3, 90);
    return '<div class="sf-fc sf-fc--start" data-key="__start"><div class="sf-fc-startflag"><i></i>START</div><div class="sf-fc-title">Where they left off</div><div class="sf-fc-party">' + party + '</div>' +
      (rec.length ? '<ul>' + rec.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  function stopOf(n, stops) {
    if (n.type === 'start') return stops.start;
    var best = null;
    stops.list.forEach(function (st) { if (st.n.lane === n.lane && st.n.row <= n.row && (!best || st.n.row > best.n.row)) best = st; });
    return best;
  }

  var CARD_W = 700, CARD2_W = 460, LANE = 36;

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
    var start = { n: G.byKey.__start, loc: null, isStart: true };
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
    var jn = 0; FAR.edges.forEach(function (ed) { if (ed.style === 'jump') ed.jc = jn++ % 5; ed.trip = ed.a.isStart ? null : trip(ed.a.loc, ed.b.loc); });
    var lab = '';
    FAR.edges.forEach(function (ed, i) {
      var t = ed.trip; if (!t || t.same) return;
      var cls = t.mi ? 'is-far' : 'is-unknown';
      lab += '<div class="sf-fl ' + cls + '" data-e="' + i + '">' + (t.mi ? '<b>' + esc(t.text) + '</b><span>' + esc(t.sub.replace('about ', '').replace(' on foot', '').replace('under a day', 'Under a day')) + '</span>' : '<span>Distance unknown</span>') + '</div>';
    });
    document.getElementById('sf-far-labels').innerHTML = lab;
    // levels: how many scenes must come before this one
    var lvl = {}; lvl[0] = 0;
    all.forEach(function (st, i) {
      if (i === 0) { st.level = 0; return; }
      var best = -1;
      FAR.edges.forEach(function (ed) { if (ed.b === st && ed.a.idx < st.idx && ed.a.level != null) best = Math.max(best, ed.a.level + 1); });
      st.level = best >= 0 ? best : all[i - 1].level + 1;
    });
    measureFar();
    FAR.dim = {};
    layoutFar(1); layoutFar(2);
    var m = VIEW.s >= FAR_COMPACT ? 1 : 2;
    setFarMode(m); INFAR = VIEW.s < FAR_AT;
    applyFar(); applyHilite();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasureFar);
    setTimeout(remeasureFar, 1200);
  }
  function measureFar() {
    var layer = document.getElementById('sf-far');
    layer.classList.remove('is-compact');
    FAR.cards.forEach(function (st) { st.el.style.transform = 'none'; st.el.style.width = CARD_W + 'px'; });
    FAR.cards.forEach(function (st) { st.hFull = st.el.offsetHeight; });
    layer.classList.add('is-compact');
    FAR.cards.forEach(function (st) { st.el.style.width = CARD2_W + 'px'; });
    FAR.cards.forEach(function (st) { st.hComp = st.el.offsetHeight; });
    layer.classList.toggle('is-compact', FAR.mode === 2);
  }
  function remeasureFar() {
    if (!FAR || !FAR.cards) return;
    measureFar(); layoutFar(1); layoutFar(2); setFarMode(FAR.mode); applyFar();
  }

  /* Layered flowchart: each scene sits one row below the last scene that
     leads into it, scenes reachable at the same point sit side by side. */
  function layoutFar(mode) {
    var vp = document.getElementById('sf-viewport').getBoundingClientRect();
    var vw = Math.max(600, vp.width) - 60, vh = Math.max(400, vp.height) - 60;
    var best = null, cands = mode === 1 ? [1] : [2, 2.6, 3.2, 4, 5, 6];
    cands.forEach(function (F) {
      for (var K = 1; K <= 1; K++) {
        var r = layoutOnce(mode, F, K);
        if (r.K < K) break;
        r.sc = Math.min(vw / r.W, vh / r.H); r.text = (mode === 1 ? 40 : 34) * F * r.sc; r.F = F;
        // prefer fewer columns unless more columns read clearly bigger
        if (!best || r.text > best.text * 1.12) best = r;
      }
    });
    FAR.dim[mode] = best;
    best.apply();
  }
  function layoutOnce(mode, F, K) {
    var hk = mode === 2 ? 'hComp' : 'hFull', w = (mode === 2 ? CARD2_W : CARD_W) * F;
    var levels = [];
    FAR.cards.forEach(function (st) { (levels[st.level] = levels[st.level] || []).push(st); });
    levels = levels.map(function (l) { return l || []; });
    // start card sits in the column of the first scene it leads to
    var firstKid = null;
    FAR.edges.forEach(function (ed) { if (ed.a.isStart && (!firstKid || ed.b.idx < firstKid.idx)) firstKid = ed.b; });
    // location columns, in order of first appearance; a second scene in the same place at the same time gets its own sub-column
    var order = [], used = {}, subs = {};
    FAR.cards.slice().sort(function (p, q) { return p.level - q.level || p.idx - q.idx; }).forEach(function (st) {
      var base = st.isStart ? null : (st.loc ? (st.loc.town ? 'town:' + st.loc.town.id : st.loc.key) : '__none');
      if (st.isStart) { st.colKey = null; return; }
      var k = base, u = st.level + '|' + base;
      if (used[u]) { subs[base] = (subs[base] || 0) + 1; k = base + '#' + subs[base]; }
      used[u] = true; st.colKey = k;
      st.colName = st.loc ? (st.loc.town ? st.loc.town.name : st.loc.name) : 'Elsewhere'; st.colImg = st.loc ? (st.loc.town ? st.loc.town.img : st.loc.img) : '';
      if (order.indexOf(k) < 0) order.push(k);
    });
    order.sort(function (p, q) {
      var bp = p.split('#')[0], bq = q.split('#')[0], ip = order.indexOf(bp), iq = order.indexOf(bq);
      return ip - iq || (p === bp ? -1 : q === bq ? 1 : p < q ? -1 : 1);
    });
    FAR.cards.forEach(function (st) { if (st.isStart) st.colKey = firstKid ? firstKid.colKey : order[0]; });
    var nC = order.length, colOf = {}; order.forEach(function (k, i) { colOf[k] = i; });
    FAR.cards.forEach(function (st) { st.col = colOf[st.colKey]; });
    var colInfo = order.map(function (k) { var s = FAR.cards.filter(function (c) { return c.colKey === k && !c.isStart; })[0]; return { key: k, name: s ? s.colName : '', img: s ? s.colImg : '' }; });
    // gaps between rows
    var gapCount = levels.map(function () { return 0; }), inN = {}, outN = {}, longTo = order.map(function () { return 0; });
    var needLab = levels.map(function () { return 0; }), needOut = levels.map(function () { return false; }), needIn = levels.map(function () { return false; });
    FAR.edges.forEach(function (ed) {
      if (ed.b.level === 0) return;
      gapCount[ed.a.level]++; if (ed.b.level - 1 !== ed.a.level) { gapCount[ed.b.level - 1]++; longTo[ed.b.col]++; }
      inN[ed.b.n.key] = (inN[ed.b.n.key] || 0) + 1; outN[ed.a.n.key] = (outN[ed.a.n.key] || 0) + 1;
      var t = ed.trip; if (t && !t.same) needLab[ed.b.level - 1]++;
    });
    levels.forEach(function (l, i) { l.forEach(function (st) { if (outN[st.n.key] > 1) needOut[i] = true; if (inN[st.n.key] > 1 && i > 0) needIn[i - 1] = true; }); });
    var hdr = 250 * F, y = hdr, pos = {}, gapH = [];
    levels.forEach(function (l, i) {
      var rh = Math.max.apply(null, l.map(function (st) { return st[hk] * F; }).concat([0]));
      gapH[i] = 90 * Math.min(F, 2) + 20 * Math.min(F, 3) * Math.min(gapCount[i] || 0, 5) + (needLab[i] ? 125 * (F + 0.4) * Math.min(needLab[i], 2) : 0) + (needOut[i] ? 45 * F : 0) + (needIn[i] ? 45 * F : 0);
      pos[i] = { y: y, h: rh }; y += rh + gapH[i];
    });
    var gx = order.map(function (k, c) { return 170 * F + 26 * F * Math.min(longTo[c], 8); });
    var padL = 50 * F, colX = [], x = padL;
    order.forEach(function (k, c) { colX[c] = x; x += w + gx[c]; });
    var W = x, H = y;
    var cols = order.map(function (k, c) { return { key: k, name: colInfo[c].name, img: colInfo[c].img, x: colX[c], l: c === 0 ? 0 : colX[c] - gx[c - 1] / 2, r: c === nC - 1 ? W : colX[c] + w + gx[c] / 2 }; });
    return { F: F, K: 1, W: W, H: H, levels: levels, pos: pos, colX: colX, gx: gx, cols: cols, w: w, hk: hk, mode: mode, hdr: hdr, step: 26 * F, labW: 210 * (F + 0.4),
      apply: function () {
        var self = this;
        self.levels.forEach(function (l, i) {
          l.forEach(function (st) {
            st['cx' + mode] = self.colX[st.col] + self.w / 2; st['cy' + mode] = self.pos[i].y + self.pos[i].h / 2; st['w' + mode] = self.w; st['h' + mode] = st[self.hk] * self.F;
          });
        });
      } };
  }
  function setFarMode(mode) {
    var d = FAR.dim[mode], layer = document.getElementById('sf-far');
    FAR.mode = mode; FAR.W = d.W; FAR.H = d.H;
    layer.classList.toggle('is-compact', mode === 2);
    FAR.cards.forEach(function (st) {
      st.cx = st['cx' + mode]; st.cy = st['cy' + mode]; st.fw = st['w' + mode]; st.fh = st['h' + mode];
      st.el.style.width = (mode === 2 ? CARD2_W : CARD_W) + 'px';
      st.el.style.left = st.cx + 'px'; st.el.style.top = st.cy + 'px';
      st.el.style.transform = 'translate(-50%,-50%) scale(' + d.F + ')';
    });
    layer.querySelectorAll('.sf-colband, .sf-colhead, .sf-gt').forEach(function (e) { e.parentNode.removeChild(e); });
    var ph = '';
    var grp = [], gi = -1, lastBase = null;
    d.cols.forEach(function (cl) {
      var base = cl.key.split('#')[0];
      if (base !== lastBase) { gi++; grp.push({ cols: [] }); lastBase = base; }
      grp[gi].cols.push(cl);
    });
    grp.forEach(function (g, ci) {
      var first = g.cols[0], last = g.cols[g.cols.length - 1];
      g.cols.forEach(function (cl) {
        ph += '<div class="sf-colband sf-colband--' + (ci % 5) + '" style="left:' + cl.l + 'px;top:0;width:' + (cl.r - cl.l) + 'px;height:' + d.H + 'px"></div>';
      });
      var gl = first.l, gw = last.r - first.l;
      ph += '<div class="sf-colhead" style="left:' + gl + 'px;top:0;width:' + gw + 'px;height:' + (230 * d.F) + 'px">' + (first.img ? '<img src="' + esc(first.img) + '" alt="">' : '') + '<span style="font-size:' + (60 * d.F) + 'px">' + esc(first.name) + '</span></div>';
    });
    layer.insertAdjacentHTML('afterbegin', ph);
    var stg = document.getElementById('sf-stage');
    stg.style.width = Math.max(G.width, FAR.W) + 'px'; stg.style.height = Math.max(G.height, FAR.H) + 'px';
    layer.style.width = FAR.W + 'px'; layer.style.height = FAR.H + 'px';
    routeFar();
  }

  /* orthogonal routes between rows. Neighbouring rows use the gap between
     them; longer jumps leave by the side lanes so nothing crosses a card. */
  function routeFar() {
    var d = FAR.dim[FAR.mode], F = d.F, rk = {};
    function rank(k) { rk[k] = (rk[k] || 0) + 1; return rk[k] - 1; }
    var outOf = {}, intoN = {};
    FAR.edges.forEach(function (ed) { if (ed.b.level === 0) return; (outOf[ed.a.n.key] = outOf[ed.a.n.key] || []).push(ed); (intoN[ed.b.n.key] = intoN[ed.b.n.key] || []).push(ed); });
    Object.keys(outOf).forEach(function (k) { outOf[k].sort(function (p, q) { return p.b.cx - q.b.cx; }); });
    Object.keys(intoN).forEach(function (k) { intoN[k].sort(function (p, q) { return p.a.cx - q.a.cx; }); });
    var st = d.step, sp = Math.min(F, 2.5) * 70;
    FAR.edges.forEach(function (ed) {
      var a = ed.a, b = ed.b;
      if (b.level === 0) { ed.pts = null; return; }
      var oi = outOf[a.n.key].indexOf(ed), on = outOf[a.n.key].length, ii = intoN[b.n.key].indexOf(ed), inn = intoN[b.n.key].length;
      // branches leave one gate and joins arrive at one gate, so they share a single line there
      var x1 = on > 1 ? a.cx : a.cx + (oi - (on - 1) / 2) * Math.min(sp, (a.fw - 120) / Math.max(1, on)), y1 = a.cy + a.fh / 2;
      var x2 = inn > 1 ? b.cx : b.cx, y2 = b.cy - b.fh / 2;
      ed.ii = ii; ed.x2 = x2; ed.y2 = y2; ed.h = false;
      var pts;
      if (b.level === a.level + 1) {
        var yy = y1 + 60 * Math.min(F, 2) + (on > 1 ? 40 * F : 0) + rank('g' + a.level) * st;
        pts = x1 === x2 ? [[x1, y1], [x2, y2]] : [[x1, y1], [x1, yy], [x2, yy], [x2, y2]]; ed.kind = 'next';
      } else {
        var xg = d.colX[b.col] + d.w + d.gx[b.col] * 0.3 + rank('c' + b.col) * st;
        var ya = y1 + 60 * Math.min(F, 2) + (on > 1 ? 40 * F : 0) + rank('g' + a.level) * st;
        var yb = y2 - 110 * Math.min(F, 2.2) - (inn > 1 ? 40 * F : 0) - rank('h' + (b.level - 1)) * st;
        pts = [[x1, y1], [x1, ya], [xg, ya], [xg, yb], [x2, yb], [x2, y2]]; ed.kind = 'long';
      }
      ed.pts = pts;
    });
  }

  function applyFar() {
    if (!FAR || !G || !FAR.W) return;
    var zinv = 1 / VIEW.s, F = FAR.dim[FAR.mode].F;
    var svg = document.getElementById('sf-far-edges'), d = '';
    svg.setAttribute('width', FAR.W); svg.setAttribute('height', FAR.H);
    var ar = 12 * Math.min(zinv, 3.5);
    FAR.edges.forEach(function (ed) {
      if (!ed.pts) return;
      var pts = ed.pts.map(function (q) { return q.slice(); });
      var last = pts[pts.length - 1], prev = pts[pts.length - 2];
      var tip = [last[0], last[1]], base = [tip[0], tip[1] - ar];
      pts[pts.length - 1] = base;
      var path = 'M' + pts.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L');
      var tri = [[tip[0], tip[1]], [base[0] - ar * 0.55, base[1]], [base[0] + ar * 0.55, base[1]]];
      var col = ed.jc != null ? ' sf-jc' + ed.jc : '';
      d += '<path class="sf-fe sf-fe--' + ed.style + col + '" d="' + path + '" vector-effect="non-scaling-stroke"/>' +
        '<path class="sf-fa sf-fa--' + ed.style + col + '" d="M' + tri.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L') + 'z"/>';
    });
    svg.innerHTML = d;
    var layerEl = document.getElementById('sf-far'); layerEl.querySelectorAll('.sf-gt').forEach(function (e) { e.parentNode.removeChild(e); });
    var gh = '', gOut = {}, gIn = {};
    FAR.edges.forEach(function (ed) { if (!ed.pts) return; (gOut[ed.a.n.key] = gOut[ed.a.n.key] || []).push(ed); (gIn[ed.b.n.key] = gIn[ed.b.n.key] || []).push(ed); });
    function gate(txt, x, y, cls) { gh += '<div class="sf-gt ' + cls + '" style="left:' + x + 'px;top:' + y + 'px;transform:translate(-50%,-50%) scale(' + F + ')">' + txt + '</div>'; }
    FAR.cards.forEach(function (st) {
      var o = gOut[st.n.key], i = gIn[st.n.key];
      if (o && o.length > 1) gate('OR', st.cx, st.cy + st.fh / 2 + 34 * F, 'is-or');
      if (i && i.length > 1) {
        var alt = i.some(function (e) { return e.style !== 'main'; });
        gate(alt ? 'OR' : 'AND', st.cx, st.cy - st.fh / 2 - 36 * F, alt ? 'is-or' : 'is-and');
      }
    });
    layerEl.insertAdjacentHTML('beforeend', gh);
    var lf = Math.min(zinv, F * 1.0 + 0.4);
    FAR.edges.forEach(function (ed, i) {
      var el = document.querySelector('#sf-far-labels .sf-fl[data-e="' + i + '"]'); if (!el) return;
      if (!ed.pts) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.left = ed.x2 + 'px'; el.style.top = (ed.y2 - 70 * F - (ed.ii % 2) * 125 * (F + 0.4)) + 'px';
      el.style.transform = 'translate(-50%,-100%) scale(' + lf.toFixed(3) + ')';
    });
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
      // fit the columns across the screen so the text stays readable; scroll down the timeline
      var wf = function (m) { return (vp.width - 40) / FAR.dim[m].W; };
      var mode = wf(1) >= FAR_COMPACT ? 1 : 2;
      var sc = Math.min(wf(mode), mode === 1 ? FAR_AT - 0.02 : FAR_COMPACT - 0.01);
      setFarMode(mode); INFAR = true;
      VIEW.s = Math.max(0.008, sc);
      VIEW.x = (vp.width - FAR.W * VIEW.s) / 2; VIEW.y = 20; applyView();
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
          var node = e.target.closest && e.target.closest('.sf-node,.sf-fc');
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
    document.getElementById('sf-legend').addEventListener('click', function (e) {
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
