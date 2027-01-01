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
    // Largest text first, by desktop size in the guide.
    { key: 'h2_banner', name: 'Scene banner', group: 'Headings and text', kind: 'block', match: type('h2', has('banner')), use: 'Scene heading over a wide picture, for a major change of scene.' },
    { key: 'h2', name: 'Scene heading', group: 'Headings and text', kind: 'block', match: type('h2', function (b) { return !b.banner && !(b.featured || []).length; }), use: 'A scene inside a section.' },
    { key: 'h2_featured', name: 'Scene heading with portraits', group: 'Headings and text', kind: 'block', match: type('h2', function (b) { return !b.banner && (b.featured || []).length > 0; }), use: 'Scene heading with the people or places in it pictured beside it.' },
    { key: 'h1', name: 'Section heading', group: 'Headings and text', kind: 'block', match: type('h1', function (b) { return !b.quest_id; }), use: 'A chapter of the guide. It holds scenes.' },
    { key: 'h3', name: 'Subheading', group: 'Headings and text', kind: 'block', match: type('h3'), use: 'A smaller title inside a scene.' },
    { key: 'h1_quest', name: 'Quest heading', group: 'Headings and text', kind: 'block', match: type('h1', function (b) { return !!b.quest_id; }), use: 'Section heading tied to a quest. Adds the quest badge and gold banding until the next section heading.' },
    { key: 'p', name: 'Paragraph', group: 'Headings and text', kind: 'block', match: type('p', function (b) { return b.category !== 'staging'; }), use: 'Plain guide text. Skill checks are usually written as paragraphs.' },
    { key: 'staging', name: 'Staging cue', group: 'Headings and text', kind: 'block', match: type('p', function (b) { return b.category === 'staging'; }), use: 'A pinned cue about where people are or what to set up.' },
    { key: 'list', name: 'List', group: 'Headings and text', kind: 'block', match: type('list'), use: 'Bulleted or numbered list.' },
    { key: 'italic', name: 'Italic note', group: 'Headings and text', kind: 'block', match: type('italic'), use: 'A muted italic line.' },
    { key: 'table', name: 'Table', group: 'Headings and text', kind: 'block', match: function (b) { return b.type === 'table' || !!b.table; }, use: 'Rows and columns. Can also sit inside a box.' },
    { key: 'footer', name: 'Footer', group: 'Headings and text', kind: 'block', match: type('footer'), use: 'Closing line. Always drawn at the end of the guide.' },
    { key: 'header_data', name: 'Old title block (hidden)', group: 'Headings and text', kind: 'block', match: function (b) { return ['title', 'subtitle', 'tagline', 'meta'].indexOf(b.type) >= 0; }, use: 'Title, subtitle, tagline and meta are kept in the data but never shown.', hidden: true },

    // ── Boxes ──
    { key: 'read_aloud', name: 'Read Aloud', group: 'Boxes', kind: 'box', match: box('read_aloud'), use: 'Narration you read to the players word for word.', terms: /read[_ ]aloud/i },
    { key: 'spoken_dialogue', name: 'Spoken Dialogue', group: 'Boxes', kind: 'box', match: box('spoken_dialogue'), use: 'An NPC speaking. A large portrait overlaps a card with race, pronouns, name, voice and manner chips. The speaker is pictured once. A shopkeeper gets an Open Shop button.', terms: /spoken[_ ]dialogue/i },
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
    { key: 'scenario_cards', name: 'Scenario cards', group: 'Interactive', kind: 'box', match: box('scenario_cards'), use: 'Tabs for each path the players can take, each with its own content and decision. On desktop and phone a set nested in a card opens as an accordion under its tab in one side menu; click the open tab to fold it. Opened choices sit on a darker panel. A locked tab shows a lock, and a tab can carry a short red condition. However deep the sets nest, there is one Add time button: it names the choice you have open, adds to the clock each time you use it, and shows the running total with an undo. A choice that opens straight into more choices shows no heading of its own: there is one title, with its status on the same row. On phones the current choice is one bar with a Change button that reads Cancel while its menu is open below. Every section starts shut; a row with an arrow only opens or closes, a row without one picks, and "Read: name" opens that section\'s own page. A set with only one choice adds no level to the menu, and a bar with nothing to choose has no Change button. Under the current choice, the bar lists what is showing inside it, one line each, stepped in per level with an elbow arrow from its parent, and stays pinned while you read. A card\'s red condition sits under its name, never beside it. The desktop side menu and the phone list share one row style and arrow. In the menu gold marks only what was tapped.', terms: /scenario_cards/i },
    { key: 'question_panel', name: 'Common Questions', group: 'Interactive', kind: 'box', match: box('question_panel'), use: 'A panel of "If asked" questions in underlined topic tabs, titled by who to ask. Each question has its done circle at the far right. On desktop the search sits at the far right of the picture\'s row. A shopkeeper\'s panel has an Open Shop button.', terms: /question_panel|question panel|common questions/i },
    { key: 'question_ref', name: 'Question reference', group: 'Interactive', kind: 'box', match: box('question_ref'), use: 'Shows chosen questions from a Common Questions panel where their clue is found, each with its done circle at the far right.' },
    { key: 'quest_beats', name: 'Quest tracker', group: 'Interactive', kind: 'box', match: box('quest_beats'), use: 'Live quest beat status you can tick off. On phones the quest picture sits beside its title and status, with the summary full width below.', terms: /quest_beats/i },
    { key: 'combat_outcomes', name: 'Combat outcomes', group: 'Interactive', kind: 'box', match: box('combat_outcomes'), use: 'How a fight ended. Clicking a row logs it.', terms: /combat_outcomes/i },
    { key: 'combat_start', name: 'Start Combat card', group: 'Interactive', kind: 'box', match: box('combat_start'), use: 'Opens a saved fight.', terms: /start combat|combat_start|combat_encounter_id/i },
    { key: 'interrogation', name: 'Accuse or convince', group: 'Interactive', kind: 'box', match: box('interrogation'), use: 'Proofs, a progress bar and live responses for confronting an NPC.' },
    { key: 'scene_cast', name: 'Scene cast', group: 'Interactive', kind: 'box', match: box('scene_cast'), use: 'Quick glance at who matters right now.' },
    { key: 'take_items', name: 'Take and return items', group: 'Interactive', kind: 'box', match: box('take_items'), use: 'A button that takes every copy of one item off the player sheets, with an undo. A second box in return mode hands exactly those back where the party finds them.' },
    { key: 'jump_bar', name: 'Jump bar', group: 'Interactive', kind: 'box', match: box('jump_bar'), use: 'A row of gold buttons at the top or end of a scene that jump to the other places the DM needs, such as the case file or a question list.', terms: /jump.bar|jump_bar/i },
    { key: 'coin_charge', name: 'Take coins', group: 'Interactive', kind: 'box', match: box('coin_charge'), use: 'A button that takes a toll or a fee from the players you pick, with the amount and coin set on the spot. Players who ride free start switched off. Each payment is listed with a way to give it back.' },
    { key: 'wanderkeep_report', name: 'Wanderkeep report', group: 'Interactive', kind: 'box', match: box('wanderkeep_report'), use: 'Pay prompt for reporting to a town keeper.' },

    // ── Add-ons on any block ──
    { key: 'skill_check', name: 'Skill check', group: 'Add-ons', kind: 'addon', match: htmlHas(/&#127922;|&#x1F3B2;|\uD83C\uDFB2/i), use: 'A die line with the check and DC, then Pass and Fail, side by side on desktop.', terms: /DC check/i },
    { key: 'featured', name: 'Faces by names', group: 'Add-ons', kind: 'addon', match: function (b) { return b.type === 'box' && /\[\[(?!block:)[a-z_]+:/.test(b.html || ''); }, use: 'A small face beside a name, the first time it appears in a box. No portrait rows. Player characters never get one, and a dialogue speaker is pictured only in the header.', terms: /featured array/i },
    { key: 'tone', name: 'Voice and tone chips', group: 'Add-ons', kind: 'addon', match: has('tone_glance'), use: 'How to play an NPC line, inside the speaker card: a pitch, speed and volume line, with manner chips beside it. Press the voice line for the full note. A line with no tone of its own shows the speaker\'s usual voice and manner.', terms: /tone_glance|\[Voice/i },
    { key: 'collapsed', name: 'Collapsed box', group: 'Add-ons', kind: 'addon', match: has('collapsed'), use: 'A header row that opens on tap, for rarely used content.' },
    { key: 'linked', name: 'Linked boxes', group: 'Add-ons', kind: 'addon', match: has('link'), use: 'The same moment placed in more than one spot. Marking one Completed or Skipped marks every copy.' },
    { key: 'gate', name: 'Only-if lock', group: 'Add-ons', kind: 'addon', match: has('gate'), use: 'Content locked until you answer a question about what happened.', terms: /only-if|gate/i },
    { key: 'ticks', name: 'Tick list', group: 'Add-ons', kind: 'addon', match: has('ticks'), use: 'Count points earned, with what to read at each total.' },
    { key: 'loot_table', name: 'Loot list', group: 'Add-ons', kind: 'addon', match: has('loot_table'), use: 'Found items and coin to hand out to characters. When the guide says who gets an item, that character is already picked.', terms: /loot_table/i },
    { key: 'quick_attach', name: 'Companion attach button', group: 'Add-ons', kind: 'addon', match: has('quick_attach'), use: 'One tap to give a character a companion.' },
    { key: 'combat_button', name: 'Box with Start Combat', group: 'Add-ons', kind: 'addon', match: function (b) { return b.category !== 'combat_start' && !!b.combat_encounter_id; }, use: 'A box that also opens a saved fight.' },

    // ── Inline text styles ──
    { key: 'doc_paper', name: 'Document paper', group: 'Inline styles', kind: 'text', cls: 'scc-fg-doc-paper', match: htmlHas(/scc-fg-doc-paper/), use: 'The exact words written on a letter, note or card, shown as one sheet of paper inside Read Aloud.', terms: /document|paper|letter/i },
    { key: 'stage_direction', name: 'Stage direction', group: 'Inline styles', kind: 'text', cls: 'scc-fg-stage-direction', match: htmlHas(/scc-fg-stage-direction/), use: 'What is happening right now, inside a quote or narration.', terms: /stage.direction/i },
    { key: 'aside', name: 'DM aside', group: 'Inline styles', kind: 'text', cls: 'scc-fg-aside', match: htmlHas(/scc-fg-aside/), use: 'A DM-only remark inside another box.' },
    { key: 'entity_link', name: 'Entity link', group: 'Inline styles', kind: 'text', match: htmlHas(/\[\[(?!block:)[a-z_]+:/), use: 'A named person, place or thing that opens its card.', terms: /wiki-linked|Entity links/i },
    { key: 'block_link', name: 'Jump link', group: 'Inline styles', kind: 'text', match: htmlHas(/\[\[block:/), use: 'Jumps to another spot in the guide.', terms: /Cross-reference/i },

    // ── Page controls (not stored in the guide) ──
    { key: 'recap', name: 'Session Recap opening', group: 'Page controls', kind: 'page', use: 'Top of every guide: location, recap to read and DM notes. Built from the session record.' },
    { key: 'time_bar', name: 'Time of day bar', group: 'Page controls', kind: 'page', use: 'Pinned in-world time and weather.' },
    { key: 'section_strip', name: 'Current scene strip', group: 'Page controls', kind: 'page', use: 'Pinned black bar naming the scene you are in. The gold act label opens the scenes overview; the gold scene name jumps to the top of that scene. The scene banner fades in at the far right.' },
    { key: 'scene_board', name: 'Scene board', group: 'Page controls', kind: 'page', use: 'Picture tiles for finding any scene. Tapping a tile with things inside opens them, led by Start of scene; a tile with nothing inside jumps there. Opens with "/". It slides in from the right, a third of the screen on desktop and all of it on phones, with a gold heading over each group and an arrow on each tile that opens.' },
    { key: 'back_pill', name: 'Back button after a jump', group: 'Page controls', kind: 'page', use: 'Gold button in the pinned scene bar after any jump in the guide. It stays until you use it or close it.' },
    { key: 'image_view', name: 'Full screen picture', group: 'Page controls', kind: 'page', use: 'Opens when you click a portrait.' },
    { key: 'mark_done', name: 'Status menu', group: 'Page controls', kind: 'page', use: 'Mark a box, card or question as done.', terms: /mark-completed|status storage/i }
  ];

  // Stand-ins for components no guide uses yet, so every one can be seen whole.
  var SAMPLES = {
    jump_bar: { type: 'box', category: 'jump_bar', links: [{ to: 'sample', label: 'Case File' }, { to: 'sample', label: 'Question the clerk' }] },
    coin_charge: { type: 'box', category: 'coin_charge', id: 'sample-toll', label: 'The road toll', html: '<p>A few coppers to pass.</p>', amount: 3, unit: 'cp' },
    h2_featured: { type: 'h2', text: 'Meeting at the Bridge', borrowPortraits: true },
    table: { type: 'table', headerRow: ['Roll', 'What happens'], rows: [['1 to 9', 'The road is quiet.'], ['10 to 20', 'A cart has lost a wheel.']] },
    if_they_ask: { type: 'box', category: 'if_they_ask', label: 'If they ask about the toll', html: 'The clerk says it was raised last spring. They do not know who signed it.' },
    comedy_inline: { type: 'box', category: 'comedy', inline: true, label: 'Gag', html: 'The goose will not move until somebody apologizes to it.' },
    loot_shop: { type: 'box', category: 'loot_shop', subtype: 'general', label: 'The Corner Stall', html: 'Rope, lamp oil and day old buns.', table: { headerRow: ['Item', 'Price'], rows: [['Rope (50 ft)', '1 gp'], ['Lamp oil', '1 sp']] } },
    player_decision: { type: 'box', category: 'player_decision', label: 'Help or walk on?', html: 'Stop and help the carter, or keep moving before dark.' },
    wanderkeep_report: { type: 'box', category: 'wanderkeep_report', keeper: 'The town keeper', deed: 'Cleared the road of bandits' },
    ticks: { type: 'box', category: 'dm_only', label: 'Trust with the ferry family', html: 'Tick each one the party earns.', ticks: ['Paid the fare', 'Asked about the daughter', 'Kept the secret'], tick_reads: ['Polite and cold.', 'They warm up.', 'They offer a meal.', 'They tell everything.'] }
  };

  // How the page is laid out: uses in order of importance, each container with
  // the ones related to it underneath. Anything not named here lands in "Other".
  var TREE = [
    ['Scenes and sections', 'A section holds scenes. A scene can have subheadings.', [['h1', ['h1_quest', ['h2', ['h2_banner', 'h2_featured', 'h3']]]]]],
    ['Read out loud', 'What the players hear.', [['read_aloud', ['doc_paper']], ['spoken_dialogue', ['tone', 'stage_direction']], ['comedy', ['comedy_inline']]]],
    ['Players act', 'Choices, rolls and fights.', [['scenario_cards', ['player_decision', 'gate']], ['skill_check', ['ticks']], ['interrogation', []], ['combat_start', ['combat_button', 'combat_outcomes']]]],
    ['For your eyes only', 'Warnings and rulings.', [['dont_blow_this', []], ['dm_only', ['background', 'why_this_works', 'if_they_ask', 'aside']], ['gigglegloom_effect', []]]],
    ['Questions and lookups', 'Answers you need quickly.', [['question_panel', ['question_ref']], ['scene_cast', []], ['entity_link', ['block_link', 'jump_bar']]]],
    ['Rewards and tracking', 'What the party earns.', [['quest_beats', []], ['loot_table', ['loot_shop', 'take_items', 'coin_charge', 'wanderkeep_report']], ['quick_attach', []]]],
    ['Plain text', 'Everything that needs no box.', [['p', ['staging', 'italic', 'list', 'table', 'footer']]]],
    ['Extras on any box', 'Add-ons that are not containers themselves.', [['featured', []], ['collapsed', []]]]
  ];

  // Text styles of the guide: [name, component to sample, element inside it].
  // Sizes are read from the drawn example, so they follow the guide's styles.
  // The guide's text styles: [token in css/tokens.css (--fg-type-*), name,
  // where it is used, heading font].
  var TYPE = [
    ['section', 'Section heading', 'Section headings', true],
    ['scene', 'Scene heading', 'Scene headings', true],
    ['sub', 'Subheading', 'Subheadings', true],
    ['minor', 'Minor heading', 'Card group names, the initial on a missing portrait', true],
    ['card', 'Card title', 'Card and quest titles, the clock', true],
    ['title', 'Box title', 'The title on a box, check titles', false],
    ['lead', 'Large text', 'DM asides, decision titles', false],
    ['text', 'Read text', 'Read aloud, spoken lines, comedy', false],
    ['body', 'Body', 'Card text and lists', false],
    ['small', 'Small', 'Paragraphs, buttons and tabs', false],
    ['label', 'Label', 'Captions, hints and footers', false],
    ['tag', 'Tag', 'Box tags and chips', false]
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

  root.SccFgLibrary = { COMPONENTS: COMPONENTS, TREE: TREE, audit: audit };
  if (typeof document === 'undefined') return;

  // ── Screen ──
  var STATUSES = [['unreviewed', 'Not decided'], ['approved', 'Keep'], ['needs_work', 'Change'], ['retire', 'Remove']];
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
      state = { docs: res[0], rules: res[1], reviews: reviews, result: audit(res[0]), stamp: res[4] || {}, selected: selected, at: 0, query: '', filter: '' };
    });
  }

  function find(key) { return COMPONENTS.filter(function (x) { return x.key === key; })[0]; }
  function listed(c) { return !c.hidden && c.kind !== 'page'; }
  function times(n) { return n === 1 ? 'Used once' : 'Used ' + n + ' times'; }

  function render() {
    var el = document.getElementById('fgl');
    el.innerHTML = '<header class="fgl-head">'
      + '<div><h1 class="fgl-title">Field Guide building blocks</h1>'
      + '<p class="fgl-muted">Every part your guides are built from, shown whole, as it looks in a guide. Keep, Change and Remove only note what you think.</p></div>'
      + '<button type="button" class="fgl-btn" data-act="close">Close</button>'
      + '</header>'
      + '<main class="fgl-main" id="fgl-main"></main>';
    renderMain();
  }

  function progress() {
    var live = COMPONENTS.filter(listed);
    return live.filter(function (c) { return statusOf(c.key) !== 'unreviewed'; }).length + ' of ' + live.length + ' decided';
  }
  function verdicts(key) {
    return '<div class="fgl-verdicts" role="group" aria-label="Your decision">' + STATUSES.slice(1).map(function (s) {
      var on = statusOf(key) === s[0];
      return '<button type="button" class="fgl-status fgl-status--' + s[0] + (on ? ' fgl-status--on' : '') + '" aria-pressed="' + on + '" data-act="status" data-key="' + key + '" data-status="' + s[0] + '">' + s[1] + '</button>';
    }).join('') + '</div>';
  }

  // The example to show: a typical-length one, so it is complete but not huge.
  // The big card sets and panels use a shorter one.
  function example(key) {
    var list = state.result.found[key];
    if (!list.length) return sample(key);
    // Skip examples that would hide the thing being shown.
    var clear = list.filter(function (i) {
      var b = i.block;
      if (key !== 'collapsed' && b.collapsed) return false;
      if (key === 'tone') return b.category === 'spoken_dialogue';
      if (key === 'p') return !/&#127922;|&#x1F3B2;|\uD83C\uDFB2/i.test(b.html || '');
      return true;
    });
    var sized = (clear.length ? clear : list).slice().sort(function (a, b) { return JSON.stringify(a.block).length - JSON.stringify(b.block).length; });
    var share = key === 'scenario_cards' || key === 'question_panel' ? 0.15 : 0.5;
    return sized[Math.floor((sized.length - 1) * share)];
  }

  function sample(key) {
    if (!SAMPLES[key] || !state.docs.length) return null;
    var block = JSON.parse(JSON.stringify(SAMPLES[key]));
    if (block.borrowPortraits) {
      var with2 = state.result.found.featured.filter(function (i) { return (i.block.featured || []).length > 1; })[0];
      block.featured = with2 ? with2.block.featured.slice(0, 2) : [];
    }
    return { block: block, session: state.docs[0].session_number, scene: '' };
  }

  function entry(c) {
    var n = state.result.found[c.key].length;
    return '<section class="fgl-entry" data-card="' + c.key + '"><div class="fgl-entry-head"><div class="fgl-entry-title">'
      + '<h4>' + esc(c.name) + '</h4><span class="fgl-muted">' + esc(c.use) + ' '
      + (n ? 'Used ' + (n === 1 ? 'once' : n + ' times') : 'Not used in a guide yet, so this is a sample') + '.'
      + (changedSince(c.key) ? ' Changed since you said Keep.' : '') + '</span></div>'
      + (n > 1 ? '<button type="button" class="fgl-btn" data-act="select" data-key="' + c.key + '">More examples</button>' : '')
      + verdicts(c.key) + '</div>'
      + '<div class="fgl-preview fgl-stage scc-fg-doc" inert><div class="scc-fg-doc-inner" data-draw="' + c.key + '"></div></div></section>';
  }

  function renderGallery() {
    var q = state.query.toLowerCase(), shown = 0, placed = {};
    function wanted(c) {
      if (q && (c.name + ' ' + c.use).toLowerCase().indexOf(q) < 0) return false;
      return !state.filter || statusOf(c.key) === state.filter;
    }
    // A node is a component key, or [key, its children].
    function place(n) { if (typeof n === 'string') { placed[n] = 1; return; } placed[n[0]] = 1; n[1].forEach(place); }
    // A component is followed by the ones related to it.
    function entries(n) {
      var key = typeof n === 'string' ? n : n[0], c = find(key);
      var kids = (typeof n === 'string' ? [] : n[1]).map(entries).join('');
      return (wanted(c) ? entry(c) : '') + kids;
    }
    TREE.forEach(function (t) { t[2].forEach(place); });
    var other = COMPONENTS.filter(function (c) { return listed(c) && !placed[c.key]; }).map(function (c) { return [c.key, []]; });
    var html = '<div class="fgl-tools"><input type="search" class="fgl-search" id="fgl-search" placeholder="Search" aria-label="Search" autocomplete="off" value="' + esc(state.query) + '">'
      + '<div class="fgl-chips" role="group" aria-label="Show">'
      + [['', 'All'], ['unreviewed', 'Not decided'], ['approved', 'Keep'], ['needs_work', 'Change'], ['retire', 'Remove']].map(function (f) {
          return '<button type="button" class="fgl-status' + (state.filter === f[0] ? ' fgl-status--on' : '') + '" data-act="filter" data-status="' + f[0] + '">' + f[1] + '</button>';
        }).join('')
      + '</div><strong id="fgl-progress">' + progress() + '</strong></div>';
    if (!q && !state.filter) html += '<h2 class="fgl-h2" data-fgl-tab="Text sizes">1. Text sizes</h2><p class="fgl-muted">The 12 text sizes every guide uses, largest first. Changing one changes it everywhere in the guide.</p><div class="fgl-type" id="fgl-type"></div><h2 class="fgl-h2">2. Components</h2>';
    TREE.concat(other.length ? [['Other', 'Not sorted yet.', other]] : []).forEach(function (t) {
      var body = '';
      t[2].forEach(function (g) {
        var family = entries(g);
        if (!family) return;
        shown++;
        body += family;
      });
      if (body) html += '<h3 class="fgl-h3" data-fgl-tab="' + esc(t[0].replace(' on any box', '')) + '">' + esc(t[0]) + ' <span class="fgl-muted fgl-sub">' + esc(t[1]) + '</span></h3>' + body;
    });
    if (!shown) html += '<p class="fgl-muted">Nothing matches.</p>';
    if (state.result.unlisted.length) html += '<h3 class="fgl-h3">Missing from this page</h3><p>' + state.result.unlisted.map(function (u) { return esc(u.label); }).join(', ') + '</p>';
    return html;
  }

  // Category tabs, pinned at the top of the list, built from the headings shown.
  function renderTabs(main) {
    var heads = main.querySelectorAll('[data-fgl-tab]');
    if (heads.length < 2) return;
    var bar = document.createElement('nav');
    bar.className = 'fgl-tabs';
    bar.setAttribute('aria-label', 'Jump to a category');
    Array.prototype.forEach.call(heads, function (h, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fgl-tab';
      b.textContent = h.getAttribute('data-fgl-tab');
      b.addEventListener('click', function () {
        main.scrollTo({ top: main.scrollTop + h.getBoundingClientRect().top - main.getBoundingClientRect().top - bar.offsetHeight - 8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      bar.appendChild(b);
    });
    main.insertBefore(bar, main.querySelector('.fgl-tools').nextSibling);
    main.onscroll = function () { markTab(main); };
    markTab(main);
  }
  // Gold underline on the category at the top of the screen.
  function markTab(main) {
    var bar = main.querySelector('.fgl-tabs');
    if (!bar) return;
    var line = main.getBoundingClientRect().top + bar.offsetHeight + 40, on = 0;
    Array.prototype.forEach.call(main.querySelectorAll('[data-fgl-tab]'), function (h, i) { if (h.getBoundingClientRect().top <= line) on = i; });
    if (main.scrollTop + main.clientHeight >= main.scrollHeight - 4) on = bar.children.length - 1;
    Array.prototype.forEach.call(bar.children, function (b, i) {
      var is = i === on;
      if (is && !b.classList.contains('fgl-tab--on')) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2 });
      b.classList.toggle('fgl-tab--on', is);
      if (is) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  function renderType() {
    var box = document.getElementById('fgl-type');
    if (!box) return;
    box.innerHTML = '';
    TYPE.forEach(function (t) {
      var line = document.createElement('div');
      line.className = 'fgl-type-row';
      line.innerHTML = '<span class="fgl-type-sample' + (t[3] ? ' fgl-type-sample--head' : '') + '">' + esc(t[1]) + '</span><span class="fgl-muted fgl-type-use">' + esc(t[2]) + '</span><span class="fgl-muted"></span>';
      line.firstChild.style.fontSize = 'var(--fg-type-' + t[0] + ')';
      box.appendChild(line);
      line.lastChild.textContent = Math.round(parseFloat(getComputedStyle(line.firstChild).fontSize)) + ' px';
    });
  }

  function renderMain() {
    var main = document.getElementById('fgl-main');
    var c = find(state.selected);
    main.onscroll = null;
    if (!c) {
      main.innerHTML = renderGallery();
      renderType();
      renderTabs(main);
      Array.prototype.forEach.call(main.querySelectorAll('[data-draw]'), function (t) {
        var key = t.getAttribute('data-draw'), shownExample = example(key);
        if (shownExample) draw(t, shownExample, key);
      });
      return;
    }
    var list = state.result.found[c.key];
    var review = state.reviews[c.key] || {};
    var rules = c.terms ? state.rules.filter(function (r) { return c.terms.test(r.rule_title + ' ' + r.rule_text); }) : [];
    main.innerHTML = '<div class="fgl-detail">'
      + '<button type="button" class="fgl-btn" data-act="select" data-key="">&#8249; All building blocks</button>'
      + '<h2 class="fgl-h2">' + esc(c.name) + '</h2>'
      + '<p>' + esc(c.use) + ' <span class="fgl-muted">' + times(list.length) + '.</span></p>'
      + (changedSince(c.key) ? '<p><strong>Changed since you said Keep.</strong> Press Keep again if it still looks right.</p>' : '')
      + '<div class="fgl-preview scc-fg-doc" inert><div class="scc-fg-doc-inner" id="fgl-example"></div></div>'
      + '<div class="fgl-pager">'
      + '<button type="button" class="fgl-btn" data-act="prev" aria-label="Previous example">&#8249;</button>'
      + '<span id="fgl-where" class="fgl-muted"></span>'
      + '<button type="button" class="fgl-btn" data-act="next" aria-label="Next example">&#8250;</button>'
      + '</div>'
      + '<section><h3 class="fgl-h3">What should happen to it?</h3>' + verdicts(c.key)
      + '<div class="fgl-review"><textarea id="fgl-notes" rows="2" aria-label="Notes" placeholder="If it needs changing, what should be different?">' + esc(review.notes) + '</textarea></div>'
      + '<div class="fgl-chips"><button type="button" class="fgl-btn" data-act="save-notes">Save note</button><span id="fgl-saved" class="fgl-muted" role="status"></span></div></section>'
      + (rules.length ? '<h3 class="fgl-h3">Writing rules</h3>' + rules.map(function (r) { return '<details class="fgl-rule"><summary>' + esc(r.rule_title) + '</summary><p>' + esc(r.rule_text) + '</p></details>'; }).join('') : '')
      + '</div>';
    showExample();
  }

  // Draw one stored block with the guide's renderer, as its own session.
  function draw(target, i, key) {
    var wasNum = sccFgActiveSessionNum, hadDoc = SCC_FG_DOC_CACHE[i.session];
    window.sccFgActiveSessionNum = function () { return i.session; };
    if (!hadDoc) SCC_FG_DOC_CACHE[i.session] = state.docs.filter(function (d) { return d.session_number === i.session; })[0];
    try {
      SCC_FG_LINK_SEEN = {};
      var block = JSON.parse(JSON.stringify(i.block));
      // The lock would hide the thing being looked at, except on the lock's own page.
      if (key !== 'gate') delete block.gate;
      target.innerHTML = sccFgRenderBlock(block, 0);
    } catch (err) {
      console.error(err);
      target.innerHTML = '<p class="fgl-muted">This example could not be drawn.</p>';
    } finally {
      window.sccFgActiveSessionNum = wasNum;
      if (!hadDoc) delete SCC_FG_DOC_CACHE[i.session];
    }
  }

  function showExample() {
    var list = state.result.found[state.selected];
    var i = list[state.at];
    document.getElementById('fgl-where').textContent = 'Example ' + (state.at + 1) + ' of ' + list.length + ' · Session ' + i.session + (i.scene ? ' · ' + i.scene : '');
    draw(document.getElementById('fgl-example'), i, state.selected);
  }

  function save(changes, message, key) {
    var old = state.reviews[key];
    var row = Object.assign({ component_key: key, status: statusOf(key), notes: (old || {}).notes || '' }, changes);
    // The date is when the verdict was given; saving a note keeps it.
    row.updated_at = changes.status || !old ? new Date().toISOString() : old.updated_at;
    return sccPost('fg_component_reviews', row).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      state.reviews[key] = row;
      Array.prototype.forEach.call(document.querySelectorAll('.fgl-verdicts [data-key="' + key + '"]'), function (b) {
        var on = b.getAttribute('data-status') === row.status;
        b.classList.toggle('fgl-status--on', on);
        b.setAttribute('aria-pressed', on);
      });
      var count = document.getElementById('fgl-progress');
      if (count) count.textContent = progress();
      var saved = document.getElementById('fgl-saved');
      if (saved && state.selected === key) saved.textContent = message;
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
      renderMain();
      document.getElementById('fgl-main').scrollTop = 0;
      return;
    }
    if (act === 'filter') {
      state.filter = b.getAttribute('data-status');
      return renderMain();
    }
    if (act === 'prev' || act === 'next') {
      var n = state.result.found[state.selected].length;
      state.at = (state.at + (act === 'next' ? 1 : n - 1)) % n;
      return showExample();
    }
    var box = document.getElementById('fgl-notes');
    var key = b.getAttribute('data-key') || state.selected;
    if (act === 'save-notes') return save({ notes: box.value }, 'Saved.', key);
    if (act === 'status') {
      var status = b.getAttribute('data-status');
      var changes = box ? { status: status, notes: box.value } : { status: status };
      save(changes, 'Saved.', key);
      // "Change" needs to know what, so open it and ask.
      if (status === 'needs_work') {
        if (!state.selected) { state.selected = key; state.at = 0; renderMain(); }
        var note = document.getElementById('fgl-notes');
        note.focus();
        note.scrollIntoView({ block: 'center' });
      }
    }
  }

  function onInput(e) {
    if (e.target.id !== 'fgl-search') return;
    state.query = e.target.value;
    renderMain();
    var box = document.getElementById('fgl-search');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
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
