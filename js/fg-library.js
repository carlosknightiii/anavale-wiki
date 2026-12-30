// Field Guide component library. Opened from Manage > Field Guide Components or
// dm.html?components. Previews are drawn by the guide's own renderer
// (sccFgRenderBlock) from real blocks in field_guide_sessions, so they cannot
// drift from what the guide shows. Review status and notes live in the
// fg_component_reviews table.
//
// COMPONENTS is the register: every block type, box category, add-on field and
// inline class the guide uses has one entry. Anything in the data or in
// dm.html with no entry is reported on the Audit page
// (also: node scripts/fg-component-check.mjs).
(function (root) {
  'use strict';

  var BLOCK_TYPES = ['title', 'subtitle', 'tagline', 'meta', 'h1', 'h2', 'h3', 'italic', 'p', 'list', 'table', 'footer', 'box'];

  function box(cat) { return function (b) { return b.type === 'box' && b.category === cat; }; }
  function type(t, extra) { return function (b) { return b.type === t && (!extra || extra(b)); }; }
  function has(field) { return function (b) { var v = b[field]; return Array.isArray(v) ? v.length > 0 : v != null && v !== false && v !== ''; }; }
  function htmlHas(re) { return function (b) { return typeof b.html === 'string' && re.test(b.html); }; }

  // kind: block (a type), box (a box category), addon (a field any block can
  // carry), text (markup inside a block's html), page (part of the page itself,
  // not stored in the guide).
  var COMPONENTS = [
    // ── Headings and text ──
    { key: 'h1', name: 'Section heading', group: 'Headings and text', kind: 'block', match: type('h1', function (b) { return !b.quest_id; }), use: 'Starts a major section. Gets a jump board entry.' },
    { key: 'h1_quest', name: 'Quest heading', group: 'Headings and text', kind: 'block', match: type('h1', function (b) { return !!b.quest_id; }), use: 'Section heading tied to a quest. Adds the quest badge and gold banding until the next section heading.' },
    { key: 'h2', name: 'Scene heading', group: 'Headings and text', kind: 'block', match: type('h2', function (b) { return !b.banner && !(b.featured || []).length; }), use: 'Starts a scene. Gets a jump board entry.' },
    { key: 'h2_banner', name: 'Scene banner', group: 'Headings and text', kind: 'block', match: type('h2', has('banner')), use: 'Scene heading over a wide picture, for a major change of scene.' },
    { key: 'h2_featured', name: 'Scene heading with portraits', group: 'Headings and text', kind: 'block', match: type('h2', function (b) { return !b.banner && (b.featured || []).length > 0; }), use: 'Scene heading with the people or places in it pictured beside it.' },
    { key: 'h3', name: 'Subheading', group: 'Headings and text', kind: 'block', match: type('h3'), use: 'A subhead inside a scene. Not on the jump board.' },
    { key: 'p', name: 'Paragraph', group: 'Headings and text', kind: 'block', match: type('p', function (b) { return b.category !== 'staging'; }), use: 'Plain guide text. Skill checks are usually written as paragraphs.' },
    { key: 'staging', name: 'Staging cue', group: 'Headings and text', kind: 'block', match: type('p', function (b) { return b.category === 'staging'; }), use: 'A pinned cue about where people are or what to set up.' },
    { key: 'italic', name: 'Italic note', group: 'Headings and text', kind: 'block', match: type('italic'), use: 'A muted italic line.' },
    { key: 'list', name: 'List', group: 'Headings and text', kind: 'block', match: type('list'), use: 'Bulleted or numbered list.' },
    { key: 'table', name: 'Table', group: 'Headings and text', kind: 'block', match: function (b) { return b.type === 'table' || !!b.table; }, use: 'Rows and columns. Can also sit inside a box.' },
    { key: 'footer', name: 'Footer', group: 'Headings and text', kind: 'block', match: type('footer'), use: 'Closing line. Always drawn at the end of the guide.' },
    { key: 'header_data', name: 'Old title block (hidden)', group: 'Headings and text', kind: 'block', match: function (b) { return ['title', 'subtitle', 'tagline', 'meta'].indexOf(b.type) >= 0; }, use: 'Title, subtitle, tagline and meta are kept in the data but never shown.', hidden: true },

    // ── Boxes ──
    { key: 'read_aloud', name: 'Read Aloud', group: 'Boxes', kind: 'box', match: box('read_aloud'), use: 'Narration you read to the players word for word.', terms: /read[_ ]aloud/i },
    { key: 'spoken_dialogue', name: 'Spoken Dialogue', group: 'Boxes', kind: 'box', match: box('spoken_dialogue'), use: 'An NPC speaking, with their portrait, name and pronouns. The speaker is pictured once.', terms: /spoken[_ ]dialogue/i },
    { key: 'dm_only', name: 'DM Only', group: 'Boxes', kind: 'box', match: box('dm_only'), use: 'Rulings and actions only you see.', terms: /dm[_ -]only/i },
    { key: 'background', name: 'Background', group: 'Boxes', kind: 'box', match: box('background'), use: 'DM-only history behind a scene.' },
    { key: 'why_this_works', name: 'Why This Works', group: 'Boxes', kind: 'box', match: box('why_this_works'), use: 'DM-only explanation of why a scene is built this way.' },
    { key: 'if_they_ask', name: 'If They Ask', group: 'Boxes', kind: 'box', match: box('if_they_ask'), use: 'DM-only answer for a likely question.' },
    { key: 'dont_blow_this', name: "Don't Blow This", group: 'Boxes', kind: 'box', match: box('dont_blow_this'), use: 'A warning you must not miss.', terms: /dont_blow_this|don't blow/i },
    { key: 'comedy', name: 'Comedy box', group: 'Boxes', kind: 'box', match: function (b) { return b.type === 'box' && b.category === 'comedy' && !b.inline; }, use: 'A comedic beat to play up.', terms: /comedy|comedic/i },
    { key: 'comedy_inline', name: 'Comedy line', group: 'Boxes', kind: 'box', match: function (b) { return b.type === 'box' && b.category === 'comedy' && !!b.inline; }, use: 'A short joke inside the flow of the text, with no box.' },
    { key: 'gigglegloom_effect', name: 'Gigglegloom Effect', group: 'Boxes', kind: 'box', match: box('gigglegloom_effect'), use: 'A Gigglegloom buff or debuff, with apply buttons.', terms: /gigglegloom_effect/i },
    { key: 'loot_shop', name: 'Loot or Shop', group: 'Boxes', kind: 'box', match: box('loot_shop'), use: 'A shop or find, marked with its subtype icon.', terms: /loot_shop|loot box/i },
    { key: 'player_decision', name: 'Player Decision box', group: 'Boxes', kind: 'box', match: box('player_decision'), use: 'A plain decision box. Branching choices normally use Scenario cards or Combat outcomes.' },
    { key: 'guide_meta', name: 'How to use (hidden)', group: 'Boxes', kind: 'box', match: box('guide_meta'), use: 'Kept in the data, never shown.', hidden: true },

    // ── Interactive modules ──
    { key: 'scenario_cards', name: 'Scenario cards', group: 'Interactive', kind: 'box', match: box('scenario_cards'), use: 'Tabs or cards for each path the players can take, each with its own content and decision. The status sits on the open card, and its pinned title takes you back to the top.', terms: /scenario_cards/i },
    { key: 'question_panel', name: 'Common Questions', group: 'Interactive', kind: 'box', match: box('question_panel'), use: 'A panel of "If asked" questions in underlined topic tabs, titled by who to ask.', terms: /question_panel|question panel|common questions/i },
    { key: 'question_ref', name: 'Question reference', group: 'Interactive', kind: 'box', match: box('question_ref'), use: 'Shows chosen questions from a Common Questions panel where their clue is found.' },
    { key: 'quest_beats', name: 'Quest tracker', group: 'Interactive', kind: 'box', match: box('quest_beats'), use: 'Live quest beat status you can tick off.', terms: /quest_beats/i },
    { key: 'combat_outcomes', name: 'Combat outcomes', group: 'Interactive', kind: 'box', match: box('combat_outcomes'), use: 'How a fight ended. Clicking a row logs it.', terms: /combat_outcomes/i },
    { key: 'combat_start', name: 'Start Combat card', group: 'Interactive', kind: 'box', match: box('combat_start'), use: 'Opens a saved fight.', terms: /start combat|combat_start|combat_encounter_id/i },
    { key: 'interrogation', name: 'Accuse or convince', group: 'Interactive', kind: 'box', match: box('interrogation'), use: 'Proofs, a progress bar and live responses for confronting an NPC.' },
    { key: 'scene_cast', name: 'Scene cast', group: 'Interactive', kind: 'box', match: box('scene_cast'), use: 'Quick glance at who matters right now.' },
    { key: 'take_items', name: 'Take items', group: 'Interactive', kind: 'box', match: box('take_items'), use: 'A button that hands an item to the party.' },
    { key: 'wanderkeep_report', name: 'Wanderkeep report', group: 'Interactive', kind: 'box', match: box('wanderkeep_report'), use: 'Pay prompt for reporting to a town keeper.' },

    // ── Add-ons on any block ──
    { key: 'skill_check', name: 'Skill check', group: 'Add-ons', kind: 'addon', match: htmlHas(/&#127922;|&#x1F3B2;|\uD83C\uDFB2/i), use: 'A die line with the check and DC, then Pass and Fail.', terms: /DC check/i },
    { key: 'featured', name: 'Portraits and pictures', group: 'Add-ons', kind: 'addon', match: function (b) { return b.type === 'box' && (b.featured || []).length > 0; }, use: 'A picture of each person, place or item, beside the sentence that mentions it, with the name underneath. All one size.', terms: /featured array/i },
    { key: 'tone', name: 'Voice and tone chips', group: 'Add-ons', kind: 'addon', match: has('tone_glance'), use: 'How to play an NPC line: trait chips and three voice sliders.', terms: /tone_glance|\[Voice/i },
    { key: 'collapsed', name: 'Collapsed box', group: 'Add-ons', kind: 'addon', match: has('collapsed'), use: 'A header row that opens on tap, for rarely used content.' },
    { key: 'gate', name: 'Only-if lock', group: 'Add-ons', kind: 'addon', match: has('gate'), use: 'Content locked until you answer a question about what happened.', terms: /only-if|gate/i },
    { key: 'ticks', name: 'Tick list', group: 'Add-ons', kind: 'addon', match: has('ticks'), use: 'Count points earned, with what to read at each total.' },
    { key: 'loot_table', name: 'Loot list', group: 'Add-ons', kind: 'addon', match: has('loot_table'), use: 'Found items and coin to hand out to characters.', terms: /loot_table/i },
    { key: 'quick_attach', name: 'Companion attach button', group: 'Add-ons', kind: 'addon', match: has('quick_attach'), use: 'One tap to give a character a companion.' },
    { key: 'combat_button', name: 'Box with Start Combat', group: 'Add-ons', kind: 'addon', match: function (b) { return b.category !== 'combat_start' && !!b.combat_encounter_id; }, use: 'A box that also opens a saved fight.' },

    // ── Inline text styles ──
    { key: 'stage_direction', name: 'Stage direction', group: 'Inline styles', kind: 'text', cls: 'scc-fg-stage-direction', match: htmlHas(/scc-fg-stage-direction/), use: 'What is happening right now, inside a quote or narration.', terms: /stage.direction/i },
    { key: 'aside', name: 'DM aside', group: 'Inline styles', kind: 'text', cls: 'scc-fg-aside', match: htmlHas(/scc-fg-aside/), use: 'A DM-only remark inside another box.' },
    { key: 'entity_link', name: 'Entity link', group: 'Inline styles', kind: 'text', match: htmlHas(/\[\[(?!block:)[a-z_]+:/), use: 'A named person, place or thing that opens its card.', terms: /wiki-linked|Entity links/i },
    { key: 'block_link', name: 'Jump link', group: 'Inline styles', kind: 'text', match: htmlHas(/\[\[block:/), use: 'Jumps to another spot in the guide.', terms: /Cross-reference/i },

    // ── Page controls (not stored in the guide) ──
    { key: 'recap', name: 'Session Recap opening', group: 'Page controls', kind: 'page', use: 'Top of every guide: location, recap to read and DM notes. Built from the session record.' },
    { key: 'time_bar', name: 'Time of day bar', group: 'Page controls', kind: 'page', use: 'Pinned in-world time and weather.' },
    { key: 'section_strip', name: 'Current scene strip', group: 'Page controls', kind: 'page', use: 'Pinned bar naming the scene you are in.' },
    { key: 'scene_board', name: 'Scene board', group: 'Page controls', kind: 'page', use: 'Picture tiles for jumping to any scene. Opens with "/".' },
    { key: 'back_pill', name: 'Back button after a jump', group: 'Page controls', kind: 'page', use: 'Returns you to where you were.' },
    { key: 'image_view', name: 'Full screen picture', group: 'Page controls', kind: 'page', use: 'Opens when you click a portrait.' },
    { key: 'mark_done', name: 'Status menu', group: 'Page controls', kind: 'page', use: 'Mark a box, card or question as done.', terms: /mark-completed|status storage/i }
  ];

  // Walk a guide's blocks, including those nested in cards, questions and outcomes.
  function walk(blocks, visit) {
    var scene = '';
    (function list(arr) {
      (arr || []).forEach(function (b) {
        if (!b || typeof b !== 'object') return;
        if (b.type === 'h1' || b.type === 'h2') scene = b.text || b.title || scene;
        visit(b, scene);
        (function inner(o) {
          Object.keys(o).forEach(function (k) {
            var v = o[k];
            if (k === 'blocks' && Array.isArray(v)) list(v);
            else if (v && typeof v === 'object') inner(v);
          });
        })(b);
      });
    })(blocks);
  }

  // rows: field_guide_sessions rows. Returns instances per component and
  // anything no component claims.
  function audit(rows) {
    var found = {}, unlisted = {};
    COMPONENTS.forEach(function (c) { found[c.key] = []; });
    var known = COMPONENTS.map(function (c) { return c.cls; }).filter(Boolean);
    function flag(label, num, scene) {
      var u = unlisted[label] || (unlisted[label] = { label: label, count: 0, where: {} });
      u.count++;
      u.where['Session ' + num + (scene ? ', ' + scene : '')] = 1;
    }
    (rows || []).slice().sort(function (a, b) { return a.session_number - b.session_number; }).forEach(function (row) {
      var num = row.session_number;
      walk(row.blocks, function (b, scene) {
        var claimed = false;
        COMPONENTS.forEach(function (c) {
          if (!c.match || !c.match(b)) return;
          found[c.key].push({ session: num, scene: scene, block: b });
          if (c.kind === 'block' || c.kind === 'box') claimed = true;
        });
        if (!claimed) flag(BLOCK_TYPES.indexOf(b.type) < 0 ? 'Unknown block type "' + b.type + '"' : 'Unlisted box category "' + b.category + '"', num, scene);
        (String(b.html || '').match(/scc-fg-[a-z0-9_-]+/g) || []).forEach(function (cls) {
          if (known.indexOf(cls) < 0) flag('Unlisted text style "' + cls + '"', num, scene);
        });
      });
    });
    return { found: found, unlisted: Object.keys(unlisted).map(function (k) { return unlisted[k]; }) };
  }

  root.SccFgLibrary = { COMPONENTS: COMPONENTS, audit: audit };
  if (typeof document === 'undefined') return;

  // ── Screen ──
  var STATUSES = [['unreviewed', 'Not reviewed'], ['approved', 'Approved'], ['needs_work', 'Needs work'], ['retire', 'Retire']];
  var state = null;

  function esc(s) { return sccEsc(s == null ? '' : String(s)); }
  function statusOf(key) { return (state.reviews[key] && state.reviews[key].status) || 'unreviewed'; }
  // The drawing code changed after the DM approved it (see scripts/fg-component-check.mjs).
  function changedSince(key) {
    var r = state.reviews[key], s = state.stamp[key];
    return !!(r && s && r.status === 'approved' && new Date(s.changed) > new Date(r.updated_at));
  }
  function statusName(s) { return (STATUSES.filter(function (x) { return x[0] === s; })[0] || STATUSES[0])[1]; }

  function open() {
    var el = document.getElementById('fgl');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fgl';
      el.className = 'fgl';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Field Guide component library');
      document.body.appendChild(el);
      el.addEventListener('click', onClick);
      el.addEventListener('input', onInput);
    }
    el.hidden = false;
    document.body.classList.add('fgl-open');
    Array.prototype.forEach.call(document.querySelectorAll('.dmh-group.open, .dmh-nav.open'), function (m) { m.classList.remove('open'); });
    el.innerHTML = '<div class="fgl-loading">Loading the component library&#8230;</div>';
    load().then(render).catch(function (err) {
      console.error(err);
      el.innerHTML = '<div class="fgl-loading">Could not load the library. <button type="button" class="fgl-btn" data-act="close">Close</button></div>';
    });
  }

  function close() {
    var el = document.getElementById('fgl');
    if (el) { el.hidden = true; el.innerHTML = ''; }
    document.body.classList.remove('fgl-open');
    var url = new URL(location.href);
    if (url.searchParams.has('components')) { url.searchParams.delete('components'); history.replaceState(null, '', url); }
  }

  // The previews need the same world data the guide draws with.
  function worldReady() {
    return new Promise(function (resolve) {
      var tries = 0;
      (function wait() {
        var ok = Object.keys(SCC_FG_CATEGORY_STYLE).length && window.SPECIES && Object.keys(SCC_PLAYER_PHOTOS).length;
        if (ok || ++tries > 60) return resolve();
        if (tries === 10 && !Object.keys(SCC_FG_CATEGORY_STYLE).length) sccFetchFgCategorySchema();
        if (tries === 20 && !Object.keys(SCC_PLAYER_PHOTOS).length) sccLoadPlayers();
        setTimeout(wait, 200);
      })();
    });
  }

  function load() {
    function rows(r) { if (!Array.isArray(r)) throw new Error(JSON.stringify(r)); return r; }
    return Promise.all([
      sccFetch('field_guide_sessions', '&order=session_number.asc').then(rows),
      sccFetch('field_guide_content_rules', '&status=eq.active&order=category.asc').then(rows),
      sccFetch('fg_component_reviews').then(rows),
      worldReady(),
      fetch('js/fg-component-stamp.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return {}; })
    ]).then(function (res) {
      var reviews = {};
      res[2].forEach(function (r) { reviews[r.component_key] = r; });
      var selected = state ? state.selected : null;
      state = { docs: res[0], rules: res[1], reviews: reviews, result: audit(res[0]), stamp: res[4] || {}, selected: selected, at: 0, query: '' };
    });
  }

  function render() {
    var el = document.getElementById('fgl');
    el.innerHTML = '<header class="fgl-head">'
      + '<h1 class="fgl-title">Field Guide components</h1>'
      + '<button type="button" class="fgl-btn" data-act="close">Back to DM Tools</button>'
      + '</header>'
      + '<div class="fgl-body">'
      + '<nav class="fgl-nav"><input type="search" class="fgl-search" id="fgl-search" placeholder="Find a component" aria-label="Find a component" autocomplete="off"><div id="fgl-list"></div></nav>'
      + '<main class="fgl-main" id="fgl-main"></main>'
      + '</div>';
    renderList();
    renderMain();
  }

  function renderList() {
    var q = state.query.toLowerCase();
    var html = '<button type="button" class="fgl-item fgl-item--audit' + (state.selected ? '' : ' fgl-item--on') + '" data-act="select" data-key="">Audit overview</button>';
    var group = '';
    COMPONENTS.forEach(function (c) {
      if (q && (c.name + ' ' + c.key + ' ' + c.use).toLowerCase().indexOf(q) < 0) return;
      if (c.group !== group) { group = c.group; html += '<h2 class="fgl-group">' + esc(group) + '</h2>'; }
      var n = c.match ? state.result.found[c.key].length : null;
      var s = statusOf(c.key);
      html += '<button type="button" class="fgl-item' + (state.selected === c.key ? ' fgl-item--on' : '') + '" data-act="select" data-key="' + c.key + '">'
        + '<span class="fgl-dot fgl-dot--' + s + '" title="' + statusName(s) + '"></span>'
        + '<span class="fgl-item-name">' + esc(c.name) + (changedSince(c.key) ? ' <span class="fgl-muted">(changed)</span>' : '') + '</span>'
        + '<span class="fgl-count">' + (n === null ? '' : n) + '</span></button>';
    });
    document.getElementById('fgl-list').innerHTML = html;
  }

  function chips(list, empty) {
    if (!list.length) return '<p class="fgl-muted">' + empty + '</p>';
    return '<div class="fgl-chips">' + list.map(function (c) {
      return '<button type="button" class="fgl-btn" data-act="select" data-key="' + c.key + '">' + esc(c.name) + '</button>';
    }).join('') + '</div>';
  }

  function renderOverview() {
    var r = state.result;
    var unused = COMPONENTS.filter(function (c) { return c.match && !c.hidden && !r.found[c.key].length; });
    function withStatus(s) { return COMPONENTS.filter(function (c) { return statusOf(c.key) === s; }); }
    var approved = withStatus('approved').length;
    return '<h2 class="fgl-h2">Audit overview</h2>'
      + '<p>' + COMPONENTS.length + ' components across ' + state.docs.length + ' session guides. ' + approved + ' approved, ' + (COMPONENTS.length - approved) + ' still open.</p>'
      + '<h3 class="fgl-h3">Used in a guide but missing from this library</h3>'
      + (r.unlisted.length ? '<ul>' + r.unlisted.map(function (u) {
          return '<li><strong>' + esc(u.label) + '</strong>, ' + u.count + ' time(s): ' + esc(Object.keys(u.where).slice(0, 5).join('; ')) + '</li>';
        }).join('') + '</ul>' : '<p class="fgl-muted">Nothing. Every block, box and text style in the guides is listed.</p>')
      + '<h3 class="fgl-h3">Changed since you approved it</h3>' + chips(COMPONENTS.filter(function (c) { return changedSince(c.key); }), 'Nothing.')
      + '<h3 class="fgl-h3">Needs work</h3>' + chips(withStatus('needs_work'), 'Nothing marked.')
      + '<h3 class="fgl-h3">Marked to retire</h3>' + chips(withStatus('retire'), 'Nothing marked.')
      + '<h3 class="fgl-h3">Not used in any guide</h3>' + chips(unused, 'Everything listed is in use.');
  }

  function renderMain() {
    var main = document.getElementById('fgl-main');
    var c = COMPONENTS.filter(function (x) { return x.key === state.selected; })[0];
    if (!c) { main.innerHTML = renderOverview(); return; }
    var list = c.match ? state.result.found[c.key] : [];
    var per = {};
    list.forEach(function (i) { per[i.session] = (per[i.session] || 0) + 1; });
    var review = state.reviews[c.key] || {};
    var rules = c.terms ? state.rules.filter(function (r) { return c.terms.test(r.rule_title + ' ' + r.rule_text); }) : [];
    var fields = {};
    list.forEach(function (i) { Object.keys(i.block).forEach(function (k) { fields[k] = 1; }); });

    var preview;
    if (c.kind === 'page') preview = '<p class="fgl-muted">Part of the guide page itself, so there is no stored example. Open the Field Guide to see it.</p>';
    else if (c.hidden) preview = '<p class="fgl-muted">The guide never draws this.</p>';
    else if (!list.length) preview = '<p class="fgl-muted">Not used in any session yet, so there is no example to show.</p>';
    else preview = '<div class="fgl-pager">'
      + '<button type="button" class="fgl-btn" data-act="prev" aria-label="Previous example">&#8249;</button>'
      + '<span id="fgl-where"></span>'
      + '<button type="button" class="fgl-btn" data-act="next" aria-label="Next example">&#8250;</button>'
      + '</div>'
      + '<div class="fgl-preview scc-fg-doc" inert><div class="scc-fg-doc-inner" id="fgl-example"></div></div>';

    main.innerHTML = '<h2 class="fgl-h2">' + esc(c.name) + '</h2>'
      + '<p>' + esc(c.use) + '</p>'
      + (changedSince(c.key) ? '<p><strong>Changed since you approved it.</strong> Press Approved again if it still looks right.</p>' : '')
      + (c.match ? '<p class="fgl-muted">' + (list.length ? list.length + ' in the guides: ' + Object.keys(per).map(function (s) { return 'Session ' + s + ' (' + per[s] + ')'; }).join(', ') : 'Not used.') + '</p>' : '')
      + preview
      + '<section class="fgl-review"><h3 class="fgl-h3">Your review</h3><div class="fgl-chips">'
      + STATUSES.map(function (s) {
          return '<button type="button" class="fgl-status' + (statusOf(c.key) === s[0] ? ' fgl-status--on' : '') + '" aria-pressed="' + (statusOf(c.key) === s[0]) + '" data-act="status" data-status="' + s[0] + '"><span class="fgl-dot fgl-dot--' + s[0] + '"></span>' + s[1] + '</button>';
        }).join('')
      + '</div><textarea id="fgl-notes" rows="3" aria-label="Notes" placeholder="Notes: what to change, when to use it">' + esc(review.notes) + '</textarea>'
      + '<div class="fgl-chips"><button type="button" class="fgl-btn" data-act="save-notes">Save notes</button><span id="fgl-saved" class="fgl-muted" role="status"></span></div></section>'
      + '<h3 class="fgl-h3">Writing rules</h3>'
      + (rules.length ? rules.map(function (r) { return '<details class="fgl-rule"><summary>' + esc(r.rule_title) + '</summary><p>' + esc(r.rule_text) + '</p></details>'; }).join('') : '<p class="fgl-muted">' + (state.rules.length ? 'No rule names this component.' : 'The writing rules are not readable from this page yet.') + '</p>')
      + (c.match ? '<details class="fgl-rule"><summary>Technical details</summary><p>Key: ' + esc(c.key) + '. Kind: ' + esc(c.kind) + '.' + (c.cls ? ' CSS class: ' + esc(c.cls) + '.' : '') + ' Fields seen: ' + esc(Object.keys(fields).sort().join(', ') || 'none') + '.</p></details>' : '');
    if (list.length && !c.hidden) showExample();
  }

  function showExample() {
    var list = state.result.found[state.selected];
    var i = list[state.at];
    document.getElementById('fgl-where').textContent = (state.at + 1) + ' of ' + list.length + ' · Session ' + i.session + (i.scene ? ' · ' + i.scene : '');
    var target = document.getElementById('fgl-example');
    // Draw as that session, so anything read from the session's own guide resolves.
    var wasNum = sccFgActiveSessionNum, hadDoc = SCC_FG_DOC_CACHE[i.session];
    window.sccFgActiveSessionNum = function () { return i.session; };
    if (!hadDoc) SCC_FG_DOC_CACHE[i.session] = state.docs.filter(function (d) { return d.session_number === i.session; })[0];
    try {
      SCC_FG_LINK_SEEN = {};
      var block = JSON.parse(JSON.stringify(i.block));
      // The lock would hide the thing being looked at, except on the lock's own page.
      if (state.selected !== 'gate') delete block.gate;
      target.innerHTML = sccFgRenderBlock(block, 0);
    } catch (err) {
      console.error(err);
      target.innerHTML = '<p class="fgl-muted">This example could not be drawn: ' + esc(err.message) + '</p>';
    } finally {
      window.sccFgActiveSessionNum = wasNum;
      if (!hadDoc) delete SCC_FG_DOC_CACHE[i.session];
    }
  }

  function save(changes, message) {
    var key = state.selected;
    var row = Object.assign({ component_key: key, status: statusOf(key), notes: (state.reviews[key] || {}).notes || '' }, changes);
    // The date is when the verdict was given; saving a note keeps it.
    row.updated_at = changes.status || !state.reviews[key] ? new Date().toISOString() : state.reviews[key].updated_at;
    sccPost('fg_component_reviews', row).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      state.reviews[key] = row;
      renderList();
      if (state.selected !== key) return;
      Array.prototype.forEach.call(document.querySelectorAll('.fgl-status'), function (b) {
        var on = b.getAttribute('data-status') === row.status;
        b.classList.toggle('fgl-status--on', on);
        b.setAttribute('aria-pressed', on);
      });
      document.getElementById('fgl-saved').textContent = message;
    }).catch(function () {
      showDMToast('Could not save. Try again.', 'error');
    });
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'close') return close();
    if (act === 'select') {
      state.selected = b.getAttribute('data-key') || null;
      state.at = 0;
      renderList();
      renderMain();
      var main = document.getElementById('fgl-main');
      main.scrollTop = 0;
      if (window.matchMedia('(max-width: 700px)').matches) main.scrollIntoView();
      return;
    }
    if (act === 'prev' || act === 'next') {
      var n = state.result.found[state.selected].length;
      state.at = (state.at + (act === 'next' ? 1 : n - 1)) % n;
      return showExample();
    }
    var notes = document.getElementById('fgl-notes').value;
    if (act === 'status') return save({ status: b.getAttribute('data-status'), notes: notes }, 'Saved.');
    if (act === 'save-notes') return save({ notes: notes }, 'Saved.');
  }

  function onInput(e) {
    if (e.target.id !== 'fgl-search') return;
    state.query = e.target.value;
    renderList();
  }

  root.SccFgLibrary.open = open;
  root.SccFgLibrary.close = close;

  // Keys typed here must not drive the guide underneath ("/" opens its board).
  window.addEventListener('keydown', function (e) {
    var el = document.getElementById('fgl');
    if (!el || el.hidden) return;
    e.stopPropagation();
    if (e.key === 'Escape') close();
  }, true);

  if (new URLSearchParams(location.search).has('components')) {
    var start = function () {
      var app = document.getElementById('dm-app');
      // Wait for the sign-in gate.
      if (!app || getComputedStyle(app).display === 'none') return setTimeout(start, 300);
      open();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})(typeof window !== 'undefined' ? window : globalThis);
