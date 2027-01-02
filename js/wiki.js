// ══ WIKI.JS — Anavale Wiki ═══════════════════════════════════════════════════
// Navigation, top-bar menus, renderers, search, wiki-links, spellbook.
// Requires: data/regions.js, nations.js, cities.js, creatures.js,
//           organizations.js, characters.js, pois.js, items.js, religions.js, index.js
//           js/router.js (loaded before this file)
// ═════════════════════════════════════════════════════════════════════════════

// ══ HELPERS ══════════════════════════════════════════════════════════════════

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function titleCase(str) {
  return (str || '').replace(/-/g, ' ').replace(/\b\w/g, function(c) { return c.toUpperCase(); });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Alias used in search
function escapeRe(str) { return escapeRegex(str); }

function creatureSubtitle(c) {
  if (!c) return '';
  return (c.tier ? c.tier.charAt(0).toUpperCase() + c.tier.slice(1) : '')
       + (c.habitat ? ' · ' + c.habitat : '');
}

// Build a breadcrumb HTML string from segments [{label, hash}]
function breadcrumb(segments) {
  var parts = segments.map(function(s, i) {
    if (i === segments.length - 1) {
      return '<span>' + esc(s.label) + '</span>';
    }
    return '<span data-nav="' + esc(s.hash) + '" onclick="navigate(\'' + esc(s.hash) + '\')">' + esc(s.label) + '</span>';
  });
  return '<nav class="wiki-breadcrumb">' + parts.join('<span class="sep">›</span>') + '</nav>';
}

// Standard page header HTML
function pageHeader(category, title, subtitle) {
  return '<div class="page-header">'
    + '<div class="page-category">' + esc(category) + '</div>'
    + '<h1 class="page-title">' + esc(title) + '</h1>'
    + (subtitle ? '<p class="page-subtitle">' + esc(subtitle) + '</p>' : '')
    + '</div>';
}

// Render a "not found" state
function renderNotFound(el, hash) {
  el.innerHTML = pageHeader('The Compendium Stirs…', 'This Page Has Not Been Discovered', null)
    + '<div class="wiki-body">'
    + '<p>The entry <em>' + esc(hash) + '</em> exists in no archive the Compendium can reach — either it has not yet been found, or its story has not yet been written.</p>'
    + '<p>Perhaps the Formery has misfiled it. Perhaps it is hidden. Perhaps it is waiting.</p>'
    + '<p>Use the menu at the top to find what you are looking for.</p>'
    + '</div>';
}

// Render an optional entry image as a full-width hero below the page header.
// Pass an optional extraClass (e.g. 'entry-hero-image--creature') to apply
// page-type-specific sizing without one-off inline styles.
function entryImage(src, alt, extraClass) {
  if (!src) return '';
  var cls = 'entry-hero-image' + (extraClass ? ' ' + extraClass : '');
  return '<img loading="lazy" decoding="async" class="' + cls + '" src="' + esc(src)
    + '" alt="' + esc(alt || '') + '">';
}

// Visibility badge (player_facing)
function visibilityBadge(entry) {
  if (entry && entry.player_facing === false) {
    return '<span class="entry-tag" style="color:#aa3a1a;">DM Only</span>';
  }
  return '';
}

// ── VISIBILITY SYSTEM ─────────────────────────────────────────────────────────
// Three states: 'hidden' (default), 'teaser' (name/summary only), 'visible' (full)

// Supabase player_facing is a boolean, so the teaser tier is a tag:
// player_facing true + tags containing 'wiki-teaser' = name and summary only.
// Rule (DM, Oct 2026): hidden = never heard of; teaser = heard of it only;
// visible = common knowledge, not quest-integral, seen/heard/visited.
function getVisibility(entry) {
  if (!entry) return 'hidden';
  if (entry.player_facing === true && Array.isArray(entry.tags) && entry.tags.indexOf('wiki-teaser') >= 0) return 'teaser';
  if (entry.player_facing === true)      return 'visible';
  if (entry.player_facing === 'teaser')  return 'teaser';
  return 'hidden';
}

function isPlayerFacing(entry) {
  return entry && (entry.player_facing === true || entry.player_facing === 'teaser');
}

// Returns visible characters associated with a given collection + id pair.
// Respects player_facing — hidden characters are excluded for players.
function getAssociatedCharacters(collection, id) {
  var chars = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  return chars.filter(function(c) {
    if (!c.associated || !c.associated.length) return false;
    if (getVisibility(c) === 'hidden') return false;
    return c.associated.some(function(a) {
      return a.collection === collection && a.id === id;
    });
  }).sort(function(a, b) { return (a.name || '').localeCompare(b.name || ''); });
}

// Renders a "Characters" section given a list of character entries.
function renderAssociatedCharacters(chars) {
  if (!chars || !chars.length) return '';
  var html = '<div class="section-heading">Characters</div><div class="entry-grid">';
  chars.forEach(function(c) {
    var cVis = getVisibility(c);
    html += '<div class="entry-card" data-nav="character/' + c.id + '" onclick="navigate(\'character/' + c.id + '\')">'
      + '<div class="entry-name"><span class="wiki-link">' + esc(c.name) + '</span></div>'
      + '<div class="entry-tag">' + esc(c.role || c.category || '') + '</div>'
      + '<div class="entry-body">' + esc(c.summary || '') + '</div>'
      + (cVis === 'teaser' ? '<div class="entry-teaser-hint">✦ Not yet fully discovered</div>' : '')
      + '</div>';
  });
  html += '</div>';
  return html;
}

// Content-type word for the universal teaser footer
function teaserFooter(type) {
  return '<div class="teaser-footer">✦ The full story of this ' + type + ' has not yet been discovered.</div>';
}

// ══ TOP MENU ══════════════════════════════════════════════════════════════════

var NAV_CHEVRON = '<svg class="nav-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// One top-bar menu: a button and the full-width picture panel under it
function makeNavGroup(label, panelHtml) {
  return '<div class="wnav-group wnav-group--mega">'
    + '<button type="button" class="wnav-link" aria-expanded="false" onclick="toggleNavGroup(this)">' + esc(label) + NAV_CHEVRON + '</button>'
    + '<div class="wnav-drop mega">' + panelHtml + '</div></div>';
}

// A top-bar entry that goes straight to its page
function makeNavLink(label, hash) {
  return '<div class="wnav-group">'
    + '<button type="button" class="wnav-link" data-hash="' + esc(hash) + '" onclick="closeMobileNav();navigate(\'' + esc(hash) + '\')">' + esc(label) + '</button></div>';
}

// Teaser entries get a small "rumoured" marker instead of an emoji
function navLabel(name, vis) {
  return (vis === 'teaser' ? '<span class="nav-rumour" title="Only rumours so far" aria-label="Only rumours so far"></span>' : '') + esc(navSortName(name));
}

// Creature tier groups, shared by the Creatures menu and the Bestiary page
var TIER_GROUPS = [
  { key: 'common',    label: 'Common',           tiers: ['common', 'merry', 'uncommon', 'region-exclusive'] },
  { key: 'rare',      label: 'Rare & Legendary', tiers: ['rare', 'sparked', 'ancient', 'unseen', 'unknown'] },
  { key: 'dangerous', label: 'Dangerous',        tiers: ['dimmed', 'corrupted', 'humanoid'] }
];

// Top-bar menus (DM 2026-12-31): the DM's grouping, everything A to Z
// ("The" ignored).
function navSortName(x) { return String(x || '').replace(/^the\s+/i, ''); }
function navByName(a, b) { return navSortName(a.name || a.label).localeCompare(navSortName(b.name || b.label)); }

var ORG_KINDS = [
  { label: 'Arcane',                types: ['arcane-authority'] },
  { label: 'Criminal',              types: ['criminal'] },
  { label: 'Governments',           types: ['government', 'confederation'] },
  { label: 'Guilds & Trade',        types: ['guild'] },
  { label: 'Orders & Societies',    types: ['order', 'profession', 'historical'] },
  { label: 'Religious',             types: ['religious-faction'] }
];

// Settlement types, grouped the way the menu lists them
var SETTLEMENT_GROUPS = [
  { label: 'Capital', types: ['capital', 'city-state'] },
  { label: 'Cities',  types: ['city', 'major-port', 'major-settlement'] },
  { label: 'Towns',   types: ['town', 'village', 'outpost-town', 'desert-town', 'hidden-settlement'] }
];

// ══ SEARCH ═══════════════════════════════════════════════════════════════════

var _searchIndex  = null;
var _searchResults = [];

function buildSearchIndex() {
  _searchIndex = {};
  var allData = [];

  var regions   = typeof REGIONS        !== 'undefined' ? REGIONS        : [];
  var nations   = typeof NATIONS        !== 'undefined' ? NATIONS        : [];
  var cities    = typeof CITIES         !== 'undefined' ? CITIES         : [];
  var creatures = typeof CREATURES  !== 'undefined' ? CREATURES  : [];
  var orgs      = typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : [];
  var chars     = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  var items     = typeof ITEMS          !== 'undefined' ? ITEMS          : [];
  var pois      = typeof POIS           !== 'undefined' ? POIS           : [];

  // SECURITY: Only index player-facing entries. Hidden entries (player_facing === false
  // or absent) must never appear in search results. Teaser entries are indexed with
  // name+summary only — never description, behavior, dm_notes, or other DM content.
  regions.forEach(function(r) {
    var vis = getVisibility(r);
    if (vis === 'hidden') return;
    var text = r.name + ' ' + (r.summary||'');
    if (vis === 'visible') text += ' ' + (r.tone||'');
    allData.push({ hash: 'region/' + r.id, title: r.name, text: text, player_facing: r.player_facing });
  });
  nations.forEach(function(n) {
    var vis = getVisibility(n);
    if (vis === 'hidden') return;
    var text = n.name + ' ' + (n.summary||'');
    if (vis === 'visible') text += ' ' + (n.culture||'') + ' ' + (n.beliefs||'');
    allData.push({ hash: 'nation/' + n.id, title: n.name, text: text, player_facing: n.player_facing });
  });
  cities.forEach(function(c) {
    var vis = getVisibility(c);
    if (vis === 'hidden') return;
    var text = c.name + ' ' + (c.summary||'');
    if (vis === 'visible') text += ' ' + (c.description||'');
    allData.push({ hash: 'city/' + c.id, title: c.name, text: text, player_facing: c.player_facing });
  });
  creatures.forEach(function(c) {
    var vis = getVisibility(c);
    if (vis === 'hidden') return;
    var text = c.name + ' ' + (c.summary||'');
    if (vis === 'visible') text += ' ' + (c.description||'') + ' ' + (c.behavior||'') + ' ' + (c.tags||[]).join(' ');
    allData.push({ hash: 'creature/' + c.id, title: c.name, text: text, player_facing: c.player_facing });
  });
  orgs.forEach(function(o) {
    var vis = getVisibility(o);
    if (vis === 'hidden') return;
    var text = o.name + ' ' + (o.summary||'');
    if (vis === 'visible') text += ' ' + (o.purpose||'') + ' ' + (o.tags||[]).join(' ');
    allData.push({ hash: 'org/' + o.id, title: o.name, text: text, player_facing: o.player_facing });
  });
  chars.forEach(function(c) {
    var vis = getVisibility(c);
    if (vis === 'hidden') return;
    var text = c.name + ' ' + (c.summary||'');
    if (vis === 'visible') text += ' ' + (c.player_knowledge||'');
    allData.push({ hash: 'character/' + c.id, title: c.name, text: text, player_facing: c.player_facing });
  });
  items.forEach(function(it) {
    var vis = getVisibility(it);
    if (vis === 'hidden') return;
    var text = it.name + ' ' + (it.summary||'');
    if (vis === 'visible') text += ' ' + (it.read_aloud||'') + ' ' + (it.description||'');
    allData.push({ hash: 'item/' + it.id, title: it.name, text: text, player_facing: it.player_facing });
  });
  pois.forEach(function(p) {
    var vis = getVisibility(p);
    if (vis === 'hidden') return;
    var text = p.name + ' ' + (p.summary||'');
    if (vis === 'visible') text += ' ' + (p.description||'');
    allData.push({ hash: 'poi/' + p.id, title: p.name, text: text, player_facing: p.player_facing });
  });

  (typeof CONCEPTS !== 'undefined' ? CONCEPTS : []).forEach(function(c) {
    var vis = getVisibility(c);
    if (vis === 'hidden') return;
    allData.push({ hash: 'lore/' + c.id, title: c.name, text: c.name + ' ' + (c.summary || '') + (vis === 'visible' ? ' ' + (c.description || '') : ''), player_facing: true });
  });
  (typeof SPECIES !== 'undefined' ? SPECIES : []).forEach(function(sp) {
    if (sp.player_facing === false) return;
    allData.push({ hash: 'species/' + sp.id, title: sp.name, text: sp.name + ' ' + (sp.phb_equivalent || '') + ' ' + (sp.description || ''), player_facing: true });
  });

  // Static pages — always player-facing
  [
    { hash: 'home',        title: 'Welcome, To Anavale', text: 'welcome home introduction anavale pogglewog',                                  player_facing: true },
    { hash: 'gigglegloom', title: 'Gigglegloom',    text: 'gigglegloom magic bubbleseed featherflow steelfist flamerage prior conclave',   player_facing: true },
    { hash: 'color',       title: 'Color & The Dimming',text: 'color dimming fading stage grey quietude',                              player_facing: true },
    { hash: 'creatures',   title: 'All Creatures',      text: 'creatures bestiary animals gallery all', player_facing: true },
    { hash: 'faiths',      title: 'Faith & Religion',   text: 'faith religion brightcreed stillkeep veilborn overview', player_facing: true },
    { hash: 'history',     title: 'World History',      text: 'world history timeline events eras past',                                        player_facing: true },
    { hash: 'gods',        title: 'Gods',           text: 'gods oro nara thyun solvara grak partition brightcreed stillkeep veilborn',     player_facing: true },
    { hash: 'religion/brightcreed', title: 'Brightcreed', text: 'The Brightcreed brightcreed oro nara faith color festivals joy practices lumenites wardens',  player_facing: true },
    { hash: 'religion/stillkeep',   title: 'Stillkeep',   text: 'The Stillkeep stillkeep thyun memory records archive monastic patience partition history',   player_facing: true },
    { hash: 'religion/veilborn',    title: 'Veilborn',     text: 'The Veilborn veilborn solvara secrets shadow partition truth veilmoot hidden faith',        player_facing: true },
    { hash: 'rumors',      title: 'Rumours & Hearsay',  text: 'rumors hearsay rumours',                                                       player_facing: true },
    { hash: 'spells',      title: 'Spellbook',          text: 'spells spellbook gigglegloom cast',                                            player_facing: true },
    { hash: 'items',       title: 'Items',              text: 'items gear equipment weapons armor tools',                     player_facing: true },
    { hash: 'calendar',    title: 'Calendar',       text: 'calendar months weekdays holidays year accord signing timeline',              player_facing: true },
    { hash: 'weather',     title: 'Weather',            text: 'weather seasons temperature climate snow rain heat caparia nombi sohot jugabi', player_facing: true }
  ].forEach(function(p) { allData.push(p); });

  allData.forEach(function(entry) {
    _searchIndex[entry.hash] = entry;
  });
}

function doSearch(query) {
  if (!_searchIndex) buildSearchIndex();
  var q = query.trim();
  if (!q) { closeSearch(); return; }
  var ql = q.toLowerCase();
  _searchResults = [];

  var words = ql.split(/\s+/).filter(Boolean);
  function wordStart(hay, needle) {
    return new RegExp('(^|[^a-z0-9])' + escapeRegex(needle)).test(hay);
  }
  Object.values(_searchIndex).forEach(function(entry) {
    var title = String(entry.title || '').toLowerCase();
    var lower = entry.text.toLowerCase();
    // Rank: exact name, name starts with, a word in the name starts with,
    // name contains, then body text (word start beats mid-word), then all words.
    var score;
    if (title === ql || title.replace(/^the\s+/, '') === ql) score = 0;
    else if (title.indexOf(ql) === 0 || title.replace(/^the\s+/, '').indexOf(ql) === 0) score = 1;
    else if (wordStart(title, ql)) score = 2;
    else if (title.indexOf(ql) !== -1) score = 3;
    else if (wordStart(lower, ql)) score = 4;
    else if (lower.indexOf(ql) !== -1) score = 5;
    else if (words.length > 1 && words.every(function(w) { return lower.indexOf(w) !== -1 || title.indexOf(w) !== -1; })) score = 6;
    else return;
    // Excerpt: for a name match, the start of the summary; otherwise the text around the hit.
    var body = entry.text.slice(entry.text.toLowerCase().indexOf(title) === 0 ? entry.title.length : 0).trim();
    var pos = score <= 3 ? 0 : body.toLowerCase().indexOf(score === 6 ? words[0] : ql);
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 60);
    var end   = Math.min(body.length, pos + ql.length + 90);
    var excerpt = esc(body.slice(start, end).replace(/\s+/g, ' ').trim());
    if (start > 0) excerpt = '\u2026' + excerpt;
    if (end < body.length) excerpt += '\u2026';
    var re = new RegExp('(' + (score === 6 ? words : [q]).map(escapeRegex).join('|') + ')', 'gi');
    excerpt = excerpt.replace(re, '<mark>$1</mark>');
    _searchResults.push({ hash: entry.hash, title: entry.title, excerpt: excerpt, player_facing: entry.player_facing, score: score });
  });

  // SECURITY: Secondary filter — remove any hidden entry that somehow reached results.
  // This is a defence-in-depth check; buildSearchIndex() should never add hidden entries,
  // but this ensures they can never surface even if the index is stale or patched incorrectly.
  _searchResults = _searchResults.filter(function(r) {
    return r.player_facing === true || r.player_facing === 'teaser';
  });

  // Sort by rank, then shorter names (closer matches), then A to Z
  _searchResults.sort(function(a, b) {
    return (a.score - b.score) || (a.title.length - b.title.length) || a.title.localeCompare(b.title);
  });

  renderSearchResults();
}

function renderSearchResults() {
  var container = document.getElementById('search-results');
  if (!container) return;
  if (!_searchResults.length) {
    container.innerHTML = '<div class="search-no-results">No entries found.</div>';
  } else {
    container.innerHTML = _searchResults.map(function(r, i) {
      return '<button class="search-result" onclick="navigateToResult(' + i + ')">'
           + '<div class="search-result-title">' + esc(r.title) + '<span class="search-result-type">' + esc(searchTypeLabel(r.hash)) + '</span></div>'
           + '<div class="search-result-excerpt">' + r.excerpt + '</div>'
           + '</button>';
    }).join('');
  }
  container.style.display = 'block';
}

var SEARCH_TYPE_LABELS = { region: 'Region', nation: 'Nation', city: 'Settlement', creature: 'Creature', org: 'Organization', character: 'Character', item: 'Item', poi: 'Place', lore: 'Lore', species: 'People', religion: 'Faith' };
function searchTypeLabel(hash) { return SEARCH_TYPE_LABELS[String(hash).split('/')[0]] || 'Page'; }

function navigateToResult(idx) {
  var r = _searchResults[idx];
  if (!r) return;
  navigate(r.hash);
  closeSearch();
}

function closeSearch() {
  var container = document.getElementById('search-results');
  var input     = document.getElementById('wiki-search');
  if (container) container.style.display = 'none';
  if (input)     input.value = '';
  _searchResults = [];
}

document.addEventListener('click', function(e) {
  var container = document.getElementById('search-results');
  var input     = document.getElementById('wiki-search');
  if (container && !container.contains(e.target) && e.target !== input) {
    container.style.display = 'none';
  }
});

// ══ WIKI LINKS ════════════════════════════════════════════════════════════════

var _wikiLinkMap = null;

function buildWikiLinkMap() {
  _wikiLinkMap = [];

  var nations   = typeof NATIONS        !== 'undefined' ? NATIONS        : [];
  var cities    = typeof CITIES         !== 'undefined' ? CITIES         : [];
  var creatures = typeof CREATURES  !== 'undefined' ? CREATURES  : [];
  var orgs      = typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : [];
  var items     = typeof ITEMS          !== 'undefined' ? ITEMS          : [];

  nations.filter(function(n) { return getVisibility(n) !== 'hidden'; }).forEach(function(n) {
    _wikiLinkMap.push({ term: n.name, hash: 'nation/' + n.id });
    if (n.full_name && n.full_name !== n.name) {
      _wikiLinkMap.push({ term: n.full_name, hash: 'nation/' + n.id });
    }
  });

  cities.filter(function(c) { return getVisibility(c) !== 'hidden'; }).forEach(function(c) {
    _wikiLinkMap.push({ term: c.name, hash: 'city/' + c.id });
  });

  creatures.filter(function(c) { return getVisibility(c) !== 'hidden'; }).forEach(function(c) {
    _wikiLinkMap.push({ term: c.name, hash: 'creature/' + c.id });
    // Singular form too: "a Fluffet", "one Bumble Frog"
    if (/[^s]s$/.test(c.name) && c.name.length >= 6) _wikiLinkMap.push({ term: c.name.slice(0, -1), hash: 'creature/' + c.id });
  });

  orgs.filter(function(o) { return getVisibility(o) !== 'hidden'; }).forEach(function(o) {
    _wikiLinkMap.push({ term: o.name, hash: 'org/' + o.id });
    if (o.full_name && o.full_name !== o.name) {
      _wikiLinkMap.push({ term: o.full_name, hash: 'org/' + o.id });
    }
  });

  items.filter(function(it) { return getVisibility(it) !== 'hidden'; }).forEach(function(it) {
    _wikiLinkMap.push({ term: it.name, hash: 'item/' + it.id });
  });

  var pois  = typeof POIS       !== 'undefined' ? POIS       : [];
  var chars = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  var rels  = typeof RELIGIONS  !== 'undefined' ? RELIGIONS  : [];
  pois.filter(function(p) { return getVisibility(p) !== 'hidden'; }).forEach(function(p) {
    _wikiLinkMap.push({ term: p.name, hash: 'poi/' + p.id });
  });
  chars.filter(function(c) { return getVisibility(c) !== 'hidden' && c.category !== 'god'; }).forEach(function(c) {
    _wikiLinkMap.push({ term: c.name, hash: 'character/' + c.id });
  });
  rels.filter(function(r) { return getVisibility(r) !== 'hidden'; }).forEach(function(r) {
    _wikiLinkMap.push({ term: r.name, hash: 'religion/' + r.id });
  });

  var concepts = typeof CONCEPTS !== 'undefined' ? CONCEPTS : [];
  concepts.filter(function(c) { return getVisibility(c) !== 'hidden'; }).forEach(function(c) {
    _wikiLinkMap.push({ term: c.name, hash: 'lore/' + c.id });
    // "The Wayhouses" also links "Wayhouse"
    if (/[^s]s$/.test(c.name) && c.name.length >= 8) _wikiLinkMap.push({ term: c.name.slice(0, -1).replace(/^the\s+/i, ''), hash: 'lore/' + c.id });
  });
  var species = typeof SPECIES !== 'undefined' ? SPECIES : [];
  species.filter(function(sp) { return sp.player_facing !== false; }).forEach(function(sp) {
    _wikiLinkMap.push({ term: sp.name, hash: 'species/' + sp.id });
    _wikiLinkMap.push({ term: sp.name + 's', hash: 'species/' + sp.id });
  });

  // Static terms
  var statics = [
    { term: 'The Gigglegloom',  hash: 'gigglegloom' },
    { term: 'Gigglegloom',      hash: 'gigglegloom' },
    { term: 'Bubbleseed',       hash: 'gigglegloom' },
    { term: 'Featherflow',      hash: 'gigglegloom' },
    { term: 'Steelfist',        hash: 'gigglegloom' },
    { term: 'Flamerage',        hash: 'gigglegloom' },
    { term: 'the Dimming',      hash: 'color' },
    { term: 'The Dimming',      hash: 'color' },
    { term: 'Dimming',          hash: 'color' },
    { term: 'the Partition',    hash: 'gods' },
    { term: 'The Partition',    hash: 'gods' },
    { term: 'Partition',        hash: 'gods' },
    { term: 'Brightcreed',      hash: 'religion/brightcreed' },
    { term: 'First Voice',      hash: 'lore/nine-high-voices' },
    { term: 'Brightwarden',     hash: 'lore/brightwardens' },
    { term: 'Grand Brightmark', hash: 'lore/grand-brightmark' },
    { term: 'Stillkeep',        hash: 'religion/stillkeep' },
    { term: 'Veilborn',         hash: 'religion/veilborn' },
    { term: 'Oro',              hash: 'gods' },
    { term: 'Nara',             hash: 'gods' },
    { term: 'Thyun',            hash: 'gods' },
    { term: 'Solvara',          hash: 'gods' },
    { term: 'Grak',             hash: 'gods' },
    { term: 'Caparia',          hash: 'region/caparia' },
    { term: 'Nombi',            hash: 'region/nombi' },
    { term: 'Sohot',            hash: 'region/sohot' },
    { term: 'Jugabi',           hash: 'region/jugabi' },
    { term: 'Voidblush',        hash: 'org/prism-exchange' },
    { term: 'Prior Stone',      hash: 'city/prismhold' },
    { term: 'Chroma Bureau',    hash: 'city/prismhold' },
    { term: 'Tamsk',            hash: 'character/where-does-it-end-tamsk' },
    { term: 'Pogglewog',        hash: 'home' },
    // Short names and aliases for pages that exist (audit, Oct 2026)
    { term: 'Anavale',          hash: 'home' },
    { term: 'Dimmed',           hash: 'color' },
    { term: 'Faded',            hash: 'color' },
    { term: 'the Scar',         hash: 'poi/partition-scar' },
    { term: 'the Signing',      hash: 'org/pogglewog-confederation' },
    { term: 'Signing Table',    hash: 'org/pogglewog-confederation' },
    { term: 'Confederation Council', hash: 'org/pogglewog-confederation' },
    { term: 'Confederation',    hash: 'org/pogglewog-confederation' },
    { term: 'Conclave',         hash: 'org/gigglegloom-conclave' },
    { term: 'Sorvathi',         hash: 'nation/sorvathi-conclave' },
    { term: 'Telvari',          hash: 'nation/telvari-exchange' },
    { term: 'Accord Day',       hash: 'calendar' },
    { term: 'Gerald',           hash: 'character/gobblewump-gerald' }
  ];
  statics.forEach(function(s) { _wikiLinkMap.push(s); });

  // Names stored as "The X" also link when the text says just "X"
  // ("the Tekhari of Nombi", "Partition Scar"). Skip very short leftovers.
  _wikiLinkMap.slice().forEach(function(e) {
    var m = /^the\s+(.+)$/i.exec(e.term);
    if (m && m[1].length >= 5) _wikiLinkMap.push({ term: m[1], hash: e.hash });
  });

  // Sort longest first to prevent partial matches
  _wikiLinkMap.sort(function(a, b) { return b.term.length - a.term.length; });
}

function addWikiLinks() {
  if (!_wikiLinkMap) buildWikiLinkMap();
  var currentHash = getHash();

  var el = document.getElementById('wiki-content');
  if (!el) return;

  // Build term → hash map, excluding links to current page
  var termMap = {};
  _wikiLinkMap.forEach(function(entry) {
    if (entry.hash === currentHash) return;
    var key = entry.term.toLowerCase();
    if (!termMap[key]) termMap[key] = entry;
  });

  var sorted = Object.values(termMap).sort(function(a, b) { return b.term.length - a.term.length; });
  if (!sorted.length) return;

  var pattern = sorted.map(function(e) { return escapeRegex(e.term); }).join('|');
  var re      = new RegExp('(' + pattern + ')', 'g');

  // linked tracks which terms have been linked (link-once). Magazine pages
  // link once per section (lede, each section, infobox), the way Wikipedia
  // relinks a term in each part of an article; other pages link once per page.
  var SEL = '.faith-leader-facts dd, .faith-leader-role, .faith-leader-text p, .wiki-body p, .creature-body, .entry-body, .rumor-text, .warning-body, .creature-note, .pull-quote, .nation-body p, .nation-body li, .nation-body dd, .nx-infobox dd, .nx-pull p, .acc-body p, .acc-body li, .teaser-footer';
  var scopes = el.querySelectorAll('.nx-lede, .nx-sec, .nx-infobox');
  // Each leader card relinks its own terms, so a reader can learn from any card
  el.querySelectorAll('.faith-leader').forEach(function(card) {
    var seen = {};
    card.querySelectorAll('.faith-leader-facts dd, .faith-leader-role, .faith-leader-text p').forEach(function(c) { walkTextNodes(c, termMap, re, seen); });
  });
  if (scopes.length) {
    scopes.forEach(function(scope) {
      var linked = {};
      scope.querySelectorAll(SEL).forEach(function(container) { walkTextNodes(container, termMap, re, linked); });
    });
  } else {
    var linked = {};
    el.querySelectorAll(SEL).forEach(function(container) { walkTextNodes(container, termMap, re, linked); });
  }
}

function walkTextNodes(container, termMap, re, linked) {
  var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
  var nodes  = [];
  var n;
  while ((n = walker.nextNode())) nodes.push(n);

  nodes.forEach(function(textNode) {
    // Skip text inside existing <a> or .wiki-link elements
    var parent = textNode.parentNode;
    if (parent && (parent.nodeName === 'A' || (parent.classList && parent.classList.contains('wiki-link')))) return;
    // Never auto-link labels inside the color health scale
    if (parent && parent.closest && parent.closest('.ch-gauge')) return;

    re.lastIndex = 0;
    if (!re.test(textNode.textContent)) return;
    re.lastIndex = 0;

    var text = textNode.textContent;
    var frag = document.createDocumentFragment();
    var last = 0;
    var match;

    while ((match = re.exec(text)) !== null) {
      if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
      var matched  = match[0];
      var termKey  = matched.toLowerCase();
      var entry    = termMap[termKey];
      if (entry && !linked[termKey]) {
        linked[termKey] = true;
        var span       = document.createElement('span');
        span.className = 'wiki-link';
        span.textContent = matched;
        span.title = 'Go to: ' + matched;
        (function(h) { span.addEventListener('click', function() { navigate(h); }); })(entry.hash);
        frag.appendChild(span);
      } else {
        frag.appendChild(document.createTextNode(matched));
      }
      last = match.index + matched.length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    if (frag.childNodes.length) textNode.parentNode.replaceChild(frag, textNode);
  });
}

// ══ STATIC PAGE RENDERERS ════════════════════════════════════════════════════

var GIGGLEGLOOM_TYPES = [
  { id: 'bubbleseed', name: 'Bubbleseed', color: '#1a5a28',
    icon: 'assets/icons/icon-bubbleseed.svg',
    tag: 'Earth · Growth · Happiness',
    body: 'Warm golden magic. Generous to a fault. Smells like fresh soil after rain. Tends to overshoot. Ask for a flower, receive twelve. Common among healers, farmers, and optimistic people generally. Has an affinity for Oro, and so for the Brightcreed.' },
  { id: 'featherflow', name: 'Featherflow', color: '#1a4f8f',
    icon: 'assets/icons/icon-featherflow.svg',
    tag: 'Wind · Water · Freewill',
    body: 'Sky blues and shifting teals. Never goes straight. Values freedom and will subtly resist instructions that feel like cages. Common among navigators, scouts, and people who are very difficult to pin down. Has an affinity for Nara, honoured by the Brightcreed.' },
  { id: 'steelfist', name: 'Steelfist', color: '#6a3aaa',
    icon: 'assets/icons/icon-steelfist.svg',
    tag: 'Metal · Resolve · Order',
    body: 'Cold violets and indigos. Does exactly what it is told. The most reliable and the most terrifying depending on the caster. Common among soldiers, historians, and oracles. Has an affinity for Thyun, and so for the Stillkeep.' },
  { id: 'flamerage', name: 'Flamerage', color: '#aa3a1a',
    icon: 'assets/icons/icon-flamerage.svg',
    tag: 'Fire · Destruction · Courage',
    body: 'Deep reds and burning orange. Responds to emotion before intent. Spectacular, excessive, deeply bad at subtlety. Common among warriors, performers, and those described as overconfident. Has an affinity for Oro, and so for the Brightcreed.' }
];

var GODS_META = {
  oro:     { color: '#e8c84a', domain: 'God of Color · Joy · Laughter',
             faith: 'Brightcreed',
             note: 'Their presence is felt as attention, not intervention — a Sparkling landing at the right moment, a Gilded Tortoise somewhere it should not be.' },
  nara:    { color: '#6ac88a', domain: 'Goddess of Wild Magic · Living Things',
             faith: 'Brightcreed',
             note: 'Appears differently to every observer. Children usually report bright green. She does not intervene. She persists.' },
  thyun:   { color: '#8ab8f8', domain: 'God of Memory · Deep Time · Patience',
             faith: 'Stillkeep',
             note: 'The Stillkeep has been trying to transcribe one of their thoughts for eight hundred years. They are close. Probably.' },
  solvara: { color: '#c098f8', domain: 'God of Secrets · Shadow · Hidden Truth',
             faith: 'Veilborn',
             note: 'Knows what actually happened at the Partition and has told no one. The Veilborn consider this correct.' },
  grak:    { color: '#888888', domain: 'The Fallen — Once: Order. Now: Silence.',
             faith: null,
             note: 'Flat grey. The grey that does not shine.' }
};

var REGION_CONFIG = {
  caparia: {
    subtitle: 'The central heartlands of Pogglewog',
    quote: '"In Caparia, color maintenance is not pride. It is law. The fine for a faded storefront is modest. The social consequences are not."',
    quoteAttrib: '— A Bunari merchant, describing Solenveil',
    heroImg: 'assets/images/regions/img-caparia-landscape.webp'
  },
  nombi: {
    subtitle: 'The frozen north of Pogglewog',
    quote: '"The aurora does not rise in Nombi. It arrives. There is a difference, and the difference is the Gigglegloom."',
    quoteAttrib: '— Solvanu color journal, transcribed before burning',
    heroImg: 'assets/images/regions/img-nombi-landscape.webp'
  },
  sohot: {
    subtitle: 'The blazing south of Pogglewog',
    quote: '"The desert keeps everything. Memory, color, grief. The heat does not destroy — it preserves. This is why Sohot has not forgotten anything."',
    quoteAttrib: '— Auvari Remnance oral history',
    heroImg: 'assets/images/regions/img-sohot-landscape.webp'
  },
  jugabi: {
    subtitle: 'The ancient jungle southwest of Pogglewog',
    quote: '"The canopy is not above you. You are inside the forest. The forest has been here longer than anyone and is aware of you specifically."',
    quoteAttrib: '— Verdathi elder, speaking to a Kalori Republic delegation',
    heroImg: 'assets/images/regions/img-jugabi-landscape.webp'
  }
};

// ══ HOME PAGE HELPERS ════════════════════════════════════════════════════════

var _darkWhisperHandler  = null;

// IntersectionObserver reveal — adds .revealed to any .reveal element
// that enters the viewport with ≥15% visibility. Called after DOM renders.
function initScrollAnimations() {
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.reveal').forEach(function(el) {
    observer.observe(el);
  });
}

// Dark Whisper — per-line color drain via IntersectionObserver.
// Each line starts colored (from data-color), then dims to grey on scroll into view.
function initDarkWhisperEffect() {
  var section = document.getElementById('home-dark-whisper');
  if (!section) return;

  var lines = section.querySelectorAll('.dark-line');
  lines.forEach(function(line) {
    var color = line.getAttribute('data-color');
    if (color) line.style.color = color;
  });

  var lineObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        var line = entry.target;
        var delay = parseInt(line.getAttribute('data-delay') || '0');
        setTimeout(function() {
          line.classList.add('dimmed');
        }, delay);
        lineObserver.unobserve(line);
      }
    });
  }, { threshold: 0.5, rootMargin: '0px 0px -10% 0px' });

  lines.forEach(function(line, i) {
    line.setAttribute('data-delay', i * 200);
    lineObserver.observe(line);
  });

  var content = document.getElementById('wiki-content');
  if (content) content.style.filter = '';
}

// ══ HOME PAGE RENDERER ═══════════════════════════════════════════════════════

function renderHome(el) {
  var typeCards = [
    { id:'bubbleseed', name:'Bubbleseed', element:'Earth · Growth · Joy',
      desc:'Warm and generous. Overshoots. Smells like fresh soil. Gets emotionally attached to what it nurtures.',
      color:'#2a7a3a', video:'assets/videos/anim-bubbleseed.mp4', icon:'assets/icons/icon-bubbleseed.svg' },
    { id:'featherflow', name:'Featherflow', element:'Wind · Water · Freedom',
      desc:'Never goes straight. Values freedom above all. Subtly resists anything that cages it.',
      color:'#2266b8', video:'assets/videos/anim-featherflow.mp4', icon:'assets/icons/icon-featherflow.svg' },
    { id:'steelfist', name:'Steelfist', element:'Metal · Resolve · Order',
      desc:'Does exactly what it is told. Rewards discipline. Punishes sloppiness. Geometric in the way that only metal remembers how to be.',
      color:'#6a3aaa', video:'assets/videos/anim-steelfist.mp4', icon:'assets/icons/icon-steelfist.svg' },
    { id:'flamerage', name:'Flamerage', element:'Fire · Destruction · Fury',
      desc:'Responds to emotion before intent. Spectacular. The only type that can temporarily overpower Stage 1 of the Dimming.',
      color:'#aa3a1a', video:'assets/videos/anim-flamerage.mp4', icon:'assets/icons/icon-flamerage.svg' }
  ];
  var typeCardsHtml = typeCards.map(function(t, idx) {
    return '<div class="type-card reveal reveal-delay-' + (idx + 1) + '"'
      + ' style="--type-color:' + t.color + '" onclick="navigate(\'gigglegloom\')">'
      + '<div class="type-card-video-wrap">'
        + '<video class="type-card-video" src="' + t.video + '" autoplay muted loop playsinline preload="auto"></video>'
        + '<div class="type-card-video-overlay"></div>'
      + '</div>'
      + '<div class="type-card-content">'
        + '<img loading="lazy" decoding="async" class="type-card-icon" src="' + t.icon + '" alt="' + t.name + '">'
        + '<div class="type-card-name">' + t.name + '</div>'
        + '<div class="type-card-element">' + t.element + '</div>'
        + '<div class="type-card-desc">' + t.desc + '</div>'
      + '</div>'
      + '</div>';
  }).join('');

  el.innerHTML = '<div class="home-page-wrap">'

  // ── Section 2: World at a Glance ─────────────────────────────────────────
  + '<section class="home-section home-glance-section" id="home-section-2">'
    + '<div class="home-section-inner">'
      + '<h2 class="home-section-heading home-section-heading-light reveal">Core Concepts</h2>'
      + '<div class="glance-grid">'

        + '<div class="glance-card reveal reveal-delay-1"'
          + ' onclick="navigate(\'gigglegloom\')">'
          + '<div class="glance-card-subhead">Magic System</div>'
          + '<div class="glance-card-title">Gigglegloom</div>'
          + '<div class="glance-card-body">Magic is alive. It has opinions. It chose Anavale.</div>'
          + '<div class="glance-card-link">→ Learn More</div>'
        + '</div>'

        + '<div class="glance-card reveal reveal-delay-2"'
          + ' onclick="navigate(\'color\')">'
          + '<div class="glance-card-subhead">Color\'s Role</div>'
          + '<div class="glance-card-title">Color &amp; The Dimming</div>'
          + '<div class="glance-card-body">Color is not decoration. It is life. It is power. When it fades, so do you.</div>'
          + '<div class="glance-card-link">→ Learn More</div>'
        + '</div>'

        + '<div class="glance-card reveal reveal-delay-3">'
          + '<div class="glance-card-subhead">The Threat</div>'
          + '<div class="glance-card-title">Grey Silence</div>'
          + '<div class="glance-card-body">A grey silence spreading from the edges of the world. It does not conquer. It waits.</div>'
          + '<div class="glance-card-link" style="opacity:0.45;font-style:italic;">✦ Discover in play</div>'
        + '</div>'

        + '<div class="glance-card reveal reveal-delay-4"'
          + ' onclick="navigate(\'region/caparia\')">'
          + '<div class="glance-card-subhead">The Setting</div>'
          + '<div class="glance-card-title">The Continent</div>'
          + '<div class="glance-card-body">Four regions. Fifteen nations. One world worth fighting for.</div>'
          + '<div class="glance-card-link">→ Learn More</div>'
        + '</div>'

      + '</div>'
    + '</div>'
  + '</section>'

  // ── Section 3: Four Regions ───────────────────────────────────────────────
  + (function() {
      var regionData = [
        { id: 'caparia', name: 'Caparia', label: 'Region',
          climate: 'The colorful heartlands',
          blurb: 'Lush meadows, sparkling rivers, and the most colorful cities in Anavale. The Confederation was built here. Color maintenance is not a tradition — it is law.',
          image: 'assets/images/regions/img-caparia-landscape.webp' },
        { id: 'nombi', name: 'Nombi', label: 'Region',
          climate: 'The frozen, aurora-lit north',
          blurb: 'Dense forests, icy mountains, and skies painted by the aurora. The north is stoic and beautiful and dangerous in equal measure. Honor is currency here.',
          image: 'assets/images/regions/img-nombi-landscape.webp' },
        { id: 'sohot', name: 'Sohot', label: 'Region',
          climate: 'The ancient, blazing south',
          blurb: 'Desert dunes, ancient ceremony, and the weight of a kingdom that has never forgotten a single thing. The south\'s colors have always been vivid. They have been looking slightly less so, lately.',
          image: 'assets/images/regions/img-sohot-landscape.webp' },
        { id: 'jugabi', name: 'Jugabi', label: 'Region',
          climate: 'The living jungle southwest',
          blurb: 'The Dodooti Rainforest produces more ambient Gigglegloom than any other terrain type on the continent. The jungle has opinions. The jungle is always right.',
          image: 'assets/images/regions/img-jugabi-landscape.webp' }
      ];
      var rowsHtml = regionData.map(function(r, i) {
        return '<div class="home-region-row reveal reveal-delay-' + (i + 1) + '"'
          + ' onclick="navigate(\'region/' + r.id + '\')">'
          + '<div class="home-region-row-bg" style="background-image:url(\'' + r.image + '\')"></div>'
          + '<div class="home-region-row-overlay"></div>'
          + '<div class="home-region-row-content">'
            + '<div class="home-region-row-label">' + r.label + '</div>'
            + '<div class="home-region-row-name">' + r.name + '</div>'
            + '<div class="home-region-row-climate">' + r.climate + '</div>'
            + '<div class="home-region-row-blurb">' + r.blurb + '</div>'
          + '</div>'
        + '</div>';
      }).join('');
      return '<section class="home-section home-regions-section">'
        + '<div class="home-section-inner">'
          + '<h2 class="home-section-heading home-section-heading-light reveal">Explore the Regions</h2>'
          + '<p class="home-section-blurb home-section-blurb-light reveal">'
            + 'Pogglewog is a continent of four great regions — each shaped by its climate, '
            + 'its magic, and the nations that call it home. Every region tells a different '
            + 'story. Every story is still being written.'
          + '</p>'
          + '<div class="home-regions-list">' + rowsHtml + '</div>'
        + '</div>'
      + '</section>';
    })()

  // ── Section 4: Gigglegloom Types ─────────────────────────────────────────
  + '<section class="home-section home-types-section">'
    + '<div class="home-section-inner">'
      + '<h2 class="home-section-heading home-section-heading-light reveal">Gigglegloom</h2>'
      + '<p class="home-section-blurb home-section-blurb-light reveal">'
        + 'The Gigglegloom is a living magical force woven through all things. '
        + 'It is alive, opinionated, and mischievous. It responds to emotion and intent. '
        + 'It occasionally does whatever it wants instead.'
      + '</p>'
      + '<div class="home-types-list">'
        + typeCardsHtml
      + '</div>'
    + '</div>'
  + '</section>'

  // ── Section 5: Dark Whisper ───────────────────────────────────────────────
  + '<section class="home-dark-section" id="home-dark-whisper">'
    + '<div class="home-dark-inner">'
      + '<div class="dark-line dark-ornament" data-color="#c8940a">· · · ·</div>'
      + '<p class="dark-line dark-large" data-color="#e8b830">Something is changing...</p>'
      + '<p class="dark-line dark-body" data-color="#c8d4f0">In the far reaches of every region, travellers report the same thing.</p>'
      + '<p class="dark-line dark-body" data-color="#a8d4b8">Colors that seem thinner than they used to be.</p>'
      + '<p class="dark-line dark-body" data-color="#d4b8e8">Laughter that arrives a moment late.</p>'
      + '<p class="dark-line dark-body" data-color="#f0c8a0">Creatures that sit very still and watch.</p>'
      + '<div class="dark-line dark-ornament" data-color="#888888">· · ·</div>'
      + '<p class="dark-line dark-formery" data-color="#a0a0a0">The Wanderkeep\'s reports sit in a stack on the Confederation\'s third floor.</p>'
      + '<p class="dark-line dark-formery" data-color="#909090">The Formery has filed Form 44-C: Notification of Possible Ambient Saturation Decline.</p>'
      + '<p class="dark-line dark-formery" data-color="#808080">The form has been received. It is being processed. Processing takes time.</p>'
      + '<div class="dark-line dark-ornament" data-color="#666666">· · ·</div>'
      + '<p class="dark-line dark-large" data-color="#707070">The forms are in order.</p>'
      + '<p class="dark-line dark-large dark-final" data-color="#505050">The world is not.</p>'
      + '<div class="dark-line dark-ornament" data-color="#404040">· · · ·</div>'
    + '</div>'
  + '</section>'

  + '</div>';   // end .home-page-wrap

  // Initialize after DOM has rendered
  setTimeout(function() {
    initScrollAnimations();
    initDarkWhisperEffect();
  }, 50);
}

// Load and play each type card's background video only when it scrolls near
// view, and never for visitors who ask for reduced motion.
function ggStartVideos(root) {
  var vids = Array.prototype.slice.call(root.querySelectorAll('.gg-type-video'));
  if (!vids.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  function start(v) {
    if (!v.getAttribute('src')) { v.src = v.getAttribute('data-src'); }
    var pr = v.play(); if (pr && pr.catch) pr.catch(function() {});
  }
  if (!('IntersectionObserver' in window)) { vids.forEach(start); return; }
  var io = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) { start(e.target); e.target.classList.add('is-on'); }
      else if (e.target.getAttribute('src')) { e.target.pause(); }
    });
  }, { rootMargin: '150px' });
  vids.forEach(function(v) { io.observe(v); });
}

function renderGigglegloom(el) {
  // Extra, player-facing detail per type (same wording players see in the character creator)
  var GG_MORE = {
    bubbleseed:  { mood: 'Warm and generous', suits: [['The Verdant', 'Druid'], ['The Faithful', 'Cleric'], ['The Warden', 'Paladin']], sense: 'Smells like rain on warm earth.' },
    featherflow: { mood: 'Free and restless', suits: [['The Wanderer', 'Ranger'], ['The Nimble', 'Rogue'], ['The Reveler', 'Bard']], sense: 'Sounds like wind through tall grass.', fading: 'May slow early (Stage 1) Dimming just by being nearby.' },
    steelfist:   { mood: 'Precise and obedient', suits: [['The Tested', 'Fighter'], ['The Still', 'Monk'], ['The Learned', 'Wizard']], sense: 'Smells faintly of old books and cold metal.' },
    flamerage:   { mood: 'Loud and emotional', suits: [['The Sparked', 'Sorcerer'], ['The Bound', 'Warlock'], ['The Furious', 'Barbarian']], sense: 'Smells like something about to catch fire.', fading: 'The only type that can briefly overpower Stage 1 Dimming. It never works on Stage 2.' }
  };

  function ggIcon(t) {
    return '<span class="gg-icon gg-icon--' + esc(t.id) + '" aria-hidden="true"></span>';
  }

  var rules = '<div class="gg-rules">'
    + [
        ['It is alive', 'Not a tool or a fuel. A living force woven through roots, rivers, sunlight and every creature.'],
        ['It listens', 'It responds to emotion and to intent. How you feel when you cast matters.'],
        ['It has opinions', 'It may not do exactly what you ask. Asking nicely seems to help.']
      ].map(function(r, i) {
        return '<div class="gg-rule"><span class="gg-rule-n">' + (i + 1) + '</span><div><div class="gg-rule-t">' + r[0] + '</div><p>' + r[1] + '</p></div></div>';
      }).join('')
    + '</div>'
    + '<blockquote class="nx-pull"><p>Asking the Gigglegloom nicely does not guarantee results. But it does seem to improve them.</p><cite>Wanderkeep Field Notes, Vol. 44</cite></blockquote>';

  var types = '<p>Every caster draws on one of four types. Each has its own color, its own temper, and its own idea of what it is for.</p>'
    + '<div class="gg-types">' + GIGGLEGLOOM_TYPES.map(function(t) {
      var m = GG_MORE[t.id] || {};
      var tags = String(t.tag || '').split(/\s*·\s*/).map(function(k) { return '<span class="gg-chip">' + esc(k) + '</span>'; }).join('');
      return '<article class="gg-type gg-c-' + t.id + '">'
        + '<div class="gg-type-bg" aria-hidden="true"><video class="gg-type-video" data-src="assets/videos/anim-' + esc(t.id) + '.mp4" muted loop playsinline preload="none"></video></div>'
        + '<header class="gg-type-head">' + ggIcon(t)
          + '<div><div class="gg-type-name">' + esc(t.name) + '</div><div class="gg-type-mood">' + esc(m.mood || '') + '</div></div></header>'
        + '<div class="gg-chips">' + tags + '</div>'
        + '<p class="gg-type-body">' + esc(t.body) + '</p>'
        + (m.sense ? '<p class="gg-type-sense">' + esc(m.sense) + '</p>' : '')
        + (m.suits ? '<div class="gg-suits"><div class="gg-suits-h">Who channels it</div><div class="gg-suit-row">'
            + m.suits.map(function(x) {
                return '<figure class="gg-suit"><img src="assets/images/classes/class-' + esc(x[1].toLowerCase()) + '.webp" alt="" loading="lazy">'
                  + '<figcaption><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></figcaption></figure>';
              }).join('') + '</div></div>' : '')
        + (m.fading ? '<div class="gg-fading">Against the Dimming: ' + esc(m.fading) + '</div>' : '')
        + '</article>';
    }).join('') + '</div>';

  var compare = '<div class="gg-compare" role="table" aria-label="The four types compared">'
    + '<div class="gg-cmp-row gg-cmp-head" role="row"><span role="columnheader">Type</span><span role="columnheader">Temper</span><span role="columnheader">Best at</span><span role="columnheader">Watch out for</span></div>'
    + [
        ['bubbleseed', 'Generous', 'Growing and healing', 'Overshooting. Ask for a flower, get twelve.'],
        ['featherflow', 'Free', 'Moving, scouting, slipping away', 'Resists anything that feels like a cage.'],
        ['steelfist', 'Obedient', 'Doing exactly what it is told', 'Punishes sloppiness.'],
        ['flamerage', 'Emotional', 'Spectacle and raw force', 'Acts on feeling before intent. Bad at subtle.']
      ].map(function(r) {
        var t = GIGGLEGLOOM_TYPES.filter(function(x) { return x.id === r[0]; })[0] || { name: r[0], icon: '' };
        return '<div class="gg-cmp-row gg-c-' + r[0] + '" role="row"><span role="cell" class="gg-cmp-type">' + ggIcon(t) + esc(t.name) + '</span>'
          + '<span role="cell">' + r[1] + '</span><span role="cell">' + r[2] + '</span><span role="cell">' + r[3] + '</span></div>';
      }).join('')
    + '</div>';

  var paperwork = '<div class="gg-form">'
    + '<div class="gg-form-stamp">Pending</div>'
    + '<div class="gg-form-head">Gigglegloom Conclave &middot; Licensing Office</div>'
    + '<div class="gg-form-title">Form 7-A: Application to Use the Gigglegloom</div>'
    + '<dl class="gg-form-rows"><dt>Required for</dt><dd>All use of the Gigglegloom within governed territories</dd>'
    + '<dt>Supporting documents</dt><dd>Form 7-B</dd>'
    + '<dt>Form 7-B requires</dt><dd>Form 7-A</dd>'
    + '<dt>Status</dt><dd>This has been noted. It has not been resolved.</dd></dl>'
    + '</div>';

  var spellbook = '<div class="gg-book" role="link" tabindex="0" onclick="navigate(\'spells\')" onkeydown="if(event.key===\'Enter\')navigate(\'spells\')">'
    + '<div class="gg-book-text"><div class="gg-book-title">Open the Spellbook</div>'
    + '<p><span id="gg-book-total">Every spell</span> known to practitioners across Anavale. Filter by type or level, or search by name.</p></div>'
    + '<div class="gg-book-counts">' + GIGGLEGLOOM_TYPES.map(function(t) {
        return '<span class="gg-book-count gg-c-' + t.id + '">' + ggIcon(t) + '<b data-gg-count="' + t.name + '"></b>' + esc(t.name) + '</span>';
      }).join('') + '</div>'
    + '<span class="gg-book-go" aria-hidden="true">&rarr;</span>'
    + '</div>';

  loadWikiSpells().then(function(spells) {
    var total = document.getElementById('gg-book-total');
    if (total) total.textContent = spells.length + ' spells';
    document.querySelectorAll('[data-gg-count]').forEach(function(b) {
      var name = b.getAttribute('data-gg-count');
      b.textContent = spells.filter(function(sp) { return (sp.types || []).indexOf(name) >= 0; }).length;
    });
  }).catch(function() {});

  var typeDots = GIGGLEGLOOM_TYPES.map(function(t) { return '<span class="gg-ib-type gg-c-' + t.id + '">' + ggIcon(t) + esc(t.name) + '</span>'; }).join('');

  renderMagazine(el, {
    template: 'none', crumbs: [{ label: 'Home', hash: 'home' }, { label: 'Gigglegloom' }],
    accent: 'mz-accent-gold',
    hero: { img: 'assets/images/lore/gigglegloom-whimsy.webp' },
    eyebrow: 'Magic',
    title: 'Gigglegloom',
    epithet: 'The living magical force woven through all things',
    lede: '<p>The <em>Gigglegloom</em> is what most people mean when they say "magic" in Anavale. Scholars, and the Gigglegloom Conclave\'s licensing department, would like it noted that this is an oversimplification they find professionally upsetting.</p>',
    sections: [
      ['How It Works', rules],
      ['The Four Types', types],
      ['The Types at a Glance', compare],
      ['The Paperwork', paperwork],
      ['The Spellbook', spellbook]
    ],
    infobox: {
      name: 'Gigglegloom',
      sub: 'The living magic of Anavale',
      rows: [
        ['What it is', 'A living force in all things'],
        ['Responds to', 'Emotion and intent'],
        ['Seen as', mzLink('color', 'Color') + '. Every colored thing holds a piece of it.'],
        ['Types', '<div class="gg-ib-types">' + typeDots + '</div>'],
        ['Licensed by', 'Gigglegloom Conclave']
      ]
    }
  });
  ggStartVideos(el);
}

function renderColor(el) {
  // The four stages, healthiest first. Text comes from this page's existing lore.
  var STAGES = [
    { key: 'vivid',  label: 'Vivid',  phase: 'Healthy',
      see: 'Full, bright color.',
      feel: 'Joy comes easily. Laughter arrives on time.' },
    { key: 'muted',  label: 'Muted',  phase: 'Early warning',
      see: 'Colors look a little dull.',
      feel: 'Most people live here without realizing anything is wrong.' },
    { key: 'faded',  label: 'Faded',  phase: 'Stage 1',
      see: 'Color is visibly washing out.',
      feel: 'Joy is harder to reach. Laughter arrives a moment late.' },
    { key: 'dimmed', label: 'Dimmed', phase: 'Stage 2',
      see: 'Full greyscale.',
      feel: 'Joy is not felt, only remembered. The light has gone out behind people\'s eyes.' }
  ];

  var stageCards = '<div class="clr-stages">' + STAGES.map(function(st, i) {
    return '<div class="clr-stage clr-stage--' + st.key + '">'
      + '<div class="clr-swatch" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>'
      + '<div class="clr-stage-body">'
        + '<div class="clr-stage-num">' + esc(st.phase) + '</div>'
        + '<div class="clr-stage-name">' + esc(st.label) + '</div>'
        + '<dl class="clr-stage-dl"><dt>You see</dt><dd>' + esc(st.see) + '</dd><dt>You feel</dt><dd>' + esc(st.feel) + '</dd></dl>'
      + '</div></div>';
  }).join('') + '</div>'
    + '<p class="clr-note">On every region, nation and town page you will find a <strong>Color health</strong> bar using this same scale. The outlined step is where that place is today.</p>';

  var whatIs = '<p>Every colored thing holds a fragment of the world\'s magic. This is not a metaphor. A red apple is alive with red in a way that a grey stone is not. When color drains out of a place, the magic and the joy drain with it.</p>'
    + '<blockquote class="nx-pull"><p>When the paint starts fading faster than it should, call the Wanderkeep. Don\'t wait until you can\'t remember why you painted it in the first place.</p><cite>Brightcreed practical wisdom, Caparia</cite></blockquote>';

  var SIGNS = [
    'Colors appear slightly muted.',
    'Food loses a quality you cannot quite name.',
    'Bumble Frogs go quiet.',
    'Hollowmoths appear in daylight.',
    'Animals go very still for no clear reason.',
    'A small, perfect black prism is carved somewhere it was not yesterday.'
  ];
  var TIERS = [['early', 'Early warning'], ['early', 'Early warning'], ['worry', 'Worrying'], ['worry', 'Worrying'], ['serious', 'Serious'], ['serious', 'Serious']];
  var signs = '<p>Listed from least to most worrying. The later the sign, the further the Dimming has already spread.</p><ol class="clr-signs">' + SIGNS.map(function(t, i) {
    return '<li><span class="clr-sign-n">' + (i + 1) + '</span><span class="clr-sign-t">' + esc(t) + '</span>'
      + '<span class="clr-sign-tag clr-sign-tag--' + TIERS[i][0] + '">' + TIERS[i][1] + '</span></li>';
  }).join('') + '</ol>';

  var undo = '<p><strong>Muted and Faded (Stage 1)</strong> can recover. Color comes back once whatever is causing the grey is removed.</p>'
    + '<p><strong>Dimmed (Stage 2)</strong> is very hard to undo. No spell and no item reverses it.</p>'
    + '<p>Some magic helps for a while. ' + mzLink('gigglegloom', 'Flamerage') + ' can force color back into a Faded place, but only briefly, and never into a Dimmed one. Featherflow may slow early Dimming just by being nearby. Neither is a cure. Lasting recovery only comes when the cause is gone.</p>';

  var noThird = '<p>There is no Stage 3. The Dimmed do not become something else. They simply remain, in a world they can no longer feel. Grey Fluffets still try to bring acorn gifts. The acorns are also grey.</p>'
    + '<p>This is the goal of those who cause the Dimming. Not conquest. Not cruelty for its own sake. Simply <em>quietude.</em></p>';

  renderMagazine(el, {
    template: 'none', crumbs: [{ label: 'Home', hash: 'home' }, { label: 'Color & The Dimming' }],
    accent: 'mz-accent-gold',
    hero: { art: '<div class="clr-hero-art" aria-hidden="true"></div>' },
    eyebrow: 'Magic',
    title: 'Color & The Dimming',
    epithet: 'What color means in Anavale, and what its absence means',
    lede: '<p>In Anavale, color is not decoration. It is the <span class="wiki-link" data-nav="gigglegloom" onclick="navigate(\'gigglegloom\')">Gigglegloom</span> made visible. Every place has a <strong>color health</strong>, from Vivid down to Dimmed, and it tells you how much joy and magic is left there.</p>',
    sections: [
      ['The Four Stages', stageCards],
      ['Why Color Matters', whatIs],
      ['Signs of the Dimming', signs],
      ['Can It Be Undone?', undo],
      ['After the Dimming', noThird]
    ],
    infobox: {
      name: 'Color Health',
      sub: 'At a glance',
      rows: [
        ['Source', 'The ' + mzLink('gigglegloom', 'Gigglegloom')],
        ['Stages', 'Vivid, Muted, Faded (Stage 1), Dimmed (Stage 2)'],
        ['Stage 1', 'Faded. Real color loss, still reversible.'],
        ['Stage 2', 'Dimmed. Full grey, very hard to undo.'],
        ['First sign', 'Colors look slightly dull'],
        ['Worst sign', 'A small black prism, newly carved']
      ]
    }
  });
}

var GOD_GLOOMS = { oro: ['bubbleseed', 'flamerage'], nara: ['featherflow'], thyun: ['steelfist'] };
var GOD_CFG = {
  oro:     { accent: 'var(--gold)',       faith: 'Brightcreed', faithHash: 'religion/brightcreed' },
  nara:    { accent: 'var(--green)',      faith: 'Brightcreed', faithHash: 'religion/brightcreed' },
  thyun:   { accent: 'var(--blue)',       faith: 'Stillkeep',   faithHash: 'religion/stillkeep'   },
  solvara: { accent: 'var(--purple)',     faith: 'Veilborn',    faithHash: 'religion/veilborn'    },
  grak:    { accent: 'var(--text-muted)', faith: null,          faithHash: null                   }
};

function renderGods(el) {
  var chars    = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  var godOrder = ['oro', 'nara', 'thyun', 'solvara', 'grak'];

  var cardsHtml = '';
  godOrder.forEach(function(godId) {
    var c = null;
    for (var i = 0; i < chars.length; i++) { if (chars[i].id === godId) { c = chars[i]; break; } }
    if (!c) return;
    var cfg    = GOD_CFG[godId] || {};
    var accent = cfg.accent || 'var(--gold)';
    var m      = (typeof GODS_META !== 'undefined' && GODS_META[godId]) ? GODS_META[godId] : {};
    var isGrak = godId === 'grak';

    var imgHtml = c.image
      ? '<div style="width:100%;border-radius:8px 8px 0 0;overflow:hidden;margin-bottom:1.25rem;">'
        + '<img loading="lazy" decoding="async" src="' + esc(anvMid(c.image)) + '" alt="' + esc(c.name) + '" '
        + 'style="width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center top;display:block;" '
        + 'onerror="this.parentElement.style.display=\'none\'">'
        + '</div>'
      : '';

    var faithHtml = cfg.faith
      ? '<div onclick="navigate(\'' + esc(cfg.faithHash) + '\')" style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border-mid);font-size:0.75rem;letter-spacing:0.15em;text-transform:uppercase;font-weight:700;color:var(--gold);text-decoration:underline;text-underline-offset:3px;cursor:pointer;">' + esc(cfg.faith) + '</div>'
      : '<div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border-mid);font-size:0.72rem;letter-spacing:0.15em;text-transform:uppercase;color:var(--ink-faint);font-style:italic;">No worshippers</div>';

    var cardStyle = 'background:var(--parchment-light);border-radius:var(--card-radius);border:1px solid var(--border-mid);border-left:4px solid ' + accent + ';overflow:hidden;display:flex;flex-direction:column;';
    if (isGrak) cardStyle = 'background:var(--surface-3);border-radius:var(--card-radius);border:1px solid var(--border);border-left:3px solid var(--text-faint);overflow:hidden;display:flex;flex-direction:column;';

    cardsHtml += '<div style="' + cardStyle + '">'
      + imgHtml
      + '<div class="god-card-body' + (c.image ? ' has-image' : '') + '">'
      + '<div class="god-card-name' + (c.image ? ' has-image' : '') + '"><span class="wiki-link" data-nav="character/' + esc(c.id) + '" onclick="navigate(\'character/' + esc(c.id) + '\')">' + esc(c.name) + '</span></div>'
      + '<div style="font-size:0.7rem;letter-spacing:0.15em;text-transform:uppercase;font-weight:700;color:' + accent + ';margin-bottom:0.75rem;">' + esc(m.domain || '') + '</div>'
      + '<p style="font-size:0.94rem;line-height:1.78;color:var(--text);margin:0;">' + esc(c.player_knowledge || c.summary || '') + '</p>'
      + faithHtml
      + '</div></div>';
  });

  var partitionHtml = loreArt('partition', 'The Partition') + '<div class="pull-quote">'
    + '"Before the world had color, there were three gods. Then came the Partition — and there were five. One of them is what the trouble is."'
    + '<cite>— The Stillkeep, opening meditation</cite></div>'
    + '<p>The <strong>Partition</strong> is the central divine event of Anavale. Oro, Nara, and Grak were balanced — until Grak developed grief over impermanence and confronted Nara. Their collision fractured everything: Thyun and Solvara were sheared from Nara as fully independent gods. Nara survived, smaller. Grak was emptied of everything except hunger for control. What remained of Grak is not spoken of.</p>'
    + '<p>Three faiths have built their entire understanding of the world around this event — and reached very different conclusions about what it means.</p>';

  var religionCardsHtml = '<div class="entry-grid" style="margin-top:1rem;">'
    + '<div class="entry-card" onclick="navigate(\'religion/brightcreed\')" style="cursor:pointer;border-left:4px solid var(--gold);"><div class="entry-name">Brightcreed</div><div class="entry-tag">Oro · Nara · The Light of the World</div><div class="entry-body">Joy is an act of defiance. Color is proof the world is still alive. Grak\'s grief grew from a flaw that was always there — the Partition was inevitable.</div></div>'
    + '<div class="entry-card" onclick="navigate(\'religion/stillkeep\')" style="cursor:pointer;border-left:4px solid var(--blue);"><div class="entry-name">Stillkeep</div><div class="entry-tag">Thyun · Memory · The Long View</div><div class="entry-body">The Partition was preventable. Grak\'s grief was legitimate. The world that exists now is the result of a failure to listen — and we must remember that.</div></div>'
    + '<div class="entry-card" onclick="navigate(\'religion/veilborn\')" style="cursor:pointer;border-left:4px solid var(--purple);"><div class="entry-name">Veilborn</div><div class="entry-tag">Solvara · Shadow · Hidden Truth</div><div class="entry-body">Solvara knows what actually happened at the Partition and has told no one. The Veilborn consider this correct.</div></div>'
    + '</div>';

  renderListPage(el, {
    category: 'Theology', title: 'Gods of Anavale', subtitle: 'Five gods shaped this world. Four of them are still trying to save it.',
    art: LIST_ART.gods, counts: [['Gods', 5], ['Faiths', 3]],
    sections: [
      ['The Partition', '<div class="wiki-body">' + partitionHtml + '</div>'],
      ['The Gods', '<div class="gods-grid">' + cardsHtml + '</div>'],
      ['Three Ways of Understanding', '<p>The gods are real. The disagreement is about what that means.</p>' + religionCardsHtml]
    ]
  });
}

function renderRumors(el) {
  var rumors = [
    { source: 'Aurentum City — merchant quarter, overheard',
      text: '"The Queen\'s gowns have been looking different lately. The court says it\'s the dye lots. Three seamstresses have been dismissed this month. I\'ve been buying from that dyer for twelve years. The dye is fine."' },
    { source: 'Eastern Caparia road — traveller\'s account',
      text: '"Someone left a black prism carved into the doorframe of the old mill on the east road, just past Bumbleton. Nobody saw who did it. The miller moved out the next morning. Didn\'t take anything with him. The mill has been empty for three weeks."' },
    { source: 'Jani Forest, Caparia — Brightcreed ranger report',
      text: '"The Bumble Frogs in the southern Jani Forest have gone quiet. All of them. Over a stretch of about two miles. The frogs north of the line are fine. The frogs south of the line are silent. The line didn\'t exist a month ago."' },
    { source: 'Prismhold — Formery clerk, unofficial communication',
      text: '"We received a form this week in a script none of our senior staff could read. We sent it to the Stillkeep. They sent it back with a note saying the script predates the current calendar system by a significant margin. The interesting part: the form was a renewal. Someone is renewing something."' },
    { source: 'Reveltown, northwest Caparia — festival attendee',
      text: '"A Hollowmoth appeared in the middle of the Dawnburst celebration last week. In the festival district. In full afternoon light. It landed on a child\'s shoulder and stayed there for almost an hour. The child said it felt sad. Not scared — sad."' },
    { source: 'Sunharbor docks, Sohot — dockworker, unnamed',
      text: '"Three Kindpact inspectors came through the lower docks last week and they weren\'t inspecting the usual things. They were asking about water color. Whether we\'d noticed Ashcreek looking different. I told them no. They wrote it down and looked like that wasn\'t the answer they were hoping for."' },
    { source: 'Nombi — Tumblesnow town notice board',
      text: '"The Aurora Moths didn\'t fly last night. The aurora was visible. Bright, actually. The moths were present — they were on the branches, wings closed, watching. They just didn\'t fly. Old Morra says she\'s never seen that in seventy years of moth-watching."' }
  ];

  var rumorHtml = rumors.map(function(r) {
    return '<div class="rumor-entry">'
      + '<div class="rumor-source">Source: ' + esc(r.source) + '</div>'
      + '<div class="rumor-text">' + esc(r.text) + '</div>'
      + '</div>';
  }).join('');

  var intro = '<p>The following accounts have been gathered from various sources across Pogglewog. The editorial committee takes no responsibility for their accuracy. The editorial committee does note, however, that several rumors from the previous edition that were considered implausible have since been confirmed.</p>';
  renderListPage(el, {
    category: 'Hearsay', title: 'Rumours & Hearsay', subtitle: 'Unverified. Potentially significant. Definitely interesting.',
    art: LIST_ART.rumors, counts: [['Rumours', rumors.length]],
    sections: [['', '<div class="wiki-body">' + intro + '<div class="rumor-grid">' + rumorHtml + '</div></div>']]
  });
}

// Every visible creature together, grouped by tier
// ══ PARENT PAGES ═════════════════════════════════════════════════════════════
// Every entry URL (#org/<id>) has a parent (#org) that lists what is under it.
// A group mostly without pictures gets small rows instead of big letter tiles
function indexCards(type, list) {
  var pictured = list.filter(function(x) { return x.image && getVisibility(x) !== 'teaser'; }).length;
  var compact = pictured * 2 < list.length;
  return '<div class="nx-creatures nx-creatures--grid' + (compact ? ' is-compact' : '') + '">' + list.map(function(x) {
    var hash = type + '/' + x.id, vis = getVisibility(x);
    var art = x.image && vis !== 'teaser'
      ? '<img src="' + esc(anvThumb(x.image)) + '" alt="" loading="lazy" decoding="async">'
      : '<div class="nx-creature-ph" aria-hidden="true">' + esc(navSortName(x.name).charAt(0)) + '</div>';
    return '<figure class="nx-creature" data-nav="' + esc(hash) + '" onclick="navigate(\'' + esc(hash) + '\')">'
      + art + '<figcaption>' + navLabel(x.name, vis) + '</figcaption></figure>';
  }).join('') + '</div>';
}

// groups: [[heading or '', rows]]; empty groups are left out
function renderIndexPage(el, type, category, title, subtitle, groups, crumbs) {
  var shown = groups.filter(function(g) { return g[1].length; });
  var total = shown.reduce(function(n, g) { return n + g[1].length; }, 0);
  var counts = [['Entries', total]].concat(shown.filter(function(g) { return g[0]; })
    .map(function(g) { return [g[0], g[1].length]; }));
  renderListPage(el, {
    category: category, title: title, subtitle: subtitle, art: LIST_ART[type], crumbs: crumbs, counts: counts,
    sections: shown.map(function(g) { return [g[0], indexCards(type, g[1].slice().sort(navByName))]; })
  });
}

function indexRows(list) {
  return (list || []).filter(function(x) { return getVisibility(x) !== 'hidden'; });
}

// Split rows into groups by defs [[heading, test]]; the leftovers go last
function indexGroups(rows, defs, otherLabel) {
  var left = rows;
  var groups = defs.map(function(d) {
    var hit = left.filter(d[1]);
    left = left.filter(function(x) { return hit.indexOf(x) < 0; });
    return [d[0], hit];
  });
  groups.push([otherLabel || 'Others', left]);
  return groups;
}

function indexByRegion(rows) {
  var regions = typeof REGIONS !== 'undefined' ? REGIONS : [];
  return indexGroups(rows, ['caparia', 'jugabi', 'nombi', 'sohot'].map(function(id) {
    var r = mzFind(regions, id);
    return [r ? r.name : titleCase(id), function(x) { return x.region === id; }];
  }), 'Elsewhere');
}

var CHARACTER_GROUPS = [
  ['Gods',                   ['god']],
  ['Leaders',                ['leader', 'faction-leader']],
  ['People of Anavale',      ['npc', 'npc-ally', 'npc-neutral']],
  ['Notable Creatures',      ['creature-notable', 'companion']],
  ['Figures from History',   ['historical']]
];

var INDEX_PAGES = {
  region: function(el) {
    renderIndexPage(el, 'region', 'Places', 'Regions of Pogglewog', 'The four regions of the continent.',
      [['', indexRows(typeof REGIONS !== 'undefined' ? REGIONS.map(function(r) {
        // The region rows have no picture of their own; the landscapes are files
        return { id: r.id, name: r.name, player_facing: true,
                 image: 'assets/images/regions/img-' + r.id + '-landscape.webp' };
      }) : [])]]);
  },
  nation: function(el) {
    renderIndexPage(el, 'nation', 'Places', 'Nations of Anavale', 'Every nation the Compendium knows, by region.',
      indexByRegion(indexRows(typeof NATIONS !== 'undefined' ? NATIONS : [])));
  },
  city: function(el) {
    renderIndexPage(el, 'city', 'Places', 'Cities and Towns', 'Settlements across Pogglewog, by region.',
      indexByRegion(indexRows(typeof CITIES !== 'undefined' ? CITIES : [])));
  },
  poi: function(el) {
    renderIndexPage(el, 'poi', 'Places', 'Landmarks & Points of Interest', 'Places worth finding, by region.',
      indexByRegion(indexRows(typeof POIS !== 'undefined' ? POIS : [])));
  },
  org: function(el) {
    renderIndexPage(el, 'org', 'Organizations', 'Organizations of Anavale', 'Governments, guilds, orders and the rest.',
      indexGroups(indexRows(typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : []), ORG_KINDS.map(function(k) {
        return [k.label, function(o) { return k.types.indexOf(o.type || o.org_type || '') >= 0; }];
      }), 'Other'));
  },
  character: function(el) { renderPeoplePage(el); },
  species: function(el) {
    var list = (typeof SPECIES !== 'undefined' ? SPECIES : []).filter(function(s) { return s.player_facing !== false; });
    renderIndexPage(el, 'species', 'People of Anavale', 'The Peoples of Anavale', 'Who you might meet on the road.',
      // species.player_facing defaults to shown, unlike the other tables
      [['', list.map(function(s) { return { id: s.id, name: s.name, player_facing: true }; })]]);
  },
  lore: function(el) {
    var rows = indexRows(typeof CONCEPTS !== 'undefined' ? CONCEPTS : []);
    var kinds = rows.map(function(c) { return titleCase(c.category || 'Lore'); })
      .filter(function(k, i, a) { return a.indexOf(k) === i; }).sort();
    renderIndexPage(el, 'lore', 'Lore', 'Lore of Anavale', 'Traditions, events and ideas.',
      indexGroups(rows, kinds.map(function(k) {
        return [k, function(c) { return titleCase(c.category || 'Lore') === k; }];
      })));
  }
};

// ── People: search and filters, like the Items page (DM 2027-01-01) ─────
// A rumoured person is found by name and type only, so a filter never tells
// more about them than their own page does.
var _pp = null;

// Veilstepped are left out on purpose: they pass as other peoples, so a
// filter for them would give one away
var PP_PEOPLES = [
  ['brightblood', 'Brightblood (aasimar)'], ['duskborn', 'Duskborn (tiefling)'],
  ['glimmerkin', 'Glimmerkin (gnome)'], ['hearthbound', 'Hearthbound (halfling)'],
  ['rootwalker', 'Rootwalker (orc)'], ['scalegrace', 'Scalegrace (dragonborn)'],
  ['solmeri', 'Solmeri (human)'], ['stonemarked', 'Stonemarked (dwarf)'],
  ['tallwalker', 'Tallwalker (goliath)'], ['verdathi', 'Verdathi (elf)']
];

function ppPeople(c) {
  var v = String(c.vis_species || '').toLowerCase();
  if (v === 'human') return 'solmeri';
  var hit = PP_PEOPLES.filter(function(p) { return v.indexOf(p[0]) === 0; })[0];
  return hit ? hit[0] : '';
}

// Towns and regions a person is tied to: their listed places, and any town
// or region named in the location their page shows
function ppPlaces(c) {
  var cities  = indexRows(typeof CITIES !== 'undefined' ? CITIES : []);
  var nations = indexRows(typeof NATIONS !== 'undefined' ? NATIONS : []);
  var pois    = indexRows(typeof POIS !== 'undefined' ? POIS : []);
  var plain = function(s) { return String(s || '').toLowerCase().replace(/-/g, ' '); };
  var where = plain(c.location);
  var towns = [], regions = [];
  function addRegion(r) { if (r && regions.indexOf(r) < 0) regions.push(r); }
  function addTown(t) { if (towns.indexOf(t) < 0) towns.push(t); addRegion(t.region); }
  (Array.isArray(c.associated) ? c.associated : []).forEach(function(a) {
    var hit = a.collection === 'cities' ? mzFind(cities, a.id)
      : a.collection === 'nations' ? mzFind(nations, a.id)
      : a.collection === 'pois' ? mzFind(pois, a.id) : null;
    if (!hit) return;
    if (a.collection === 'cities') addTown(hit); else addRegion(hit.region);
  });
  cities.forEach(function(t) { if (where.indexOf(plain(t.name)) >= 0) addTown(t); });
  nations.forEach(function(n) { if (where.indexOf(plain(n.name)) >= 0) addRegion(n.region); });
  ['caparia', 'jugabi', 'nombi', 'sohot'].forEach(function(r) { if (where.indexOf(r) >= 0) addRegion(r); });
  return { towns: towns, regions: regions };
}

function ppRows() {
  return indexRows(typeof CHARACTERS !== 'undefined' ? CHARACTERS : []).map(function(c) {
    var open = getVisibility(c) !== 'teaser';
    var places = open ? ppPlaces(c) : { towns: [], regions: [] };
    var group = CHARACTER_GROUPS.filter(function(g) { return g[1].indexOf(c.category) >= 0; })[0];
    return {
      c: c,
      type: group ? group[0] : 'Others',
      people: open ? ppPeople(c) : '',
      towns: places.towns,
      regions: places.regions,
      text: (open ? [c.name, c.role, c.location, c.affiliation, c.summary] : [c.name]).join(' ').toLowerCase()
    };
  });
}

function renderPeoplePage(el) {
  _pp = _pp || { q: '', type: '', region: '', town: '', people: '' };
  var rows = ppRows();
  var regionNames = typeof REGIONS !== 'undefined' ? REGIONS : [];

  var towns = [];
  rows.forEach(function(r) { r.towns.forEach(function(t) { if (towns.indexOf(t) < 0) towns.push(t); }); });

  // Only offer choices that someone matches
  var choices = {
    type: CHARACTER_GROUPS.map(function(g) { return [g[0], g[0]]; }).concat([['Others', 'Others']])
      .filter(function(o) { return rows.some(function(r) { return r.type === o[0]; }); }),
    region: ['caparia', 'jugabi', 'nombi', 'sohot']
      .filter(function(id) { return rows.some(function(r) { return r.regions.indexOf(id) >= 0; }); })
      .map(function(id) { var r = mzFind(regionNames, id); return [id, r ? r.name : titleCase(id)]; }),
    town: towns.sort(navByName).map(function(t) { return [t.id, navSortName(t.name)]; }),
    people: PP_PEOPLES.filter(function(p) { return rows.some(function(r) { return r.people === p[0]; }); })
  };
  var field = function(key, label) {
    return '<div class="it-field it-field-cat"><label for="pp-' + key + '">' + label + '</label>'
      + '<select class="it-select" id="pp-' + key + '" data-pp="' + key + '"><option value="">All</option>'
      + choices[key].map(function(o) {
          return '<option value="' + esc(o[0]) + '"' + (o[0] === _pp[key] ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
        }).join('')
      + '</select></div>';
  };

  renderListPage(el, {
    category: 'People', title: 'Characters of Anavale',
    subtitle: 'The people, gods and notable creatures you have heard of',
    sections: [['', '<div class="wiki-body"><div class="it-lib">'
      + '<div class="it-filters pp-filters">'
      + '<div class="it-field"><label for="pp-search">Search</label><input class="it-input" id="pp-search" data-pp="q" placeholder="Search people&#8230;" value="' + esc(_pp.q) + '"></div>'
      + field('type', 'Type') + field('region', 'Region') + field('town', 'Town') + field('people', 'People')
      + '</div>'
      + '<div class="it-count"><span id="pp-count" role="status"></span> <a href="#character" id="pp-clear" hidden>Clear filters</a></div>'
      + '<div id="pp-list"></div></div></div>']]
  });

  function draw() {
    var q = _pp.q.trim().toLowerCase();
    var hits = rows.filter(function(r) {
      return (!_pp.type || r.type === _pp.type)
        && (!_pp.region || r.regions.indexOf(_pp.region) >= 0)
        && (!_pp.town || r.towns.some(function(t) { return t.id === _pp.town; }))
        && (!_pp.people || r.people === _pp.people)
        && (!q || r.text.indexOf(q) >= 0);
    });
    document.getElementById('pp-count').textContent = hits.length + (hits.length === 1 ? ' person' : ' people');
    document.getElementById('pp-clear').hidden = !Object.keys(_pp).some(function(k) { return _pp[k]; });
    document.getElementById('pp-list').innerHTML = choices.type.map(function(o) {
      var list = hits.filter(function(r) { return r.type === o[0]; }).map(function(r) { return r.c; }).sort(navByName);
      return list.length ? '<h2 class="pp-head">' + esc(o[0]) + '</h2>' + indexCards('character', list) : '';
    }).join('') || '<p>No one matches these filters.</p>';
  }

  el.querySelectorAll('[data-pp]').forEach(function(input) {
    input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', function() {
      _pp[input.getAttribute('data-pp')] = input.value;
      draw();
    });
  });
  document.getElementById('pp-clear').addEventListener('click', function(e) {
    e.preventDefault();
    Object.keys(_pp).forEach(function(k) { _pp[k] = ''; });
    el.querySelectorAll('[data-pp]').forEach(function(input) { input.value = ''; });
    draw();
  });
  draw();
}

// The Bestiary, whole or one group of it (#creature/common)
function renderBestiary(el, groupKey, regionId) {
  // People with stat blocks (tier "humanoid") are not creatures
  var seen = indexRows(typeof CREATURES !== 'undefined' ? CREATURES : []).filter(function(c) { return c.tier !== 'humanoid'; });
  var region = regionId && mzFind(typeof REGIONS !== 'undefined' ? REGIONS : [], regionId);
  var where = regionId ? (region ? region.name : titleCase(regionId)) : '';
  if (regionId) seen = seen.filter(function(c) { return (c.regions || []).indexOf(regionId) >= 0; });
  var groups = indexGroups(seen, TIER_GROUPS.map(function(g) {
    return [g.label, function(c) { return g.tiers.indexOf(c.tier) >= 0; }];
  }));
  var one = TIER_GROUPS.filter(function(g) { return g.key === groupKey; })[0];
  if (one) {
    renderIndexPage(el, 'creature', 'Bestiary', one.label + ' Creatures' + (where ? ' of ' + where : ''), null,
      [['', groups.filter(function(g) { return g[0] === one.label; })[0][1]]],
      [{ label: 'Creatures', hash: 'creatures' }, { label: one.label, hash: 'creature/' + one.key }]
        .concat(where ? [{ label: where, hash: 'creature/' + one.key + '/' + regionId }] : []));
  } else {
    renderIndexPage(el, 'creature', 'Bestiary', 'Creatures of Anavale', 'Every creature the Compendium has met so far.', groups);
  }
}

function isFaithLeader(c) {
  return c.category === 'leader' && (c.associated || []).some(function(a) { return a.collection === 'religions'; });
}

// The leader's faith and home, kept short for the line above their name
function faithLeaderTags(c) {
  var rels = typeof RELIGIONS !== 'undefined' ? RELIGIONS : [];
  var link = (c.associated || []).filter(function(a) { return a.collection === 'religions'; })[0];
  var faith = link ? mzFind(rels, link.id) : null;
  var home = String(c.location || '').split(/[,;]/)[0].replace(/^.* library at /, '').trim();
  return [faith ? faith.name : '', home].filter(Boolean);
}

// One row per leader: large portrait, then who they are and how they lead
function faithLeadersHtml(id, notes, facts) {
  var list = getAssociatedCharacters('religions', id).filter(isFaithLeader);
  if (!list.length) return '';
  return '<div class="faith-leaders">' + list.map(function(c) {
    var go = ' data-nav="character/' + esc(c.id) + '" onclick="navigate(\'character/' + esc(c.id) + '\')"';
    var art = c.image
      ? '<img class="faith-leader-art" src="' + esc(anvMid(c.image)) + '" alt="' + esc(c.name) + '" loading="lazy" decoding="async"' + go + '>'
      : '<div class="faith-leader-art nx-creature-ph"' + go + '>' + esc(c.name.charAt(0)) + '</div>';
    var how = (notes && notes[c.id]) || c.player_knowledge || '';
    var fact = (facts && facts[c.id]) || {};
    return '<article class="faith-leader">' + art + '<div class="faith-leader-text">'
      + (fact.kicker ? '<div class="faith-kicker">' + esc(fact.kicker) + '</div>' : '')
      + '<div class="faith-leader-name"' + go + '><span class="wiki-link">' + navLabel(c.name, getVisibility(c)) + '</span></div>'
      + '<div class="faith-leader-role">' + esc(c.role || '') + '</div>'
      + (fact.race || fact.age ? '<dl class="faith-leader-facts">'
        + (fact.race ? '<dt>Race</dt><dd>' + esc(fact.race) + '</dd>' : '')
        + (fact.age ? '<dt>Age</dt><dd>' + esc(fact.age) + '</dd>' : '') + '</dl>' : '')
      + mzText(how) + '</div></article>';
  }).join('') + '</div>';
}

var FAITH_GLOOMS = {
  brightcreed: ['bubbleseed', 'flamerage', 'featherflow'],
  stillkeep: ['steelfist'],
  veilborn: ['bubbleseed', 'featherflow', 'steelfist', 'flamerage']
};
function loreArt(file, label) {
  return '<img class="lore-art" src="assets/images/lore/' + file + '.webp" alt="' + esc(label) + '" loading="lazy" decoding="async">';
}
function gloomArt(ids) {
  return '<div class="gloom-art">' + (ids || []).map(function(id) {
    var t = GIGGLEGLOOM_TYPES.filter(function(x) { return x.id === id; })[0];
    if (!t) return '';
    return '<figure data-nav="gigglegloom/' + id + '" onclick="navigate(\'gigglegloom/' + id + '\')">' + loreArt(id + '-v2', t.name) + '<figcaption><span class="wiki-link">' + esc(t.name) + '</span></figcaption></figure>';
  }).join('') + '</div>';
}

// Line icons for worship practices, picked by the practice's own words
var PRACTICE_ICONS = [
  [/color maintenance/i, '<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-3 0-4 2-4 4s-1 3-2 3c2 2 9 2 9-4"/>'],
  [/bounty|food/i, '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>'],
  [/lighting|candle/i, '<path d="M12 2c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z"/><path d="M9 13h6v8H9z"/><path d="M6 21h12"/>'],
  [/calendar|revel/i, '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v4M10 15h4"/>'],
  [/pilgrimage/i, '<path d="M2 20l7-12 4 6 3-4 6 10z"/><circle cx="17" cy="5" r="2"/>'],
  [/transcription/i, '<path d="M20 4C12 5 7 10 5 19c5-1 12-4 15-15z"/><path d="M4 21l8-9"/>'],
  [/listening/i, '<path d="M6 9a6 6 0 0 1 12 0c0 4-4 4-4 8a3 3 0 0 1-6 0"/><path d="M9 9a3 3 0 0 1 6 0"/>'],
  [/witness|vaultkeeper/i, '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
  [/slow question/i, '<path d="M6 3h12M6 21h12M7 3c0 5 4 6 5 9 1-3 5-4 5-9M7 21c0-5 4-6 5-9 1 3 5 4 5 9"/>'],
  [/veilmoot/i, '<path d="M4 6c3-2 13-2 16 0 0 8-4 12-8 13-4-1-8-5-8-13z"/><path d="M8 11h2M14 11h2"/>'],
  [/members/i, '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l3-3"/>'],
  [/dimming/i, '<path d="M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z"/>']
];
function faithPracticesHtml(list) {
  var intro = '', items = '';
  list.forEach(function(p) {
    var m = p.match(/^(.{3,40}?)\s+\u2014\s+([\s\S]+)$/), k = p.match(/^(Confirmed|Inferred):\s+([\s\S]+)$/);
    if (!m && !k) { intro += '<p>' + esc(p) + '</p>'; return; }
    var body = m ? m[2] : k[2];
    body = body.charAt(0).toUpperCase() + body.slice(1);
    var hit = PRACTICE_ICONS.filter(function(i) { return i[0].test(m ? m[1] : body); })[0];
    items += '<li class="faith-practice"><svg class="faith-practice-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + (hit ? hit[1] : '<circle cx="12" cy="12" r="8"/>') + '</svg><div>'
      + (m ? '<h4>' + esc(m[1]) + '</h4>' : '<div class="faith-practice-tag">' + esc(k[1]) + '</div>')
      + '<p>' + esc(body) + '</p></div></li>';
  });
  return intro + '<ul class="faith-practices">' + items + '</ul>';
}

// A wide painting, then what the creature is and why the faith cares
function faithSacredHtml(creatures, sacred) {
  var all = typeof CREATURES !== 'undefined' ? CREATURES : [];
  var rows = (sacred && sacred.length) ? sacred : (creatures || []).map(function(c) { return { id: c.id, why: c.description }; });
  return rows.map(function(r) {
    var c = mzFind(all, r.id);
    if (!c || getVisibility(c) === 'hidden') return '';
    var go = ' data-nav="creature/' + esc(c.id) + '" onclick="navigate(\'creature/' + esc(c.id) + '\')"';
    var art = sacred && sacred.length ? 'assets/images/lore/sacred-' + c.id + '.webp' : c.image;
    return '<article class="faith-feature">'
      + (art ? '<img class="lore-art" src="' + esc(art) + '" alt="' + esc(c.name) + '" loading="lazy" decoding="async"' + go + '>' : '')
      + (r.kicker ? '<div class="faith-kicker">' + esc(r.kicker) + '</div>' : '')
      + '<div class="faith-feature-name"' + go + '><span class="wiki-link">' + esc(c.name) + '</span></div>'
      + '<p>' + esc(r.why || '') + '</p></article>';
  }).join('');
}

// Nation painting with its emblem laid over the edge, then plain facts
function faithNationHtml(n) {
  var x = n.extra_data || {};
  var go = ' data-nav="nation/' + esc(n.id) + '" onclick="navigate(\'nation/' + esc(n.id) + '\')"';
  var facts = [['Led by', x.government_body], ['Daily life', n.culture], ['Gigglegloom', n.gigglegloom_relationship]]
    .filter(function(f) { return f[1]; })
    .map(function(f) { return '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('');
  var customs = (x.customs || []).map(function(t) { return '<li>' + esc(t) + '</li>'; }).join('');
  return '<article class="faith-feature faith-nation">'
    + (n.image ? '<img class="lore-art" src="' + esc(n.image) + '" alt="' + esc(n.name) + '" loading="lazy" decoding="async"' + go + '>' : '')
    + '<img class="faith-emblem" src="' + esc(faithSigil(n.id)) + '" alt="' + esc(n.name) + ' emblem" loading="lazy" onerror="this.style.display=\'none\'">'
    + '<div class="faith-kicker">' + esc([n.government, titleCase(n.region || '')].filter(Boolean).join(' \u00B7 ')) + '</div>'
    + '<div class="faith-feature-name"' + go + '><span class="wiki-link">' + esc(n.name) + '</span></div>'
    + '<p>' + esc(n.summary || '') + '</p>'
    + (facts ? '<dl class="faith-facts">' + facts + '</dl>' : '')
    + (customs ? '<h4>Customs</h4><ul>' + customs + '</ul>' : '')
    + '</article>';
}

function faithSigil(id) { return 'assets/images/sigils/sigil-' + id + '.svg'; }

// Overview of every visible faith, with the gods each one follows
function renderFaiths(el) {
  var all = typeof RELIGIONS !== 'undefined' ? RELIGIONS : [];
  var cards = all.filter(function(r) { return getVisibility(r) !== 'hidden'; })
    .sort(function(a, b) { return a.name.localeCompare(b.name); })
    .map(function(r) {
      var gods = String(r.deity || '').split(',').filter(Boolean)
        .map(function(g) { return titleCase(g.trim()); }).join(' and ');
      return '<div class="entry-card faith-card" data-nav="religion/' + esc(r.id) + '" onclick="navigate(\'religion/' + esc(r.id) + '\')">'
        + (r.image ? '<img class="faith-card-art" src="' + esc(anvMid(r.image)) + '" alt="" loading="lazy" decoding="async">' : '')
        + '<img class="faith-card-sigil" src="' + esc(faithSigil(r.id)) + '" alt="" onerror="this.style.display=\'none\'">'
        + '<div class="entry-name">' + navLabel(r.name, getVisibility(r)) + '</div>'
        + (gods ? '<div class="entry-tag">' + esc(gods) + '</div>' : '')
        + '<div class="entry-body">' + esc(r.summary || '') + '</div></div>';
    }).join('');
  renderMagazine(el, {
    template: 'list',
    accent: 'mz-accent-gold',
    hero: { img: LIST_ART.faiths, caption: '' },
    eyebrow: 'Theology',
    title: 'Faith & Religion',
    epithet: 'The same gods, understood in very different ways.',
    lede: '<p>Five gods shaped <strong>Anavale</strong>, and the faiths that follow them disagree about what the Partition meant. Read about <a class="wiki-link" href="#gods">the gods themselves</a>, or choose a faith.</p>',
    sections: [['The Faiths', '<div class="entry-grid">' + cards + '</div>']],
    infobox: { name: 'Faith & Religion', sub: 'Theology', rows: [['Faiths', String(all.filter(function(r) { return getVisibility(r) !== 'hidden'; }).length)]] }
  });
}

// The Spellbook mirrors the character sheet's spell library (sheet/next/v2),
// minus the parts that belong to one character (favorites, prepared).
function renderSpellsPage(el) {
  _sb = { q: '', type: '', lv: '', ct: '', sk: 'name', sd: 1, open: {} };
  var lib = '<div class="wiki-body"><div class="sb-lib">'
    + '<div class="sb-filters">'
    + '<label class="sb-search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'
    + '<input id="sb-search" type="text" placeholder="Search name, school or what it does" aria-label="Search spells"></label>'
    + '<select class="sb-sel" id="sb-lv" aria-label="Level"><option value="">All levels</option><option value="0">Cantrips</option>'
    + [1,2,3,4,5,6,7,8,9].map(function(n){ return '<option value="' + n + '">Level ' + n + '</option>'; }).join('') + '</select>'
    + '<select class="sb-sel" id="sb-ct" aria-label="Casting time"><option value="">Any casting time</option><option value="Action">Action</option><option value="Bonus">Bonus action</option><option value="Reaction">Reaction</option><option value="Minute">1 minute or longer</option></select>'
    + '</div>'
    + '<div class="sb-tabs" id="sb-types"><button type="button" class="sb-tab on" data-type="">All types</button>'
    + SB_TYPES.map(function(t){ return '<button type="button" class="sb-tab sb-t-' + t.toLowerCase() + '" data-type="' + t + '">' + t + '</button>'; }).join('')
    + '</div>'
    + '<div class="sb-count" id="sb-count" role="status"></div>'
    + '<div class="sb-grid sb-head" id="sb-head"></div>'
    + '<div id="sb-list"><div class="sb-empty">Opening the spellbook&hellip;</div></div>'
    + '</div></div>';

  renderListPage(el, {
    category: 'Magic', title: 'Gigglegloom Spellbook', subtitle: 'Known spells of Anavale\'s practitioners',
    sections: [['', lib]]
  });
  initSpellbook();
}

// The Items page mirrors the Inventory table on the character sheet, minus
// the parts that belong to one character.
var IT_ICONS = { weapon: '&#9876;&#65039;', armor: '&#128737;&#65039;', shield: '&#128737;&#65039;', consumable: '&#129514;', tool: '&#128295;', accessory: '&#128141;', food: '&#127830;' };
var IT_COLS = [['', ''], ['name', 'Name'], ['category', 'Category'], ['price', 'Price'], ['weight', 'Weight (lb)'], ['', 'Specs'], ['', 'Description']];
var _it = null;

function itCategory(i) { return String(i.category || 'other').toLowerCase().replace(/_/g, ' '); }

// Only the coins that are actually there, like the sheet: 2g, 5s, 1g 5s.
function itPrice(i) {
  var cp = Math.round((parseFloat(i.cost_gp) || 0) * 100);
  if (!cp) return '&mdash;';
  var g = Math.floor(cp / 100), s = Math.floor((cp % 100) / 10), c = cp % 10, out = [];
  if (g) out.push('<span class="it-price-g">' + g + 'g</span>');
  if (s) out.push('<span class="it-price-s">' + s + 's</span>');
  if (c) out.push('<span class="it-price-c">' + c + 'c</span>');
  return out.join(' ');
}

function itSpecs(i) {
  var cat = itCategory(i);
  if (cat === 'armor' && i.base_ac != null) return 'AC ' + esc(String(i.base_ac));
  if (cat === 'shield' && i.ac_bonus != null) return 'AC +' + esc(String(i.ac_bonus));
  if (cat === 'weapon' && i.damage_dice) {
    return esc(i.damage_dice + (i.damage_type ? ' (' + i.damage_type + ')' : ''))
      + (i.mastery ? '<span class="it-mastery">Mastery: ' + esc(i.mastery) + '</span>' : '');
  }
  return '&mdash;';
}

function itVisible() {
  return (typeof ITEMS !== 'undefined' ? ITEMS : []).filter(function(i) { return getVisibility(i) !== 'hidden'; });
}

function itRowHtml(i) {
  var teaser = getVisibility(i) === 'teaser';
  var cat = itCategory(i), label = esc(titleCase(cat));
  var price = teaser ? '&mdash;' : itPrice(i);
  var weight = teaser ? '&mdash;' : esc(String(parseFloat(i.weight_lb) || 0));
  var specs = teaser ? '&mdash;' : itSpecs(i);
  var desc = i.summary || (teaser ? '' : i.read_aloud || i.description) || '';
  var thumb = i.image
    ? '<img class="it-thumb" src="' + esc(anvThumb(i.image)) + '" alt="" loading="lazy">'
    : '<span class="it-thumb" aria-hidden="true">' + (IT_ICONS[cat] || '&#128230;') + '</span>';
  return '<tr>'
    + '<td class="it-thumb-cell">' + thumb + '</td>'
    + '<td class="it-name"><a href="#item/' + esc(i.id) + '">' + esc(i.name) + '</a></td>'
    + '<td class="it-tight">' + label + '</td>'
    + '<td class="it-tight">' + price + '</td>'
    + '<td class="it-tight">' + weight + '</td>'
    + '<td class="it-specs">' + specs + '</td>'
    + '<td class="it-meta"><span>' + label + '</span><span><em>Price</em>' + price + '</span><span><em>Weight</em>' + weight + '</span>'
    +   (specs !== '&mdash;' ? '<span><em>Specs</em>' + specs + '</span>' : '') + '</td>'
    + '<td class="it-desc-cell">' + (desc
        ? '<div class="it-desc"><div class="it-desc-text">' + esc(desc) + '</div><button type="button" class="it-more" aria-expanded="false" hidden>Read more</button></div>'
        : '&mdash;') + '</td>'
    + '</tr>';
}

function renderItems() {
  var body = document.getElementById('it-body');
  if (!body) return;
  var q = _it.q.trim().toLowerCase();
  var rows = itVisible().filter(function(i) {
    if (_it.cat && itCategory(i) !== _it.cat) return false;
    return !q || (i.name + ' ' + itCategory(i) + ' ' + (i.summary || '')).toLowerCase().indexOf(q) !== -1;
  }).sort(function(a, b) {
    var r = 0;
    if (_it.col === 'category') r = itCategory(a).localeCompare(itCategory(b));
    else if (_it.col === 'price') r = (parseFloat(a.cost_gp) || 0) - (parseFloat(b.cost_gp) || 0);
    else if (_it.col === 'weight') r = (parseFloat(a.weight_lb) || 0) - (parseFloat(b.weight_lb) || 0);
    else if (_it.col === 'name') r = a.name.localeCompare(b.name);
    return r * _it.dir || a.name.localeCompare(b.name);
  });

  document.getElementById('it-head').innerHTML = IT_COLS.map(function(c) {
    if (!c[0]) return '<th scope="col">' + c[1] + '</th>';
    var on = _it.col === c[0];
    return '<th scope="col" class="it-sortable"' + (on ? ' aria-sort="' + (_it.dir > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" data-sort="' + c[0] + '">' + c[1]
      + '<span class="it-arrow' + (on ? '' : ' idle') + '">' + (on ? (_it.dir > 0 ? '&#9650;' : '&#9660;') : '&#8597;') + '</span></button></th>';
  }).join('');
  document.getElementById('it-count').textContent = rows.length + (rows.length === 1 ? ' item' : ' items');
  body.innerHTML = rows.map(itRowHtml).join('') || '<tr><td class="it-empty" colspan="8">No items match your search.</td></tr>';

  // "Read more" only where the two lines really cut the text off.
  requestAnimationFrame(function() {
    body.querySelectorAll('.it-desc').forEach(function(box) {
      var t = box.querySelector('.it-desc-text');
      box.querySelector('.it-more').hidden = t.scrollHeight <= t.clientHeight + 1;
    });
  });
}

function renderItemsPage(el) {
  _it = _it || { q: '', cat: '', col: null, dir: 1 };
  var cats = [];
  itVisible().forEach(function(i) { if (cats.indexOf(itCategory(i)) < 0) cats.push(itCategory(i)); });
  var option = function(value, label, selected) { return '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>'; };
  var lib = '<div class="wiki-body"><div class="it-lib">'
    + '<div class="it-filters">'
    + '<div class="it-field"><label for="it-search">Search</label><input class="it-input" id="it-search" placeholder="Search items&#8230;" value="' + esc(_it.q) + '"></div>'
    + '<div class="it-field it-field-cat"><label for="it-cat">Category</label><select class="it-select" id="it-cat">' + option('', 'All', _it.cat)
    +   cats.sort().map(function(c) { return option(c, titleCase(c), _it.cat); }).join('') + '</select></div>'
    + '<div class="it-field it-field-sort"><label for="it-sort">Sort by</label><select class="it-select" id="it-sort">'
    +   [['', 'Name'], ['category', 'Category'], ['price', 'Price'], ['weight', 'Weight']].map(function(o) { return option(o[0], o[1], _it.col || ''); }).join('') + '</select></div>'
    + '</div>'
    + '<div class="it-count" id="it-count" role="status"></div>'
    + '<table class="it-table"><thead><tr id="it-head"></tr></thead><tbody id="it-body"></tbody></table>'
    + '</div></div>';

  renderListPage(el, {
    category: 'Gear', title: 'Items', subtitle: 'Gear, goods and curiosities found across Anavale', sections: [['', lib]]
  });

  document.getElementById('it-search').addEventListener('input', function() { _it.q = this.value; renderItems(); });
  document.getElementById('it-cat').addEventListener('change', function() { _it.cat = this.value; renderItems(); });
  document.getElementById('it-sort').addEventListener('change', function() { _it.col = this.value || null; _it.dir = 1; renderItems(); });
  el.querySelector('.it-table').addEventListener('click', function(e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-sort')) {
      // ascending, then descending, then off, as on the sheet
      var col = btn.getAttribute('data-sort');
      if (_it.col !== col) { _it.col = col; _it.dir = 1; }
      else if (_it.dir === 1) _it.dir = -1;
      else _it.col = null;
      renderItems();
    } else {
      var open = btn.parentElement.classList.toggle('is-open');
      btn.textContent = open ? 'Show less' : 'Read more';
      btn.setAttribute('aria-expanded', open);
    }
  });
  renderItems();
}

// ══ DATA-DRIVEN PAGE RENDERERS ═══════════════════════════════════════════════

// Settlement card — image left, text right. Used by renderRegion() settlements section.
function cityCard(city) {
  var vis = getVisibility(city);
  if (vis === 'hidden') return '';

  var imgHtml = city.image
    ? '<img loading="lazy" decoding="async" class="settlement-card-img" src="' + esc(anvMid(city.image))
      + '" alt="' + esc(city.name) + '">'
    : '<div class="settlement-card-img settlement-card-img-placeholder"></div>';

  var textHtml = '<div class="settlement-card-text">'
    + '<div class="entry-name">' + esc(city.name) + '</div>'
    + '<div class="entry-tag">' + esc(city.type) + '</div>'
    + '<div class="entry-body">' + esc(city.summary) + '</div>'
    + (vis === 'teaser'
        ? '<div class="entry-teaser-hint">✦ Not yet fully discovered</div>'
        : '')
    + '</div>';

  return '<div class="settlement-card entry-card" onclick="navigate(\'city/'
    + city.id + '\')" style="cursor:pointer">'
    + imgHtml + textHtml
    + '</div>';
}

function renderRegion(id, el) {
  var regions   = typeof REGIONS        !== 'undefined' ? REGIONS        : [];
  var nations   = typeof NATIONS        !== 'undefined' ? NATIONS        : [];
  var cities    = typeof CITIES         !== 'undefined' ? CITIES         : [];
  var creatures = typeof CREATURES      !== 'undefined' ? CREATURES      : [];

  var region = mzFind(regions, id);
  if (!region) { renderNotFound(el, 'region/' + id); return; }
  var cfg = REGION_CONFIG[id] || {};

  // Only show visible/teaser nations, cities, creatures
  var rNations = nations.filter(function(n) { return n.region === id && getVisibility(n) !== 'hidden'; });
  var rCities = cities.filter(function(c) { return c.region === id && getVisibility(c) !== 'hidden'; });
  var rCreatures = creatures.filter(function(c) {
    return getVisibility(c) !== 'hidden' && Array.isArray(c.regions) && c.regions.indexOf(id) >= 0;
  });

  var sections = [];
  var gg = region.gigglegloom_notes || (region.extra_data && region.extra_data.gigglegloom_notes) || '';
  var land = '';
  if (cfg.quote) land += '<blockquote class="nx-pull"><p>' + esc(String(cfg.quote).replace(/^"|"$/g, '')) + '</p><cite>' + esc(String(cfg.quoteAttrib || '').replace(/^[—–-]\s*/, '')) + '</cite></blockquote>';
  if (gg) land += '<p>' + esc(gg) + '</p>';
  if (region.tone) land += '<p>' + esc(region.tone) + '</p>';
  sections.push(['The Land and Its Magic', land]);

  if (rNations.length) {
    var nHtml = '<div class="entry-grid">';
    rNations.forEach(function(n) {
      var nVis = getVisibility(n);
      var nx = n.extra_data || {};
      var nSig = window.NationExtra ? NationExtra.sigilUrl(n.id) : null;
      nHtml += '<div class="entry-card nation-card nx-k-' + esc(n.id) + '" data-nav="nation/' + n.id + '" onclick="navigate(\'nation/' + n.id + '\')">'
        + '<div class="nation-card-head">'
          + (nSig ? '<img class="nation-card-sigil" src="' + esc(nSig) + '" alt="Sigil of ' + esc(n.name) + '" onerror="this.style.display=\'none\'">' : '')
          + '<div class="nation-card-titles">'
            + '<div class="entry-name"><span class="wiki-link">' + esc(n.name) + '</span></div>'
            + (nx.epithet ? '<div class="nation-card-epithet">' + esc(nx.epithet) + '</div>' : '')
          + '</div>'
        + '</div>'
        + (nx.motto ? '<div class="nation-card-motto">&ldquo;' + esc(nx.motto) + '&rdquo;</div>' : '')
        + '<div class="entry-body">' + esc(n.summary) + '</div>'
        + (nVis === 'teaser' ? '<div class="entry-teaser-hint">✦ Not yet fully discovered</div>' : '')
        + '</div>';
    });
    sections.push(['Nations', nHtml + '</div>']);
  }

  var sites = region.key_sites || [];
  if (sites.length) {
    sections.push(['Key Sites', '<ul class="nx-customs">' + sites.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>']);
  }

  if (rCities.length) sections.push(['Settlements', rCities.map(cityCard).join('')]);

  if (rCreatures.length) {
    sections.push(['Creatures Found Here', '<div class="nx-creatures nx-creatures--grid">' + rCreatures.map(function(c) {
      var img = c.image ? '<img src="' + esc(anvThumb(c.image)) + '" alt="' + esc(c.name) + '" loading="lazy">' : '<div class="nx-creature-ph">' + esc(String(c.name || '').charAt(0)) + '</div>';
      return '<figure class="nx-creature" data-nav="creature/' + c.id + '" onclick="navigate(\'creature/' + c.id + '\')">' + img
        + '<figcaption>' + esc(c.name) + (getVisibility(c) === 'teaser' ? ' <small>(not yet discovered)</small>' : '') + '</figcaption></figure>';
    }).join('') + '</div>']);
  }

  renderMagazine(el, {
    crumbs: [{ label: 'Regions', hash: 'region' }, { label: region.name, hash: 'region/' + id }],
    accent: MZ_REGION_ACCENT[id] || 'mz-accent-gold',
    hero: { img: cfg.heroImg || region.image, caption: region.name },
    eyebrow: 'Region of Pogglewog',
    title: region.name,
    epithet: cfg.subtitle || '',
    lede: mzText(region.summary),
    sections: sections,
    after: renderAssociatedCharacters(getAssociatedCharacters('regions', id)),
    infobox: {
      name: region.name, sub: cfg.subtitle || '',
      rows: [
        ['Continent', 'Pogglewog'],
        ['Nations', rNations.map(function(n) { return mzLink('nation/' + n.id, n.name); }).join(', ')],
        ['Settlements', rCities.length ? rCities.map(function(c) { return mzLink('city/' + c.id, c.name); }).join(', ') : ''],
        ['Creatures', rCreatures.length ? String(rCreatures.length) + ' known' : ''],
        ['Color health', colorHealthGauge(region.color_health, true)]
      ]
    }
  });
}

function renderNation(id, el) {
  var nations = typeof NATIONS !== 'undefined' ? NATIONS : [];
  var cities  = typeof CITIES  !== 'undefined' ? CITIES  : [];
  var nation  = null;
  for (var i = 0; i < nations.length; i++) { if (nations[i].id === id) { nation = nations[i]; break; } }
  if (!nation) { renderNotFound(el, 'nation/' + id); return; }

  var vis = getVisibility(nation);
  if (vis === 'hidden') { renderNotFound(el, 'nation/' + id); return; }

  if (vis === 'teaser') {
    renderMagazine(el, {
      crumbs: [{ label: titleCase(nation.region), hash: 'region/' + nation.region }, { label: nation.name, hash: 'nation/' + id }],
      accent: 'nx-k-' + nation.id, hero: { img: nation.image, caption: nation.name },
      eyebrow: titleCase(nation.region) + ' \u00b7 Nation', title: nation.name, epithet: nation.summary || '',
      lede: '<p>' + esc(nation.summary) + '</p>', after: teaserFooter('nation')
    });
    return;
  }

  renderNationMagazine(nation, el);
}

// ══ MAGAZINE PAGE (shared by every wiki entry page) ═══════════════════════════
// One layout for region, nation, city, POI, creature, organization, faith,
// character and item pages: hero, drop-cap lede, section headers,
// pull quotes, a Wikipedia-style infobox. The homepage does not use it.
//
// o = {
//   crumbs: [{label, hash}], accent: 'nx-k-opuri' | 'mz-accent-gold' ...,
//   hero: { img, caption, portrait: bool, emblem: url },
//   eyebrow, title, epithet, motto,
//   lede: html, sections: [[title, html]], after: html,
//   infobox: { name, sub, figure: {img, caption, round}, motto, rows: [[label, html]], extra: html }
//   template: 'std' (default, one entry) | 'list' (a grid of entries) |
//             'none' (the unique World pages keep their own look)
// }
// The two wiki page templates (DM 2026-12-31): every page but the unique ones
// is a Standard page or a List page. Layout is in css/wiki.css, .nx-page.tpl.
function renderMagazine(el, o) {
  var acc = o.accent || 'mz-accent-gold';
  var h = o.hero || {};
  var sections = (o.sections || []).filter(function(s) { return s && s[1]; });
  var tpl = o.template === 'none' ? '' : ' tpl tpl-' + (o.template || 'std');
  // On a template page a portrait picture fills the header, like any other
  if (tpl && h.img && (h.portrait || h.showcase)) h = { img: h.img, fill: true, focus: h.focus };

  var hero = '<header class="nx-hero ' + acc + (h.img ? (h.showcase ? ' is-showcase' : h.portrait ? ' is-portrait' : h.fill ? ' has-img is-fill' + (h.focus ? ' is-' + h.focus : '') : ' has-img') : '') + '">'
    + (h.img && h.showcase ? '<img decoding="async" class="nx-hero-show" src="' + esc(h.img) + '" alt="' + esc(o.title) + '" onerror="this.style.display=\'none\'">' : '')
    + (h.img && !h.portrait && !h.showcase ? '<img loading="lazy" decoding="async" class="nx-hero-img" src="' + esc(h.img) + '" alt="' + esc(h.caption || o.title) + '">' : '')
    + (h.img && h.portrait ? '<img loading="lazy" decoding="async" class="nx-hero-portrait" src="' + esc(h.img) + '" alt="' + esc(o.title) + '" onerror="this.style.display=\'none\'">' : '')
    + (!h.img && h.emblem ? '<img class="nx-hero-sigil" src="' + esc(h.emblem) + '" alt="" aria-hidden="true">' : '')
    + (h.art ? h.art : '')
    + (!h.img && !h.emblem && !h.art ? '<div class="nx-hero-glyph" aria-hidden="true">' + esc(String(o.title || '').replace(/^the\s+/i, '').charAt(0)) + '</div>' : '')
    + '<div class="nx-hero-scrim"></div>'
    + '<div class="nx-hero-text">'
      + (o.eyebrow ? '<div class="nx-hero-eyebrow">' + esc(o.eyebrow) + '</div>' : '')
      + '<h1 class="nx-hero-title">' + esc(o.title) + '</h1>'
      + (o.epithet ? '<div class="nx-hero-epithet">' + esc(o.epithet) + '</div>' : '')
      + (o.motto ? '<div class="nx-hero-motto">&ldquo;' + esc(o.motto) + '&rdquo;</div>' : '')
    + '</div>'
    + (h.img && !h.portrait && h.caption ? '<div class="nx-hero-caption">' + esc(h.caption) + '</div>' : '')
    + '</header>';

  var pageId = nxSlug(o.title);
  var ib = o.infobox || null;
  var ibHtml = '';
  if (ib) {
    var rows = (ib.rows || []).filter(function(r) { return r && r[1]; });
    var fig = ib.figure && ib.figure.img
      ? '<figure class="nx-ib-sigil' + (ib.figure.round ? ' is-photo' : '') + '"><img loading="lazy" decoding="async" src="' + esc(anvThumb(ib.figure.img)) + '" alt="' + esc(ib.name || o.title) + '" onerror="this.parentNode.style.display=\'none\'">'
        + (ib.figure.caption ? '<figcaption>' + esc(ib.figure.caption) + '</figcaption>' : '') + '</figure>'
      : '';
    ibHtml = '<aside class="nx-infobox ' + acc + '">'
      + '<div class="nx-ib-head"><div class="nx-ib-name">' + esc(ib.name || o.title) + '</div>'
        + (ib.sub ? '<div class="nx-ib-epithet">' + esc(ib.sub) + '</div>' : '') + '</div>'
      + fig
      + (ib.motto ? '<div class="nx-ib-motto"><span>' + esc(ib.mottoLabel || 'Motto') + '</span>&ldquo;' + esc(ib.motto) + '&rdquo;</div>' : '')
      + (rows.length ? '<dl class="nx-ib-rows">' + rows.map(function(r) { var w = r[1].indexOf('ch-gauge') >= 0 ? ' class="nx-ib-wide"' : ''; return '<dt' + w + '>' + esc(r[0]) + '</dt><dd' + w + '>' + r[1] + '</dd>'; }).join('') + '</dl>' : '')
      + (ib.extra || '')
      + '</aside>';
  }

  // Some List pages have a plain title and no header picture or infobox
  if (o.plainHead) hero = pageHeader(o.eyebrow, o.title, o.epithet);

  el.innerHTML = (o.crumbs && o.crumbs.length ? breadcrumb(o.crumbs) : '')
    + '<div class="nx-page ' + acc + tpl + '" id="mz-page-' + esc(pageId) + '">'
    + hero
    + '<div class="nx-layout' + (ibHtml ? '' : ' no-infobox') + '">'
      + '<article class="nx-article nation-body">'
        + (o.lede ? '<div class="nx-lede">' + o.lede + '</div>' : '')
        + sections.map(function(s) {
            return '<section class="nx-sec"' + (s[0] ? ' id="mz-' + nxSlug(s[0]) + '"><h2 class="nx-sec-h">' + esc(s[0]) + '</h2>' : '>') + '<div class="nx-body">' + s[1] + '</div></section>';
          }).join('')
        + (o.after || '')
      + '</article>'
      + ibHtml
    + '</div>'
    + '</div>';
}

// A List page: header picture, counts in the infobox, then the grid.
// Without art (Items, Spells, Creatures, People) it is a plain title and the grid.
// o = { category, title, subtitle, art, accent, crumbs, counts: [[label, n]], sections }
function renderListPage(el, o) {
  var acc = o.accent || 'mz-accent-gold';
  renderMagazine(el, {
    template: 'list', crumbs: o.crumbs, accent: acc,
    plainHead: !o.art, hero: { img: o.art }, eyebrow: o.category, title: o.title, epithet: o.subtitle || '',
    sections: o.sections,
    infobox: o.art ? { name: o.title, sub: o.category,
      rows: (o.counts || []).map(function(c) { return [c[0], String(c[1])]; }) } : null
  });
}

// Header pictures for the List pages, all from art the site already has
var LIST_ART = {
  region:    'assets/images/pogglewog-map.webp',
  nation:    'assets/images/calendar/solenveil-map.webp',
  city:      'assets/images/calendar/gobblewump-map.webp',
  poi:       'assets/images/calendar/partition-scar.webp',
  org:       'assets/images/regions/img-caparia-landscape.webp',
  species:   'assets/images/regions/tavern-market-disctrict.webp',
  lore:      'assets/images/lore/partition.webp',
  faiths:    'assets/images/lore/gigglegloom-banner-v2.webp',
  gods:      'assets/images/lore/worship-brightcreed.webp',
  rumors:    'assets/images/regions/img-nombi-landscape.webp'
};

// Text helpers for magazine pages. mzText renders plain/markdown text as
// paragraphs; mzSplit pulls the first paragraph out as the lede.
function mzText(t) { return t ? nxMdParas(nxParas(t)) : ''; }
function mzSplit(t) {
  var p = nxParas(t);
  return { lede: p.length ? nxMdParas([p[0]]) : '', rest: nxMdParas(p.slice(1)) };
}
function mzLink(hash, label) {
  return '<span class="wiki-link" data-nav="' + esc(hash) + '" onclick="navigate(\'' + esc(hash) + '\')">' + esc(label) + '</span>';
}
function mzFind(list, id) {
  list = list || [];
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
  return null;
}
function mzPulls(row) {
  var x = (row && row.extra_data) || {};
  return Array.isArray(x.pull_quotes) ? x.pull_quotes : [];
}
// Tag pills are hidden on wiki pages (DM request 2026-10-31): they gave readers
// nothing to do. Tags stay in the data and still feed search.
function mzTagsRow(tags) {
  return '';
  tags = (tags || []).filter(function(t) { return t !== 'wiki-teaser'; });
  return tags.length ? '<div class="entry-tags-row">' + tags.map(function(t) {
    return '<span class="entry-wiki-tag entry-wiki-tag--link" onclick="navigate(\'search?q=' + esc(encodeURIComponent(t)) + '\')" title="Search for: ' + esc(t) + '">' + esc(t) + '</span>';
  }).join('') + '</div>' : '';
}

// Accent per region, per nation (kingdom colors), per Gigglegloom type.
var MZ_REGION_ACCENT = { caparia: 'mz-accent-gold', nombi: 'mz-accent-blue', sohot: 'mz-accent-red', jugabi: 'mz-accent-green' };
var MZ_KINGDOMS = ['solenmere', 'zippan', 'bunari', 'dingurei', 'janiveth', 'opuri'];
function mzPlaceAccent(nationId, regionId) {
  if (MZ_KINGDOMS.indexOf(nationId) >= 0) return 'nx-k-' + nationId;
  return MZ_REGION_ACCENT[regionId] || 'mz-accent-gold';
}
var MZ_GG_ACCENT = { bubbleseed: 'mz-accent-green', featherflow: 'mz-accent-blue', steelfist: 'mz-accent-purple', flamerage: 'mz-accent-red' };
function mzGgAccent(t) { return MZ_GG_ACCENT[String(t || '').toLowerCase().split(/[\s,/]+/)[0]] || 'mz-accent-gold'; }

// ══ NATION PAGES (magazine layout) ════════════════════════════════════════════
// Hero, lede, section headers, pull quotes, images, a schematic locator and a
// Wikipedia-style infobox. Content comes from nations.description and
// nations.extra_data (rendered through js/nation-extra.js's markdown helpers).
// Never rendered on the player wiki: extra_data.threats, dimming_resistance,
// dm_only (stripped at load), rivalry tone.

// Static hero art per nation. (A map locator waits on the canon Inkarnate map.)
var NATION_CONFIG = {
  solenmere: { hero: 'assets/images/nations/solenmere-solenveil.webp', heroCaption: 'Solenveil, the sun ford, capital of the Solenmere' },
  zippan:    { hero: 'assets/images/nations/zippan-goober-bounce.webp', heroCaption: 'The Goober Bounce Meadows of western Caparia' },
  dingurei:  { hero: 'assets/images/nations/dingurei-doopu-peaks.webp', heroCaption: 'The Doopu Peaks and the Brightwall, on the Dingurei frontier' },
  janiveth:  { hero: 'assets/images/nations/janiveth-sillywiggles.webp', heroCaption: 'The Sillywiggles Meadows below the Jani Mountains' }
};

var COLOR_HEALTH_LEVELS = [
  { key: 'dimmed', label: 'Dimmed', words: ['dimmed', 'dire', 'severe', 'grey', 'gray'] },
  { key: 'faded',  label: 'Faded',  words: ['faded', 'fading', 'deteriorating', 'poor', 'stage-1'] },
  { key: 'muted',  label: 'Muted',  words: ['muted', 'moderate', 'variable', 'fair', 'mixed'] },
  { key: 'vivid',  label: 'Vivid',  words: ['vivid', 'excellent', 'good', 'strong', 'high'] }
];

// Reads only the leading word of color_health. The rest of that free text is
// never rendered: it can name secret threats.
function colorHealthLevel(raw) {
  var first = String(raw || '').trim().toLowerCase().split(/[\s,;:(—–-]+/)[0];
  for (var i = 0; i < COLOR_HEALTH_LEVELS.length; i++) {
    if (COLOR_HEALTH_LEVELS[i].words.indexOf(first) >= 0) return i;
  }
  return -1;
}

// Plain-language meaning of each level, matching the Color & The Dimming page.
var COLOR_HEALTH_TEXT = {
  vivid:  'Full, bright color. The land and its people are healthy.',
  muted:  'Color is a little dull. Most people would not notice anything is wrong.',
  faded:  'Stage 1 of the Dimming. Color and joy are visibly slipping away.',
  dimmed: 'Grey. Joy here is remembered, not felt.'
};

// The labeled four-step scale alone. lvl -1 marks no step.
function chScaleHtml(lvl) {
  var L = COLOR_HEALTH_LEVELS[lvl];
  var steps = COLOR_HEALTH_LEVELS.map(function(l, i) {
    return '<span class="ch-step ch-step--' + l.key + (i === lvl ? ' is-current' : '') + '">'
      + '<i aria-hidden="true"></i><b>' + l.label + '</b></span>';
  }).join('');
  return '<div class="ch-scale" role="img" aria-label="' + (L ? 'Color health: ' + L.label + ' (scale from Dimmed to Vivid)' : 'Color health scale from Dimmed to Vivid') + '">' + steps + '</div>';
}

// A labeled four-step scale from Dimmed to Vivid with the current level
// marked, then one sentence saying what that level means.
function colorHealthGauge(raw, compact) {
  var lvl = colorHealthLevel(raw);
  if (lvl < 0) return '';
  var L = COLOR_HEALTH_LEVELS[lvl];
  return '<div class="ch-gauge ch-gauge--' + L.key + (compact ? ' ch-gauge--compact' : '') + '">'
    + chScaleHtml(lvl)
    + '<p class="ch-text"><strong>' + L.label + ':</strong> ' + COLOR_HEALTH_TEXT[L.key] + ' '
    + '<span class="wiki-link" data-nav="color" onclick="navigate(\'color\')">What is color health?</span></p>'
    + '</div>';
}

function nxSlug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function nxFirstSentence(s) {
  var t = String(s || '').trim();
  var m = t.match(/^(.+?[.!?])(\s|$)/);
  return (m ? m[1] : t).replace(/\.$/, '');
}
function nxParas(text) {
  return String(text || '').split(/\n{2,}/).map(function(p) { return p.trim(); }).filter(Boolean);
}
function nxMdParas(paras) {
  var NX = window.NationExtra;
  return paras.map(function(p) { return NX ? NX.md(p) : '<p>' + esc(p) + '</p>'; }).join('');
}
function nxPull(text, nation) {
  if (!text) return '';
  return '<blockquote class="nx-pull"><p>' + esc(text) + '</p><cite>' + esc(nation.name) + '</cite></blockquote>';
}

function nationInfoboxHtml(nation) {
  var x = nation.extra_data || {};
  var g = x.at_a_glance || {};
  var NX = window.NationExtra;
  var inl = function(t) { return NX ? NX.mdInline(t) : esc(t); };
  var religions = typeof RELIGIONS !== 'undefined' ? RELIGIONS : [];
  var faith = '';
  if (x.dominant_religion) {
    var rel = null;
    for (var i = 0; i < religions.length; i++) { if (religions[i].id === x.dominant_religion) { rel = religions[i]; break; } }
    faith = rel && getVisibility(rel) !== 'hidden'
      ? '<span class="wiki-link" data-nav="religion/' + rel.id + '" onclick="navigate(\'religion/' + rel.id + '\')">' + esc(rel.name) + '</span>'
      : esc(titleCase(x.dominant_religion));
  }
  var leader = x.leader && x.leader.name
    ? esc(x.leader.name) + (x.leader.title ? '<small>' + esc(x.leader.title) + '</small>' : '') : '';
  var rows = [
    ['Region', '<span class="wiki-link" data-nav="region/' + esc(nation.region) + '" onclick="navigate(\'region/' + esc(nation.region) + '\')">' + esc(titleCase(nation.region)) + '</span>'],
    ['Capital', g.Capital ? esc(/^none\b/i.test(g.Capital) ? g.Capital.replace(/\.$/, '') : nxFirstSentence(g.Capital)) : (nation.capital_city ? esc(nation.capital_city) : '')],
    ['Government', (function() {
      var gov = nation.government || '', body = x.government_body ? String(x.government_body).split(/\s+[—–-]\s+/)[0] : '';
      return esc(gov) + (body && body.toLowerCase() !== gov.toLowerCase() ? '<small>' + esc(body) + '</small>' : '');
    })()],
    ['Leader', leader],
    ['Peoples', g.Peoples ? inl(g.Peoples) : ''],
    ['Faith', faith],
    ['Magic', g.Magic ? inl(g.Magic) : esc(x.gigglegloom_affinity || '')],
    ['Confederation', x.founding_member ? esc(x.founding_member) : '']
  ].filter(function(r) { return r[1]; });

  var url = NX ? NX.sigilUrl(nation.id) : null;
  var sig = x.sigil || {};
  return '<aside class="nx-infobox nx-k-' + esc(nation.id) + '">'
    + '<div class="nx-ib-head">'
      + '<div class="nx-ib-name">' + esc(nation.name) + '</div>'
      + (x.epithet ? '<div class="nx-ib-epithet">' + esc(x.epithet) + '</div>' : '')
    + '</div>'
    + (url ? '<figure class="nx-ib-sigil"><img loading="lazy" decoding="async" src="' + esc(url) + '" alt="Sigil of ' + esc(nation.name) + '" onerror="this.parentNode.style.display=\'none\'">'
        + (sig.design ? '<figcaption>' + esc(sig.design) + '</figcaption>' : '') + '</figure>' : '')
    + (x.motto ? '<div class="nx-ib-motto"><span>Motto</span>&ldquo;' + esc(x.motto) + '&rdquo;</div>' : '')
    + '<dl class="nx-ib-rows">'
    + rows.map(function(r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>'; }).join('')
    + (colorHealthGauge(x.color_health) ? '<dt class="nx-ib-wide">Color health</dt><dd class="nx-ib-wide">' + colorHealthGauge(x.color_health, true) + '</dd>' : '')
    + '</dl>'
    + '</aside>';
}

function renderNationMagazine(nation, el) {
  var id = nation.id;
  var NX = window.NationExtra;
  var x = nation.extra_data || {};
  var cfg = NATION_CONFIG[id] || {};
  var quotes = Array.isArray(x.pull_quotes) ? x.pull_quotes : [];
  var cities = typeof CITIES !== 'undefined' ? CITIES : [];
  var pois = typeof POIS !== 'undefined' ? POIS : [];
  var creatures = typeof CREATURES !== 'undefined' ? CREATURES : [];
  var sections = []; // [title, html]

  // Lede + "Who They Are"
  var paras = nxParas(nation.description || nation.summary || '');
  var lede = paras.shift() || '';
  var who = '';
  paras.forEach(function(p, i) {
    who += nxMdParas([p]);
    if (i === 1 && quotes[0]) who += nxPull(quotes[0], nation);
  });
  if (paras.length < 2 && quotes[0]) who += nxPull(quotes[0], nation);
  if (who) sections.push(['Who They Are', who]);

  // Origin legend
  if (x.origin_legend) {
    var ol = nxParas(x.origin_legend), olHtml = '';
    ol.forEach(function(p, i) {
      olHtml += nxMdParas([p]);
      if (i === ol.length - 2 && quotes[1]) olHtml += nxPull(quotes[1], nation);
    });
    if (ol.length < 2 && quotes[1]) olHtml += nxPull(quotes[1], nation);
    sections.push(['How They Began' + (x.origin_title ? ': ' + x.origin_title : ''), olHtml]);
  }

  // Color and creatures, with portraits of known creatures it mentions
  if (x.color_and_creatures) {
    var cc = x.color_and_creatures, lc = cc.toLowerCase();
    var seen = {};
    var mentioned = creatures.filter(function(c) {
      if (!c.image || getVisibility(c) === 'hidden' || seen[c.id]) return false;
      var n = String(c.name || '').toLowerCase();
      if (!n) return false;
      var stem = n.replace(/s$/, '');
      var hit = lc.indexOf(n) >= 0 || (stem.length > 4 && lc.indexOf(stem) >= 0);
      if (hit) seen[c.id] = 1;
      return hit;
    }).slice(0, 6);
    var strip = mentioned.length ? '<div class="nx-creatures">' + mentioned.map(function(c) {
      return '<figure class="nx-creature" data-nav="creature/' + c.id + '" onclick="navigate(\'creature/' + c.id + '\')">'
        + '<img src="' + esc(anvThumb(c.image)) + '" alt="' + esc(c.name) + '" loading="lazy">'
        + '<figcaption>' + esc(c.name) + '</figcaption></figure>';
    }).join('') + '</div>' : '';
    sections.push(['Color and Creatures', nxMdParas(nxParas(cc)) + strip]);
  }

  // Customs and beliefs
  var cb = '';
  if (nation.culture) cb += '<p>' + esc(nation.culture) + '</p>';
  if (nation.beliefs) cb += '<p>' + esc(nation.beliefs) + '</p>';
  if (Array.isArray(x.customs) && x.customs.length) {
    cb += '<ul class="nx-customs">' + x.customs.map(function(c) {
      var parts = String(c).split(/\s+[—–]\s+/);
      return '<li>' + (parts.length > 1 ? '<b>' + esc(parts[0]) + '.</b> ' + esc(parts.slice(1).join(', ')) : esc(c)) + '</li>';
    }).join('') + '</ul>';
  }
  if (cb) sections.push(['Customs and Beliefs', cb]);

  // At a glance (keys the infobox does not already carry)
  var g = x.at_a_glance || {};
  var skip = { Capital: 1, Government: 1, Peoples: 1, Faith: 1, Magic: 1 };
  var gk = Object.keys(g).filter(function(k) { return !skip[k]; });
  if (gk.length) {
    sections.push(['At a Glance', '<dl class="nx-glance">' + gk.map(function(k) {
      return '<dt>' + esc(k) + '</dt><dd>' + (NX ? NX.mdInline(g[k]) : esc(g[k])) + '</dd>';
    }).join('') + '</dl>']);
  }

  // Rivalries
  if (Array.isArray(x.rivalries) && x.rivalries.length) {
    sections.push(['Rivalries', '<div class="nx-rivals">' + x.rivalries.map(function(r) {
      return '<div class="nx-rival"><b>' + esc(r.with) + '</b><p>' + (NX ? NX.mdInline(r.text) : esc(r.text)) + '</p></div>';
    }).join('') + '</div>']);
  }

  // Leader
  if (x.leader && x.leader.name) {
    sections.push(['Leadership', '<div class="nx-leader"><small>' + esc(x.leader.title || '') + '</small><b>' + esc(x.leader.name) + '</b>'
      + (x.leader.note ? '<p>' + (NX ? NX.mdInline(x.leader.note) : esc(x.leader.note)) + '</p>' : '') + '</div>'
      + (g.Government ? '<p>' + (NX ? NX.mdInline(g.Government) : esc(g.Government)) + '</p>' : '')]);
  }

  // At the Signing
  if (x.accord_contribution) sections.push(['At the Signing', nxMdParas(nxParas(x.accord_contribution))]);

  // Places: visible settlements and sites
  var places = cities.filter(function(c) { return c.nation === id && getVisibility(c) !== 'hidden'; })
    .map(function(c) { return { kind: 'city', row: c }; })
    .concat(pois.filter(function(p) { return p.nation === id && getVisibility(p) !== 'hidden'; })
    .map(function(p) { return { kind: 'poi', row: p }; }));
  places.sort(function(a, b) { return (b.row.image ? 1 : 0) - (a.row.image ? 1 : 0) || a.row.name.localeCompare(b.row.name); });
  if (places.length) {
    sections.push(['Places', '<div class="nx-places">' + places.map(function(pl) {
      var r = pl.row, hash = pl.kind + '/' + r.id;
      return '<figure class="nx-place' + (r.image ? '' : ' nx-place--noimg') + '" data-nav="' + hash + '" onclick="navigate(\'' + hash + '\')">'
        + (r.image ? '<img src="' + esc(anvMid(r.image)) + '" alt="' + esc(r.name) + '" loading="lazy">' : '')
        + '<figcaption><b>' + esc(r.name) + '</b><span>' + esc(r.summary || '') + '</span></figcaption></figure>';
    }).join('') + '</div>']);
  }

  // A nation without its own wide view uses the picture on its record
  var heroImg = cfg.hero || nation.image || '';
  var hero = '<header class="nx-hero nx-k-' + esc(id) + (heroImg ? ' has-img' : '') + (heroImg && !cfg.hero ? ' is-fill' : '') + '">'
    + (heroImg ? '<img loading="lazy" decoding="async" class="nx-hero-img" src="' + esc(heroImg) + '" alt="' + esc(cfg.heroCaption || nation.name) + '">' : '')
    + (!heroImg && NX && NX.sigilUrl(id) ? '<img class="nx-hero-sigil" src="' + esc(NX.sigilUrl(id)) + '" alt="" aria-hidden="true">' : '')
    + '<div class="nx-hero-scrim"></div>'
    + '<div class="nx-hero-text">'
      + '<div class="nx-hero-eyebrow">' + esc(titleCase(nation.region)) + ' &middot; Nation</div>'
      + '<h1 class="nx-hero-title">' + esc(nation.name) + '</h1>'
      + (x.epithet ? '<div class="nx-hero-epithet">' + esc(x.epithet) + '</div>' : '')
      + (x.motto ? '<div class="nx-hero-motto">&ldquo;' + esc(x.motto) + '&rdquo;</div>' : '')
    + '</div>'
    + (cfg.hero && cfg.heroCaption ? '<div class="nx-hero-caption">' + esc(cfg.heroCaption) + '</div>' : '')
    + '</header>';

  el.innerHTML = breadcrumb([
      { label: 'Regions', hash: 'region/' + nation.region },
      { label: titleCase(nation.region), hash: 'region/' + nation.region },
      { label: nation.name, hash: 'nation/' + id }
    ])
    + '<div class="nx-page nx-k-' + esc(id) + ' tpl tpl-std">'
    + hero
    + '<div class="nx-layout">'
      + '<article class="nx-article nation-body">'
        + (lede ? '<div class="nx-lede">' + nxMdParas([lede]) + '</div>' : '')
        + sections.map(function(s) {
            return '<section class="nx-sec" id="nx-' + nxSlug(s[0]) + '"><h2 class="nx-sec-h">' + esc(s[0]) + '</h2><div class="nx-body">' + s[1] + '</div></section>';
          }).join('')
        + renderAssociatedCharacters(getAssociatedCharacters('nations', id))
      + '</article>'
      + nationInfoboxHtml(nation)
    + '</div>'
    + '</div>';
}

// ══ PLACE PAGES (cities, towns, villages and points of interest) ═════════════
// One template for every location page (DM, 2026-12-21). Each section shows
// only when the row has data for it, so a sparse village and a fully built
// town share the same layout. Data (all optional, cities and pois alike):
//   population, population_data.breakdown  -> Population (donut + race cards)
//   structures [{category, entries}]       -> In Town / What's Here
//   extra_data.known_for [str]             -> infobox "Most known for"
//   extra_data.place_meta {name: {group, tags, where}}
//   extra_data.notable_characters [{id, group, tier, role} | {note, group, title, text}]
//   extra_data.tile_images {group: url}
// See docs/decision-log-general.md 2026-12-21 and the build spec doc.

var PL_GROUPS = [
  { key: 'shop',   label: 'Shop & Services',    icon: '<path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>' },
  { key: 'eat',    label: 'Eat & Drink',        icon: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 2-2 6 0 8v10"/>' },
  { key: 'sleep',  label: 'Places to Sleep',    icon: '<path d="M3 19V7M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="12" r="2"/>' },
  { key: 'travel', label: 'Getting Around',     icon: '<path d="M12 3v18"/><path d="M5 6h11l3 2.5L16 11H5z"/><path d="M19 14H9l-3 2.5L9 19h10z"/>' },
  { key: 'auth',   label: 'Authorities & Law',  icon: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>' },
  { key: 'org',    label: 'Organizations',      icon: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c2.8 0 5 2.2 5 5"/>' },
  { key: 'sights', label: 'Sights & Landmarks', icon: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>' }
];
var PL_ICON_SEARCH = '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>';
var PL_ICON_PIN = '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>';
var PL_TILE_DEFAULT = {
  eat: 'assets/images/town-tiles/eat.webp', sleep: 'assets/images/town-tiles/sleep.webp',
  travel: 'assets/images/town-tiles/travel.webp', auth: 'assets/images/town-tiles/auth.webp'
};
var PL_PEOPLE_GROUPS = [
  ['leadership', 'Leadership'], ['law', 'Law'], ['officials', 'Officials'], ['organizations', 'Organizations'],
  ['business', 'Business'], ['faith', 'Faith'], ['visitors', 'Guests and Visitors'], ['memory', 'In Memory']
];
var PL_TIERS = { 1: 'Town Leader', 2: 'Law Enforcement Leader', 3: 'Most Influential' };

function plSvg(paths, cls) {
  return '<svg class="' + (cls || 'plc-ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}
function plGroupLabel(key) {
  for (var i = 0; i < PL_GROUPS.length; i++) if (PL_GROUPS[i].key === key) return PL_GROUPS[i].label;
  return '';
}
// Category name -> group, for structures with no place_meta override.
function plGroupForCategory(cat) {
  var c = String(cat || '').toLowerCase();
  if (/resident|housing|homes/.test(c)) return 'residential';
  if (/lodg|sleep|\binns?\b/.test(c)) return 'sleep';
  if (/food|drink|tavern|\beat/.test(c)) return 'eat';
  if (/trade|commerce|shop|market|craft|service/.test(c)) return 'shop';
  if (/infra|transport|travel|crossing|dock|harbou?r|port|road|stable/.test(c)) return 'travel';
  if (/official|institution|govern|law|civic|military|guard|watch/.test(c)) return 'auth';
  if (/wanderkeep|guild|organi|research|order/.test(c)) return 'org';
  return 'sights';
}
function plGroupForPoiType(t) {
  t = String(t || '').toLowerCase();
  if (t === 'shop' || t === 'market') return 'shop';
  if (t === 'waystation') return 'sleep';
  if (t === 'government') return 'auth';
  if (/route|pass/.test(t)) return 'travel';
  if (/research/.test(t)) return 'org';
  return 'sights';
}
function plCollection(entryType) {
  var t = String(entryType || '').toLowerCase();
  if (t === 'poi' || t === 'pois') return { list: typeof POIS !== 'undefined' ? POIS : [], hash: 'poi/' };
  if (t === 'character' || t === 'world_characters') return { list: typeof CHARACTERS !== 'undefined' ? CHARACTERS : [], hash: 'character/' };
  if (t === 'organization' || t === 'organizations' || t === 'org') return { list: typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : [], hash: 'org/' };
  if (t === 'city' || t === 'cities') return { list: typeof CITIES !== 'undefined' ? CITIES : [], hash: 'city/' };
  return null;
}
function plSortKey(name) { return String(name || '').replace(/^the\s+/i, '').toLowerCase(); }

// ── Population ─────────────────────────────────────────────────────────────
function plStatBoxes(popText) {
  var parts = String(popText || '').split(/\s*[\u00b7\u2022|]\s*/).filter(Boolean);
  if (!parts.length) return '';
  return '<div class="plc-stats">' + parts.map(function(p) {
    var m = p.match(/^([~\u2248]?\s*\d[\d,.]*(?:\s*(?:\u2013|-|to)\s*\d[\d,.]*)?\+?)\s+(.+)$/);
    return '<div class="plc-stat"><div class="plc-stat-num">' + esc(m ? m[1].trim() : p) + '</div>'
      + (m ? '<div class="plc-stat-label">' + esc(m[2]) + '</div>' : '') + '</div>';
  }).join('') + '</div>';
}
function plPopulationHtml(row) {
  var pd = row.population_data || {};
  var bd = (pd.breakdown || []).filter(function(b) { return b && (b.percent || b.count_est); });
  var stats = plStatBoxes(row.population);
  if (!bd.length) return stats;
  var species = typeof SPECIES !== 'undefined' ? SPECIES : [];
  var R = 15.9155, acc = 0, slices = '';
  bd.forEach(function(b, i) {
    var pct = Math.max(0, Math.min(100, Number(b.percent) || 0));
    slices += '<circle class="plc-slice plc-c' + ((i % 6) + 1) + '" cx="21" cy="21" r="' + R + '" pathLength="100" stroke-dasharray="' + pct + ' ' + (100 - pct) + '" stroke-dashoffset="' + (25 - acc) + '"></circle>';
    acc += pct;
  });
  var donut = '<div class="plc-donut"><svg viewBox="0 0 42 42" role="img" aria-label="Population by people">'
    + '<circle class="plc-slice-track" cx="21" cy="21" r="' + R + '"></circle>' + slices + '</svg>'
    + (pd.permanent ? '<div class="plc-donut-mid"><b>' + Number(pd.permanent).toLocaleString('en-US') + '</b><span>residents</span></div>' : '')
    + '</div>';
  var cards = bd.map(function(b, i) {
    var sp = mzFind(species, b.species_id);
    var spVis = sp && getVisibility(sp) !== 'hidden';
    var c = 'plc-c' + ((i % 6) + 1);
    var portraits, trad, name;
    if (spVis) {
      portraits = '<img class="plc-race-img" src="assets/images/species/sp-' + esc(sp.id) + '-nb.webp" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">';
      trad = sp.phb_equivalent || '';
      name = mzLink('species/' + sp.id, sp.name);
    } else {
      var named = species.filter(function(s) {
        return s.id !== 'other' && getVisibility(s) !== 'hidden' && String(b.notes || '').indexOf(s.name) >= 0;
      }).slice(0, 4);
      portraits = named.length
        ? '<div class="plc-race-mosaic">' + named.map(function(s) { return '<img src="assets/images/species/sp-' + esc(s.id) + '-nb.webp" alt="" loading="lazy">'; }).join('') + '</div>'
        : '<div class="plc-race-img plc-race-img--blank"></div>';
      trad = 'Mixed';
      name = esc(titleCase(b.species_id || 'Other'));
    }
    return '<div class="plc-race ' + c + '">' + portraits
      + '<div class="plc-race-body">'
        + (trad ? '<div class="plc-race-trad">' + esc(trad) + '</div>' : '')
        + '<div class="plc-race-name">' + name + '</div>'
        + '<div class="plc-race-nums"><span class="plc-race-pct">' + (Number(b.percent) || 0) + '%</span>'
          + (b.count_est ? '<span class="plc-race-count">~' + Number(b.count_est).toLocaleString('en-US') + '</span>' : '') + '</div>'
        + (b.notes ? '<div class="plc-race-note">' + esc(b.notes) + '</div>' : '')
      + '</div></div>';
  }).join('');
  return '<div class="plc-pop">' + donut + stats + '</div><div class="plc-races">' + cards + '</div>';
}

// ── In Town ────────────────────────────────────────────────────────────────
function plPlaceEntries(row, kind) {
  var meta = (row.extra_data && row.extra_data.place_meta) || {};
  var out = [];
  function add(e, group) {
    var m = meta[e.name] || (e.entry_id && meta[e.entry_id]) || {};
    var col = e.entry_id ? plCollection(e.entry_type || 'poi') : null;
    var target = col ? mzFind(col.list, e.entry_id) : null;
    if (target && getVisibility(target) === 'hidden') {
      // place_meta public: the town card is common knowledge even while its own page is still hidden.
      if (!m.public) return;
      target = null;
    }
    out.push({
      name: e.name, desc: e.description || '', landmark: !!e.landmark,
      group: m.group || group, tags: m.tags || [], where: m.where || '',
      hash: target ? col.hash + target.id : '', img: m.image || (target && target.image) || ''
    });
  }
  if (row.structures && row.structures.length) {
    row.structures.forEach(function(cat) {
      var g = plGroupForCategory(cat.category);
      (cat.entries || []).forEach(function(e) { if (e && e.name) add(e, g); });
    });
  } else if (kind === 'city') {
    // No structures yet: landmarks plus visible sites in the same nation that name this town.
    (row.landmarks || []).forEach(function(lm) {
      if (lm && lm.name) add({ name: lm.name, description: lm.description, entry_id: lm.entry_id, entry_type: lm.entry_type, landmark: true }, 'sights');
    });
    var seen = {};
    out.forEach(function(e) { seen[e.hash] = 1; });
    (typeof POIS !== 'undefined' ? POIS : []).forEach(function(p) {
      if (getVisibility(p) === 'hidden' || p.nation !== row.nation || seen['poi/' + p.id]) return;
      if (String((p.description || '') + ' ' + (p.summary || '') + ' ' + p.name).indexOf(row.name) < 0) return;
      add({ name: p.name, description: p.summary || '', entry_id: p.id, entry_type: 'poi' }, plGroupForPoiType(p.type || p.poi_type));
    });
  }
  return out;
}
function plInTownHtml(row, kind) {
  var all = plPlaceEntries(row, kind);
  var res = all.filter(function(e) { return e.group === 'residential'; });
  var list = all.filter(function(e) { return e.group !== 'residential'; });
  if (!list.length) return '';
  var tiles = (row.extra_data && row.extra_data.tile_images) || {};
  var tileHtml = PL_GROUPS.map(function(g) {
    var items = list.filter(function(e) { return e.group === g.key; });
    if (!items.length) return '';
    var img = tiles[g.key] || PL_TILE_DEFAULT[g.key] || '';
    if (!img) { for (var i = 0; i < items.length; i++) if (items[i].img) { img = items[i].img; break; } }
    if (!img) img = row.image || '';
    return '<button type="button" class="plc-tile plc-tile--' + g.key + '" data-group="' + g.key + '" aria-pressed="false">'
      + (img ? '<img src="' + esc(anvThumb(img)) + '" alt="" loading="lazy">' : '')
      + '<span class="plc-tile-scrim"></span>'
      + '<span class="plc-tile-icon">' + plSvg(g.icon) + '</span>'
      + '<span class="plc-tile-text"><span class="plc-tile-count">' + items.length + '</span><span class="plc-tile-label">' + esc(g.label) + '</span></span>'
      + '</button>';
  }).join('');
  var cards = list.map(function(e) {
    var search = (e.name + ' ' + e.desc + ' ' + e.tags.join(' ') + ' ' + e.where + ' ' + plGroupLabel(e.group)).toLowerCase();
    return '<div class="plc-card" data-group="' + e.group + '" data-name="' + esc(plSortKey(e.name)) + '" data-landmark="' + (e.landmark ? 1 : 0) + '" data-search="' + esc(search) + '">'
      + (e.img ? '<div class="plc-card-pic"' + (e.hash ? ' data-nav="' + esc(e.hash) + '" onclick="navigate(\'' + esc(e.hash) + '\')"' : '') + '><img src="' + esc(anvMid(e.img)) + '" alt="" loading="lazy"></div>' : '')
      + '<div class="plc-card-head"><span class="plc-card-ico">' + plSvg((PL_GROUPS.filter(function(g) { return g.key === e.group; })[0] || PL_GROUPS[6]).icon) + '</span>'
        + '<div class="plc-card-name">' + (e.hash ? mzLink(e.hash, e.name) : esc(e.name)) + '</div>'
        + (e.landmark ? '<span class="plc-badge">Landmark</span>' : '') + '</div>'
      + (e.where ? '<div class="plc-card-where">' + plSvg(PL_ICON_PIN, 'plc-ico plc-ico--sm') + esc(e.where) + '</div>' : '')
      + (e.desc ? '<div class="plc-card-desc">' + esc(e.desc) + '</div>' : '')
      + '<div class="plc-chips"><span class="plc-chip plc-chip--group">' + esc(plGroupLabel(e.group)) + '</span>'
        + e.tags.map(function(t) { return '<span class="plc-chip">' + esc(t) + '</span>'; }).join('') + '</div>'
      + '</div>';
  }).join('');
  return '<div class="plc-list" data-pl="places">'
    + '<div class="plc-tiles">' + tileHtml + '</div>'
    + '<div class="plc-toolbar">'
      + '<label class="plc-search">' + plSvg(PL_ICON_SEARCH) + '<input type="search" placeholder="Search places, shops, services" aria-label="Search places"></label>'
      + '<label class="plc-sort"><span>Sort by</span><select aria-label="Sort places">'
        + '<option value="az">A to Z</option><option value="za">Z to A</option><option value="landmark">Landmarks first</option></select></label>'
    + '</div>'
    + '<div class="plc-filter-note" hidden></div>'
    + '<div class="plc-cards">' + cards + '</div>'
    + '<p class="plc-empty" hidden>Nothing matches that search.</p>'
    + (res.length ? '<div class="plc-also"><b>Also in town:</b> ' + res.map(function(e) { return esc(e.name); }).join(', ') + '.</div>' : '')
    + '</div>';
}

// ── Notable Characters ─────────────────────────────────────────────────────
function plNotableHtml(row, collection) {
  var chars = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  var spec = (row.extra_data && row.extra_data.notable_characters) || null;
  var items = [];
  if (spec && spec.length) {
    spec.forEach(function(s) {
      if (!s) return;
      if (s.note) { items.push({ note: true, group: s.group || '', title: s.title || '', text: s.text || '' }); return; }
      var c = mzFind(chars, s.id);
      if (!c || getVisibility(c) === 'hidden') return;
      items.push({ c: c, group: s.group || '', tier: s.tier || 0, role: s.role || '', badge: s.badge || '' });
    });
  } else {
    getAssociatedCharacters(collection, row.id).forEach(function(c) { items.push({ c: c, group: '', tier: 0 }); });
  }
  if (!items.length) return '';
  var groupLabel = {};
  PL_PEOPLE_GROUPS.forEach(function(g) { groupLabel[g[0]] = g[1]; });
  var counts = {};
  items.forEach(function(it) { if (it.group) counts[it.group] = (counts[it.group] || 0) + 1; });
  var chips = PL_PEOPLE_GROUPS.filter(function(g) { return counts[g[0]]; });
  var chipHtml = chips.length > 1
    ? '<div class="plc-filter-chips" role="group" aria-label="Filter characters">'
      + '<button type="button" class="plc-fchip is-on" data-group="">All <span>' + items.length + '</span></button>'
      + chips.map(function(g) { return '<button type="button" class="plc-fchip" data-group="' + g[0] + '">' + esc(g[1]) + ' <span>' + counts[g[0]] + '</span></button>'; }).join('')
      + '</div>' : '';
  var cards = items.map(function(it, i) {
    var gl = groupLabel[it.group] || '';
    if (it.note) {
      return '<div class="plc-person plc-person--note" data-group="' + esc(it.group) + '" data-order="' + i + '" data-name="' + esc(plSortKey(it.title)) + '" data-role="' + esc(gl.toLowerCase()) + '" data-search="' + esc((it.title + ' ' + it.text + ' ' + gl).toLowerCase()) + '">'
        + '<div class="plc-person-img plc-person-img--note">' + plSvg(PL_GROUPS[6].icon) + '</div>'
        + '<div class="plc-person-body">' + (gl ? '<div class="plc-person-group">' + esc(gl) + '</div>' : '')
          + '<div class="plc-person-name">' + esc(it.title) + '</div>'
          + '<div class="plc-person-desc">' + esc(it.text) + '</div></div></div>';
    }
    var c = it.c, vis = getVisibility(c);
    var role = it.role || c.role || '';
    var dead = String(c.status || '').toLowerCase() === 'deceased' || it.group === 'memory';
    var tierLabel = it.badge || PL_TIERS[it.tier] || '';
    return '<div class="plc-person' + (it.tier ? ' plc-tier plc-tier--' + it.tier : '') + (dead ? ' plc-person--memory' : '') + '" data-group="' + esc(it.group) + '" data-order="' + i + '" data-name="' + esc(plSortKey(c.name)) + '" data-role="' + esc((gl + ' ' + role).toLowerCase()) + '" data-search="' + esc((c.name + ' ' + role + ' ' + gl).toLowerCase()) + '">'
      + (tierLabel ? '<span class="plc-tier-badge">' + esc(tierLabel) + '</span>' : '')
      + (c.image ? '<img class="plc-person-img" src="' + esc(anvThumb(c.image)) + '" alt="' + esc(c.name) + '" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<div class="plc-person-img plc-person-img--blank">' + esc(String(c.name || '?').charAt(0)) + '</div>')
      + '<div class="plc-person-body">'
        + (gl ? '<div class="plc-person-group">' + esc(gl) + '</div>' : '')
        + '<div class="plc-person-name">' + mzLink('character/' + c.id, c.name) + '</div>'
        + (role ? '<div class="plc-person-role">' + esc(role) + '</div>' : '')
        + (c.summary ? '<div class="plc-person-desc">' + esc(nxFirstSentence(c.summary)) + '.</div>' : '')
        + (vis === 'teaser' ? '<div class="entry-teaser-hint">&#10022; Not yet fully discovered</div>' : '')
      + '</div></div>';
  }).join('');
  return '<div class="plc-list" data-pl="people">'
    + '<div class="plc-toolbar">'
      + '<label class="plc-search">' + plSvg(PL_ICON_SEARCH) + '<input type="search" placeholder="Search characters" aria-label="Search characters"></label>'
      + '<label class="plc-sort"><span>Sort by</span><select aria-label="Sort characters">'
        + '<option value="order">Power &amp; influence</option><option value="az">Name A to Z</option><option value="role">Role</option></select></label>'
    + '</div>'
    + chipHtml
    + '<div class="plc-people">' + cards + '</div>'
    + '<p class="plc-empty" hidden>Nobody matches that search.</p>'
    + '</div>';
}

// Search, sort and filter for both lists. Runs in the browser only.
function plWire(root) {
  Array.prototype.forEach.call(root.querySelectorAll('.plc-list'), function(list) {
    var isPlaces = list.getAttribute('data-pl') === 'places';
    var box = list.querySelector(isPlaces ? '.plc-cards' : '.plc-people');
    var input = list.querySelector('.plc-search input');
    var select = list.querySelector('.plc-sort select');
    var empty = list.querySelector('.plc-empty');
    var note = list.querySelector('.plc-filter-note');
    var group = '';
    function apply() {
      var q = (input.value || '').trim().toLowerCase();
      var items = Array.prototype.slice.call(box.children);
      var mode = select.value;
      items.sort(function(a, b) {
        var an = a.getAttribute('data-name'), bn = b.getAttribute('data-name');
        if (mode === 'za') return bn.localeCompare(an);
        if (mode === 'landmark') return (b.getAttribute('data-landmark') - a.getAttribute('data-landmark')) || an.localeCompare(bn);
        if (mode === 'order') return a.getAttribute('data-order') - b.getAttribute('data-order');
        if (mode === 'role') return a.getAttribute('data-role').localeCompare(b.getAttribute('data-role')) || an.localeCompare(bn);
        return an.localeCompare(bn);
      });
      var shown = 0;
      items.forEach(function(it) {
        box.appendChild(it);
        var ok = (!group || it.getAttribute('data-group') === group) && (!q || it.getAttribute('data-search').indexOf(q) >= 0);
        it.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
      if (note) {
        note.hidden = !group;
        if (group) note.innerHTML = 'Showing ' + esc(plGroupLabel(group)) + ' <button type="button" class="plc-clear">Show all</button>';
      }
    }
    input.addEventListener('input', apply);
    select.addEventListener('change', apply);
    list.addEventListener('click', function(ev) {
      var t = ev.target.closest('.plc-tile, .plc-fchip, .plc-clear');
      if (!t || !list.contains(t)) return;
      if (t.classList.contains('plc-clear')) group = '';
      else if (t.classList.contains('plc-tile')) group = group === t.getAttribute('data-group') ? '' : t.getAttribute('data-group');
      else group = t.getAttribute('data-group') || '';
      Array.prototype.forEach.call(list.querySelectorAll('.plc-tile'), function(x) {
        var on = x.getAttribute('data-group') === group;
        x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(list.querySelectorAll('.plc-fchip'), function(x) {
        x.classList.toggle('is-on', (x.getAttribute('data-group') || '') === group);
      });
      apply();
    });
    apply();
  });
}

// ── Shared page ────────────────────────────────────────────────────────────
function renderPlace(kind, id, el) {
  var isCity = kind === 'city';
  var list = isCity ? (typeof CITIES !== 'undefined' ? CITIES : []) : (typeof POIS !== 'undefined' ? POIS : []);
  var nations = typeof NATIONS !== 'undefined' ? NATIONS : [];
  var row = mzFind(list, id);
  if (!row) { renderNotFound(el, kind + '/' + id); return; }
  var vis = getVisibility(row);
  if (vis === 'hidden') { renderNotFound(el, kind + '/' + id); return; }
  var nation = mzFind(nations, row.nation);
  var nationVisible = nation && getVisibility(nation) !== 'hidden';
  var typeLabel = isCity ? titleCase(row.type || 'Settlement') : titleCase(row.type || row.poi_type || 'Site');

  var crumbs = [{ label: titleCase(row.region || ''), hash: 'region/' + row.region }];
  if (nation && (isCity || nationVisible)) crumbs.push({ label: nation.name, hash: 'nation/' + nation.id });
  else if (isCity && row.nation) crumbs.push({ label: titleCase(row.nation), hash: 'nation/' + row.nation });
  crumbs.push({ label: row.name, hash: kind + '/' + id });

  var base = {
    crumbs: crumbs,
    accent: mzPlaceAccent(row.nation, row.region),
    hero: { img: row.image, caption: row.name },
    eyebrow: titleCase(row.region || '') + ' · ' + (isCity ? typeLabel : 'Point of Interest'),
    title: row.name,
    epithet: isCity
      ? (nation ? 'A ' + String(row.type || 'settlement').toLowerCase() + ' of ' + nation.name : '')
      : typeLabel + (nation ? ' in the lands of ' + nation.name : '')
  };
  if (vis === 'teaser') {
    base.lede = mzText(row.summary);
    base.after = teaserFooter(isCity ? 'settlement' : 'location');
    renderMagazine(el, base);
    return;
  }

  var split = mzSplit(row.description || row.summary || '');
  var sections = [['About', split.rest + mzPullsHtml(row, 0)]];
  if (row.strategic_importance) sections.push(['Strategic Importance', mzText(row.strategic_importance)]);
  if (!isCity) sections.push(['Gigglegloom Here', mzText(row.gigglegloom_notes)]);
  sections.push(['Population', plPopulationHtml(row)]);
  sections.push([isCity ? 'In Town' : 'What\u2019s Here', plInTownHtml(row, kind)]);
  sections.push(['Notable Characters', plNotableHtml(row, isCity ? 'cities' : 'pois')]);

  var sigil = nation && window.NationExtra ? NationExtra.sigilUrl(nation.id) : null;
  var nationHtml = nation
    ? '<div class="plc-ib-nation">' + (sigil ? '<img src="' + esc(sigil) + '" alt="" aria-hidden="true">' : '')
      + '<span>' + (nationVisible ? mzLink('nation/' + nation.id, nation.name) : esc(nation.name)) + '</span></div>'
    : esc(titleCase(row.nation || ''));
  var known = (row.extra_data && Array.isArray(row.extra_data.known_for)) ? row.extra_data.known_for.filter(Boolean) : [];
  var popShort = String(row.population || '').split(/\s*[\u00b7\u2022|]\s*/)[0];

  base.lede = split.lede;
  base.sections = sections;
  base.infobox = {
    name: row.name, sub: typeLabel,
    rows: [
      ['Type', esc(typeLabel)],
      ['Nation', nationHtml],
      ['Region', row.region ? mzLink('region/' + row.region, titleCase(row.region)) : ''],
      ['Population', esc(popShort)],
      ['Color health', colorHealthGauge(row.color_health, true)],
      ['Most known for', known.length ? esc(plJoinList(known)) : '']
    ],
    extra: plMapHtml(row)
  };
  renderMagazine(el, base);
  plWire(el);
  var zoom = el.querySelector('.plc-ib-map-zoom');
  if (zoom) {
    var openMap = function() { plOpenLightbox(zoom.getAttribute('data-full'), zoom.querySelector('img').alt, zoom.getAttribute('data-url')); };
    zoom.addEventListener('click', openMap);
    var openBtn = el.querySelector('.plc-ib-map-open');
    if (openBtn) openBtn.addEventListener('click', openMap);
  }
}

// Infobox map: extra_data.map_image (a crop of the world map around the place)
// and extra_data.town_map_url (an interactive town map; Gobblewump has none: the
// maps/ page is a concept, DM 2026-12-21, never link it). Both optional.
// "A, b, and c": later items lose a leading capital "The"/"A" so it reads as one sentence.
function plJoinList(items) {
  var parts = items.map(function(k, i) { k = String(k).trim(); return i ? k.replace(/^(The|A|An)\s/, function(m) { return m.toLowerCase(); }) : k; });
  if (parts.length < 2) return parts.join('');
  if (parts.length === 2) return parts[0] + ' and ' + parts[1];
  return parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1];
}

function plMapHtml(row) {
  var x = row.extra_data || {};
  var url = x.town_map_url || '';
  var img = x.map_image
    ? '<button type="button" class="plc-ib-map-zoom" data-full="' + esc(x.map_image_full || x.map_image) + '" data-url="' + esc(url) + '" aria-label="Enlarge the map of ' + esc(row.name) + '">'
      + '<img class="plc-ib-map-img" src="' + esc(x.map_image) + '" alt="Map of ' + esc(row.name) + '" loading="lazy"></button>'
    : '';
  if (!img && !url) return '';
  return '<div class="plc-ib-map">' + img
    + (url && !img ? '<a class="nx-ib-action" href="' + esc(url) + '" target="_blank" rel="noopener">&#128506; View Town Map</a>' : '')
    + (img ? '<button type="button" class="nx-ib-action plc-ib-map-open">&#128506; View Town Map</button>' : '')
    + '</div>';
}

// Enlarged image view with zoom and pan. Wheel or pinch to zoom at the pointer,
// drag to pan, double-click to zoom in or reset, +/- and Fit buttons. Closes on
// the X, Escape, or a click on the dark area outside the image.
function plOpenLightbox(src, alt, url) {
  plCloseLightbox();
  var box = document.createElement('div');
  box.className = 'plc-lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.innerHTML = '<div class="plc-lb-stage"><img loading="lazy" decoding="async" src="' + esc(src) + '" alt="' + esc(alt || '') + '" draggable="false"></div>'
    + '<div class="plc-lb-tools">'
      + '<button type="button" data-z="out" aria-label="Zoom out">&#8722;</button>'
      + '<button type="button" data-z="fit" aria-label="Fit to screen">Fit</button>'
      + '<button type="button" data-z="in" aria-label="Zoom in">+</button>'
    + '</div>'
    + '<button type="button" class="plc-lightbox-close" aria-label="Close">&#10005;</button>'
    + (url ? '<a class="plc-lightbox-link" href="' + esc(url) + '" target="_blank" rel="noopener">Open the interactive town map</a>' : '');
  document.body.appendChild(box);
  var stage = box.querySelector('.plc-lb-stage'), img = stage.querySelector('img');
  var st = { s: 1, x: 0, y: 0, base: 1 }, MAX = 6;
  function fit() {
    var w = img.naturalWidth || 1, h = img.naturalHeight || 1;
    var r = stage.getBoundingClientRect();
    st.base = Math.min((r.width - 48) / w, (r.height - 140) / h);
    st.s = 1; st.x = (r.width - w * st.base) / 2; st.y = (r.height - h * st.base) / 2;
    draw();
  }
  function clamp() {
    var r = stage.getBoundingClientRect(), k = st.base * st.s;
    var w = img.naturalWidth * k, h = img.naturalHeight * k;
    st.x = w <= r.width ? (r.width - w) / 2 : Math.min(0, Math.max(r.width - w, st.x));
    st.y = h <= r.height ? (r.height - h) / 2 : Math.min(0, Math.max(r.height - h, st.y));
  }
  function draw() {
    clamp();
    img.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + (st.base * st.s) + ')';
    box.classList.toggle('is-zoomed', st.s > 1.01);
  }
  function zoomAt(factor, cx, cy) {
    var r = stage.getBoundingClientRect();
    if (cx == null) { cx = r.width / 2; cy = r.height / 2; }
    var ns = Math.min(MAX, Math.max(1, st.s * factor));
    var f = ns / st.s;
    st.x = cx - (cx - st.x) * f; st.y = cy - (cy - st.y) * f; st.s = ns;
    draw();
  }
  if (img.complete && img.naturalWidth) fit(); else img.addEventListener('load', fit);
  window.addEventListener('resize', fit);
  box._plcCleanup = function() { window.removeEventListener('resize', fit); };

  stage.addEventListener('wheel', function(e) {
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  stage.addEventListener('dblclick', function(e) {
    var r = stage.getBoundingClientRect();
    if (st.s > 1.01) fit(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top);
  });
  var pts = {}, last = null, pinch = null, moved = false;
  stage.addEventListener('pointerdown', function(e) {
    stage.setPointerCapture(e.pointerId);
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    moved = false; last = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  });
  stage.addEventListener('pointermove', function(e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts), r = stage.getBoundingClientRect();
    if (ids.length === 2 && pinch) {
      var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      pinch.d = d; moved = true;
    } else if (ids.length === 1 && last) {
      var dx = e.clientX - last.x, dy = e.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      st.x += dx; st.y += dy; last = { x: e.clientX, y: e.clientY };
      draw();
    }
  });
  function up(e) {
    delete pts[e.pointerId];
    if (Object.keys(pts).length < 2) pinch = null;
    last = null;
  }
  stage.addEventListener('pointerup', function(e) {
    var wasMoved = moved;
    up(e);
    // A plain click on the dark area outside the picture closes the view.
    if (!wasMoved && e.target === stage) {
      var r = img.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) plCloseLightbox();
    }
  });
  stage.addEventListener('pointercancel', up);
  box.querySelector('.plc-lb-tools').addEventListener('click', function(e) {
    var z = e.target.getAttribute('data-z');
    if (z === 'in') zoomAt(1.5); else if (z === 'out') zoomAt(1 / 1.5); else if (z === 'fit') fit();
  });
  box.querySelector('.plc-lightbox-close').addEventListener('click', plCloseLightbox);
  document.addEventListener('keydown', plLightboxKey);
  box.querySelector('.plc-lightbox-close').focus();
}
function plCloseLightbox() {
  var box = document.querySelector('.plc-lightbox');
  if (box) { if (box._plcCleanup) box._plcCleanup(); box.parentNode.removeChild(box); }
  document.removeEventListener('keydown', plLightboxKey);
}
function plLightboxKey(e) {
  if (e.key === 'Escape') plCloseLightbox();
}
window.addEventListener('hashchange', plCloseLightbox);

// Clicking a painting opens it large. Capture phase, so the card around it
// does not also navigate; the name under it still does.
var ZOOMABLE = '.lore-art, img.faith-leader-art, .faith-god img, .gods-grid img, .nx-hero-img, .nx-hero-show';
document.addEventListener('click', function(e) {
  var img = e.target.closest && e.target.closest(ZOOMABLE);
  if (!img || img.tagName !== 'IMG') return;
  e.preventDefault();
  e.stopPropagation();
  plOpenLightbox(img.getAttribute('src'), img.alt);
}, true);

function renderCity(id, el) { renderPlace('city', id, el); }
function renderPOI(id, el) { renderPlace('poi', id, el); }

function renderCharacter(id, el) {
  var chars = typeof CHARACTERS !== 'undefined' ? CHARACTERS : [];
  var character = mzFind(chars, id);
  if (!character) { renderNotFound(el, 'character/' + id); return; }
  var vis = getVisibility(character);
  if (vis === 'hidden') { renderNotFound(el, 'character/' + id); return; }
  var categoryLabel = titleCase(character.category || 'Character');
  var base = {
    crumbs: [{ label: 'Characters', hash: 'character' }, { label: character.name, hash: 'character/' + id }],
    accent: character.category === 'god' ? 'mz-accent-purple' : 'mz-accent-gold',
    hero: { img: character.image, portrait: true },
    eyebrow: categoryLabel,
    title: character.name,
    epithet: character.role || ''
  };
  // A leader's painting is shown whole and large, with nothing laid over it
  if (character.category === 'leader' && character.image) base.hero = { img: character.image, showcase: true };
  if (vis === 'teaser') {
    base.lede = mzText(character.summary);
    base.after = teaserFooter('character');
    renderMagazine(el, base);
    return;
  }
  var split = mzSplit(character.summary || '');
  base.lede = split.lede;
  base.sections = [
    ['Who They Are', split.rest + mzPullsHtml(character, 0)],
    ['Appearance', mzText(character.appearance)],
    ['Personality', mzText(character.personality)],
    ['Motivation', mzText(character.motivation)],
    ['Gigglegloom', mzText(character.gigglegloom_relationship)],
    ['What You Know', mzText(character.player_knowledge)]
  ];
  // Heads of a faith are public figures: the wiki gives only what anyone would know
  var god = character.category === 'god' ? GOD_CFG[character.id] : null;
  if (god && GOD_GLOOMS[character.id]) base.sections[4][1] += gloomArt(GOD_GLOOMS[character.id]);
  var faithLeader = isFaithLeader(character);
  if (faithLeader) {
    base.eyebrow = [categoryLabel].concat(faithLeaderTags(character)).join(' \u00b7 ');
    base.sections = base.sections.filter(function(s) {
      return ['Who They Are', 'Appearance', 'What You Know'].indexOf(s[0]) >= 0;
    });
  }
  base.after = mzTagsRow(character.tags);
  base.infobox = {
    name: character.name, sub: character.role || categoryLabel,
    rows: [
      ['Domain', god && GODS_META[character.id] ? esc(GODS_META[character.id].domain || '') : ''],
      ['Faith', god ? (god.faith ? mzLink(god.faithHash, god.faith) : 'No worshippers') : ''],
      ['Role', esc(character.role || '')],
      ['Pronouns', esc(character.pronouns || '')],
      ['Status', esc(titleCase(character.status || ''))],
      ['Location', esc(character.location || '')],
      ['Affiliation', esc(character.affiliation || '')],
      ['Color', esc(character.color || '')]
    ]
  };
  renderMagazine(el, base);
}

function renderCreature(id, el) {
  var creatures = typeof CREATURES !== 'undefined' ? CREATURES : [];
  var creature = mzFind(creatures, id);
  if (!creature) { renderNotFound(el, 'creature/' + id); return; }
  var vis = getVisibility(creature);
  if (vis === 'hidden') { renderNotFound(el, 'creature/' + id); return; }
  var tierGroup = TIER_GROUPS.filter(function(g) { return g.tiers.indexOf(creature.tier) >= 0; })[0];
  var tierLabel = tierGroup ? tierGroup.label : titleCase(creature.tier || '');
  var regionIds = creature.regions || [];
  var base = {
    crumbs: [{ label: 'Creatures', hash: 'creatures' }, { label: tierLabel || 'Bestiary', hash: tierGroup ? 'creature/' + tierGroup.key : 'creatures' }, { label: creature.name, hash: 'creature/' + id }],
    accent: MZ_REGION_ACCENT[regionIds[0]] || 'mz-accent-green',
    hero: { img: creature.image, portrait: true, focus: 'mid' },
    eyebrow: 'Bestiary' + (tierLabel ? ' · ' + tierLabel : ''),
    title: creature.name,
    epithet: creature.habitat || ''
  };
  if (vis === 'teaser') {
    base.epithet = '';
    var desc = creature.description || '';
    var dot = desc.search(/[.!?]/);
    base.lede = '<p>' + esc(dot >= 0 ? desc.slice(0, dot + 1) : desc) + '</p>';
    base.after = teaserFooter('creature');
    renderMagazine(el, base);
    return;
  }
  var dimmed = creature.dimmed_version ? mzFind(creatures, creature.dimmed_version) : null;
  if (dimmed && getVisibility(dimmed) === 'hidden') dimmed = null;
  var split = mzSplit(creature.description || '');
  base.lede = split.lede;
  base.sections = [
    ['About', split.rest + mzPullsHtml(creature, 0)],
    ['Behavior', mzText(creature.behavior)],
    ['Gigglegloom', mzText(creature.gigglegloom_relationship)]
  ];
  base.after = mzTagsRow(creature.tags);
  base.infobox = {
    name: creature.name, sub: tierLabel,
    rows: [
      ['Tier', esc(tierLabel)],
      ['Kind', esc(titleCase(creature.category || ''))],
      ['Habitat', esc(creature.habitat || '')],
      ['Found in', regionIds.map(function(r) { return mzLink('region/' + r, titleCase(r)); }).join(', ')],
      ['Dimmed form', dimmed ? mzLink('creature/' + dimmed.id, dimmed.name) : '']
    ]
  };
  renderMagazine(el, base);
}

function renderReligion(id, el) {
  var data = getReligionData(id);
  var religion = data.religion;
  if (!religion) { renderNotFound(el, 'religion/' + id); return; }
  var vis = getVisibility(religion);
  if (vis === 'hidden') { renderNotFound(el, 'religion/' + id); return; }
  var base = {
    crumbs: [{ label: 'Faith & Religion', hash: 'faiths' }, { label: religion.name, hash: 'religion/' + id }],
    accent: 'mz-accent-gold',
    hero: { img: religion.image },
    eyebrow: 'Faith',
    title: religion.name,
    epithet: religion.symbol ? 'Symbol: ' + religion.symbol : ''
  };
  if (vis === 'teaser') {
    base.lede = mzText(religion.summary);
    base.after = teaserFooter('faith');
    renderMagazine(el, base);
    return;
  }
  function cards(list, hashFn, tagFn, bodyFn) {
    if (!list || !list.length) return '';
    return '<div class="entry-grid">' + list.map(function(r) {
      return '<div class="entry-card" data-nav="' + esc(hashFn(r)) + '" onclick="navigate(\'' + esc(hashFn(r)) + '\')">'
        + '<div class="entry-name"><span class="wiki-link">' + esc(r.name) + '</span></div>'
        + (tagFn ? '<div class="entry-tag">' + esc(tagFn(r)) + '</div>' : '')
        + '<div class="entry-body">' + esc(bodyFn(r)) + '</div></div>';
    }).join('') + '</div>';
  }
  // Each faith's own accounts are stored in extra_data. Only these player-safe
  // keys are read; dm_notes, dm_only and the Vareth note never reach the page.
  var own = religion.extra_data || {};
  var account = function(k) { return mzText(religion[k] || own[k]); };
  var practicesList = Array.isArray(religion.practices) ? religion.practices
    : String(religion.practices || '').split(/\n\s*\n|\n/).map(function(x) { return x.trim(); }).filter(Boolean);
  base.lede = mzText(religion.summary);
  var parts = [
    ['Known Leaders', account('leadership_intro') + faithLeadersHtml(religion.id, own.leader_notes, own.leader_facts) + account('leadership_relations')],
    ['The Schism', account('schism')],
    ['Core Belief', mzText(religion.core_belief || religion.beliefs) + mzPullsHtml(religion, 0)],
    ['The Partition: Their Account', account('partition_account') ? loreArt('partition', 'The Partition') + account('partition_account') : ''],
    ['Practices', practicesList.length ? loreArt('worship-' + religion.id, religion.name + ' at worship') + faithPracticesHtml(practicesList) : ''],
    ['Structure', account('structure')],
    ['Relationship to the Gigglegloom', account('relationship_to_gigglegloom') ? account('relationship_to_gigglegloom') + gloomArt(FAITH_GLOOMS[religion.id]) : ''],
    ['Other Faiths', account('relationship_to_other_faiths')],
    ['Gods', (data.gods || []).length ? '<div class="faith-gods">' + data.gods.map(function(g) {
      return '<article class="faith-god" data-nav="gods" onclick="navigate(\'gods\')">'
        + (g.image ? '<img src="' + esc(anvMid(g.image)) + '" alt="' + esc(g.name) + '" loading="lazy" decoding="async">' : '')
        + '<div class="entry-name"><span class="wiki-link">' + esc(g.name) + '</span></div>'
        + '<div class="entry-body">' + esc(g.player_knowledge || g.summary || '') + '</div></article>';
    }).join('') + '</div>' : ''],
    ['Holy Sites', data.holy_sites && data.holy_sites.length ? mzPlacesHtml(data.holy_sites, 'poi', function(p) { return (p.extra_data || {}).holy_kicker; }) : ''],
    ['Associated Organizations', cards(data.organizations, function(o) { return 'org/' + o.id; }, function(o) { return titleCase(o.type || ''); }, function(o) { return o.summary || ''; })],
    ['Nations of the Faith', (data.nations || []).map(faithNationHtml).join('')],
    ['Sacred and Associated Creatures', faithSacredHtml(data.creatures, own.sacred)]
  ];
  // Topics sit under four headings, so the contents list nests them
  var part = {};
  parts.forEach(function(p) { part[p[0]] = p[1]; });
  base.sections = [
    ['Beliefs', ['Core Belief', 'The Partition: Their Account', 'Gods', 'Relationship to the Gigglegloom']],
    ['Leadership', ['Structure', 'Known Leaders', 'The Schism']],
    ['Worship', ['Practices', 'Holy Sites', 'Sacred and Associated Creatures']],
    ['In the World', ['Other Faiths', 'Nations of the Faith', 'Associated Organizations']]
  ].map(function(g) {
    return [g[0], g[1].filter(function(t) { return part[t]; }).map(function(t) {
      return '<h3 class="nx-sub-h">' + esc(t) + '</h3>' + part[t];
    }).join('')];
  });
  base.infobox = {
    name: religion.name, sub: 'Faith',
    figure: { img: faithSigil(religion.id) },
    rows: [
      ['Symbol', esc(religion.symbol || '')],
      ['Deity', (data.gods || []).map(function(g) { return mzLink('gods', g.name); }).join(', ')],
      ['Spread', (data.nations && data.nations.length) ? (data.nations.map(function(n) { return mzLink('nation/' + n.id, n.name); }).join(', ')) : '']
    ]
  };
  renderMagazine(el, base);
}

function renderOrg(id, el) {
  var orgs = typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : [];
  var org = mzFind(orgs, id);
  if (!org) { renderNotFound(el, 'org/' + id); return; }
  var vis = getVisibility(org);
  if (vis === 'hidden') { renderNotFound(el, 'org/' + id); return; }
  var accent = org.alignment === 'dark' ? 'mz-accent-red' : (org.alignment === 'light' ? 'mz-accent-green' : 'mz-accent-gold');
  var base = {
    crumbs: [{ label: 'Organizations', hash: 'org' }, { label: org.name, hash: 'org/' + id }],
    accent: accent,
    hero: { img: org.image, caption: org.name },
    eyebrow: 'Organization' + (org.alignment ? ' · ' + titleCase(org.alignment) : ''),
    title: org.name,
    epithet: (org.full_name && org.full_name !== org.name) ? org.full_name : titleCase(org.type || '')
  };
  if (vis === 'teaser') {
    base.lede = mzText(org.summary);
    base.after = teaserFooter('organization');
    renderMagazine(el, base);
    return;
  }
  base.lede = (org.id === 'the-formery' ? '<div class="formery-stamp nx-formery-stamp">FORM 1-A: RECEIVED… EVENTUALLY</div>' : '') + mzText(org.summary);
  base.sections = [
    ['Purpose', mzText(org.purpose) + mzPullsHtml(org, 0)],
    // Leadership and Structure are player-facing columns (DM 2026-12-20,
    // Conclave leadership). DM-only material stays in extra_data / dm_notes.
    ['Leadership', mzText(org.leadership)],
    ['Structure', mzText(org.structure)],
    ['Public Perception', mzText(org.public_perception)],
    ['Gigglegloom', mzText(org.gigglegloom_relationship)],
    ['Notable Facts', org.notable_facts && org.notable_facts.length ? '<ul class="nx-customs">' + org.notable_facts.map(function(f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '']
  ];
  base.after = renderAssociatedCharacters(getAssociatedCharacters('organizations', id));
  base.infobox = {
    name: org.name, sub: base.epithet,
    figure: org.image ? { img: org.image } : null,
    rows: [
      ['Type', esc(titleCase(org.type || ''))],
      ['Alignment', esc(titleCase(org.alignment || ''))],
      ['Age', esc(titleCase(org.age || ''))],
      ['Headquarters', esc(org.headquarters || '')]
    ]
  };
  renderMagazine(el, base);
}

function renderItem(id, el) {
  var items = typeof ITEMS !== 'undefined' ? ITEMS : [];
  var item = mzFind(items, id);
  if (!item) { renderNotFound(el, 'item/' + id); return; }
  var vis = getVisibility(item);
  if (vis === 'hidden') { renderNotFound(el, 'item/' + id); return; }
  var base = {
    crumbs: [{ label: 'Items', hash: 'items' }, { label: item.name, hash: 'item/' + id }],
    accent: mzGgAccent(item.gigglegloom_type),
    hero: { img: item.image, portrait: true, focus: 'mid' },
    eyebrow: 'Item · ' + titleCase(item.category || item.rarity || ''),
    title: item.name,
    epithet: item.rarity ? titleCase(item.rarity) : ''
  };
  if (vis === 'teaser') {
    base.lede = mzText(item.summary);
    base.after = teaserFooter('item');
    renderMagazine(el, base);
    return;
  }
  // Read Aloud is the player-facing description (DM 2026-10-31); Description is a legacy fallback.
  var split = mzSplit(item.read_aloud || item.description || item.summary || '');
  base.lede = split.lede;
  base.sections = [
    ['About', split.rest + mzPullsHtml(item, 0)],
    ["What's Written On It", item.document_text ? '<div class="wiki-handout">' + esc(item.document_text) + '</div>' : ''],
    ['Background', mzText(item.history)]
  ];
  base.infobox = {
    name: item.name, sub: titleCase(item.category || ''),
    rows: [
      ['Category', esc(titleCase(item.category || ''))],
      ['Rarity', esc(titleCase(item.rarity || ''))],
      ['Gigglegloom', esc(titleCase(item.gigglegloom_type || ''))],
      ['Cost', item.cost_gp ? esc(String(item.cost_gp)) + ' gp' : ''],
      ['Weight', item.weight_lb ? esc(String(item.weight_lb)) + ' lb' : '']
    ]
  };
  renderMagazine(el, base);
}

// Lore pages: world_concepts rows (traditions, events, ideas) at #lore/<id>.
var CONCEPTS = typeof CONCEPTS !== 'undefined' ? CONCEPTS : [];
function renderLore(id, el) {
  var c = mzFind(typeof CONCEPTS !== 'undefined' ? CONCEPTS : [], id);
  if (!c) { renderNotFound(el, 'lore/' + id); return; }
  var vis = getVisibility(c);
  if (vis === 'hidden') { renderNotFound(el, 'lore/' + id); return; }
  var nations = typeof NATIONS !== 'undefined' ? NATIONS : [];
  var nation = c.nation ? mzFind(nations, c.nation) : null;
  var nationVisible = nation && getVisibility(nation) !== 'hidden';
  var crumbs = [];
  if (c.region) crumbs.push({ label: titleCase(c.region), hash: 'region/' + c.region });
  if (nationVisible) crumbs.push({ label: nation.name, hash: 'nation/' + nation.id });
  crumbs.push({ label: c.name, hash: 'lore/' + id });
  var base = {
    crumbs: crumbs,
    accent: c.nation ? mzPlaceAccent(c.nation, c.region) : (MZ_REGION_ACCENT[c.region] || 'mz-accent-gold'),
    hero: { img: c.image },
    eyebrow: (c.category || 'Lore') + (c.region ? ' · ' + titleCase(c.region) : ''),
    title: c.name,
    epithet: nation ? 'From the lore of ' + nation.name : ''
  };
  if (vis === 'teaser') {
    base.lede = mzText(c.summary);
    base.after = teaserFooter('story');
    renderMagazine(el, base);
    return;
  }
  var split = mzSplit(c.description || c.summary || '');
  base.lede = split.lede;
  base.sections = [['More', split.rest]];
  base.infobox = {
    name: c.name, sub: c.category || 'Lore',
    rows: [
      ['Kind', esc(c.category || '')],
      ['Nation', nation ? (nationVisible ? mzLink('nation/' + nation.id, nation.name) : esc(nation.name)) : ''],
      ['Region', c.region ? mzLink('region/' + c.region, titleCase(c.region)) : '']
    ]
  };
  renderMagazine(el, base);
}

// Species pages: the twelve peoples of Anavale at #species/<id>.
var SPECIES = typeof SPECIES !== 'undefined' ? SPECIES : [];
function renderSpeciesPage(id, el) {
  var sp = mzFind(typeof SPECIES !== 'undefined' ? SPECIES : [], id);
  if (!sp || sp.player_facing === false) { renderNotFound(el, 'species/' + id); return; }
  var split = mzSplit(sp.description || '');
  renderMagazine(el, {
    crumbs: [{ label: 'Peoples', hash: 'species' }, { label: sp.name, hash: 'species/' + id }],
    accent: mzGgAccent(sp.affinity),
    hero: {},
    eyebrow: 'People of Anavale',
    title: sp.name,
    epithet: sp.phb_equivalent ? 'Known elsewhere as ' + String(sp.phb_equivalent).toLowerCase() : '',
    lede: split.lede,
    sections: [['More', split.rest]],
    infobox: {
      name: sp.name, sub: sp.phb_equivalent || '',
      rows: [
        ['Also called', esc(sp.phb_equivalent || '')],
        ['Homeland', sp.region ? mzLink('region/' + sp.region, titleCase(sp.region)) : ''],
        ['Gigglegloom', esc(titleCase(sp.affinity || ''))],
        ['Size', esc(titleCase(sp.size || ''))],
        ['Speed', sp.speed_ft ? esc(String(sp.speed_ft)) + ' ft' : '']
      ]
    }
  });
}

// Pull quote at index i from a row's extra_data.pull_quotes, if authored.
function mzPullsHtml(row, i) {
  var q = mzPulls(row)[i];
  return q ? '<blockquote class="nx-pull"><p>' + esc(q) + '</p><cite>' + esc(row.name) + '</cite></blockquote>' : '';
}

// Image cards for a list of cities or POIs.
function mzPlacesHtml(list, kind, kickerFn) {
  return '<div class="nx-places">' + list.map(function(r) {
    var hash = kind + '/' + r.id;
    return '<figure class="nx-place' + (r.image ? '' : ' nx-place--noimg') + '" data-nav="' + hash + '" onclick="navigate(\'' + hash + '\')">'
      + (r.image ? '<img src="' + esc(anvMid(r.image)) + '" alt="' + esc(r.name) + '" loading="lazy">' : '')
      + '<figcaption>' + (kickerFn && kickerFn(r) ? '<em class="nx-place-kicker">' + esc(kickerFn(r)) + '</em>' : '') + '<b>' + esc(r.name) + '</b><span>' + esc(r.summary || '') + '</span></figcaption></figure>';
  }).join('') + '</div>';
}

// ══ SPELLBOOK ════════════════════════════════════════════════════════════════

var SB_TYPES = ['Bubbleseed', 'Featherflow', 'Steelfist', 'Flamerage', 'Freeweave'];
var _sb = null;
var _sbSpells = null;
var _sbLoading = null;

// Live spells, the same table the character sheets read. A spell with no
// classes is one Anavale does not use (2024 PHB only), so it is left out.
function loadWikiSpells() {
  if (_sbSpells) return Promise.resolve(_sbSpells);
  if (!_sbLoading) {
    _sbLoading = window.calWikiFetch('spells', '&classes=neq.%7B%7D&order=name&limit=1000').then(function(rows) {
      if (!Array.isArray(rows)) throw new Error('spells not loaded');
      _sbSpells = rows;
      return rows;
    });
    _sbLoading.catch(function() { _sbLoading = null; });
  }
  return _sbLoading;
}

function sbLevel(s) { return s.level || 0; }

function sbCast(s) {
  var ct = String(s.casting_time || 'Action'), i = ct.indexOf(',');
  var main = i >= 0 ? ct.slice(0, i) : ct;
  var low = main.toLowerCase();
  return { full: ct, main: main, rest: i >= 0 ? ct.slice(i + 1).trim() : '',
    cls: low.indexOf('bonus') === 0 ? 'sb-cc-bonus' : low.indexOf('reaction') === 0 ? 'sb-cc-reaction' : low.indexOf('action') === 0 ? 'sb-cc-action' : '' };
}

function sbParts(s) { return Array.isArray(s.components) ? s.components.join(', ') : String(s.components || ''); }

function sbSortValue(s, key) {
  if (key === 'level') return sbLevel(s);
  if (key === 'school') return s.school || '';
  if (key === 'cast') return String(s.casting_time || '');
  if (key === 'range') return String(s.range || '');
  if (key === 'dur') return String(s.duration || '');
  return s.name || '';
}

function sbRowHtml(s) {
  var c = sbCast(s), range = esc(s.range || ''), dur = esc(s.duration || ''), parts = esc(sbParts(s));
  var school = esc(s.school || ''), lv = sbLevel(s), open = !!_sb.open[s.id];
  var desc = String(s.spell_desc || '') + (s.higher_levels ? ' At higher levels: ' + s.higher_levels : '');
  var tags = (s.concentration ? '<span class="sb-tag sb-tag-conc">CONCENTRATION</span>' : '')
    + (s.ritual ? '<span class="sb-tag sb-tag-ritual">RITUAL</span>' : '');
  var types = (s.types || []).map(function(t) { return '<span class="sb-type sb-t-' + esc(t.toLowerCase()) + '">' + esc(t) + '</span>'; }).join('');
  var thumb = s.image
    ? '<img class="sb-th" src="' + esc(anvThumb(s.image)) + '" alt="" loading="lazy">'
    : '<span class="sb-th" aria-hidden="true">' + esc(String(s.name || '?').charAt(0).toUpperCase()) + '</span>';
  return '<div class="sb-grid sb-tr">'
    + '<div class="c-th">' + thumb + '</div>'
    + '<div class="c-nm"><b>' + esc(s.name) + '</b><div class="sb-types">' + types + '</div></div>'
    + '<div class="c-lv">' + lv + '</div>'
    + '<div class="c-sc">' + school + '</div>'
    + '<div class="c-ct"><div class="sb-ct1 ' + c.cls + '">' + esc(c.main) + '</div><div class="sb-ct2">' + esc(c.rest) + '</div></div>'
    + '<div class="c-rg">' + range + '</div>'
    + '<div class="c-cp">' + parts + '</div>'
    + '<div class="c-du">' + dur + '<div class="sb-tags">' + tags + '</div></div>'
    + '<div class="c-info"><span><em>Level</em>' + lv + '</span><span>' + school + '</span>'
    +   '<span class="sb-ct1 ' + c.cls + '"><em>Cast</em>' + esc(c.full) + '</span><span><em>Range</em>' + range + '</span>'
    +   '<span><em>Lasts</em>' + dur + '</span>' + tags + '<span><em>Parts</em>' + parts + '</span></div>'
    + '<div class="c-ds"><div class="sb-desc' + (open ? ' open' : '') + '">' + esc(desc) + '</div>'
    +   (desc.length > 110 ? '<button type="button" class="sb-more" data-id="' + esc(s.id) + '" aria-expanded="' + open + '">' + (open ? 'Show less' : 'Read more') + '</button>' : '')
    + '</div></div>';
}

function renderSpells() {
  var list = document.getElementById('sb-list');
  if (!list || !_sbSpells) return;
  var q = _sb.q.toLowerCase();
  var rows = _sbSpells.filter(function(s) {
    if (_sb.type && (s.types || []).indexOf(_sb.type) === -1) return false;
    if (_sb.lv !== '' && String(sbLevel(s)) !== _sb.lv) return false;
    if (_sb.ct && String(s.casting_time || 'Action').toLowerCase().indexOf(_sb.ct.toLowerCase()) === -1
        && !(_sb.ct === 'Minute' && /hour/i.test(s.casting_time || ''))) return false;
    return !q || (s.name + ' ' + (s.school || '') + ' ' + (s.spell_desc || '')).toLowerCase().indexOf(q) !== -1;
  }).sort(function(a, b) {
    var x = sbSortValue(a, _sb.sk), y = sbSortValue(b, _sb.sk);
    var r = typeof x === 'number' ? x - y : x.localeCompare(y, undefined, { numeric: true });
    return (r || a.name.localeCompare(b.name)) * _sb.sd;
  });

  var head = function(key, label) {
    var on = _sb.sk === key;
    return '<div><button type="button" data-sort="' + key + '">' + label + '<span class="sb-arrow' + (on ? ' on' : '') + '">' + (on && _sb.sd < 0 ? '&#9660;' : '&#9650;') + '</span></button></div>';
  };
  document.getElementById('sb-head').innerHTML = '<div></div>' + head('name', 'Name') + head('level', 'Lvl') + head('school', 'School')
    + head('cast', 'Casting time') + head('range', 'Range') + '<div>Parts</div>' + head('dur', 'Duration') + '<div>What it does</div>';
  document.getElementById('sb-count').textContent = rows.length + (rows.length === 1 ? ' spell' : ' spells');
  list.innerHTML = rows.map(sbRowHtml).join('') || '<div class="sb-empty">No spells match your search.</div>';
}

function initSpellbook() {
  var lib = document.querySelector('.sb-lib');
  var bind = function(id, event, key) {
    var el = document.getElementById(id);
    el.addEventListener(event, function() { _sb[key] = el.value; renderSpells(); });
  };
  bind('sb-search', 'input', 'q');
  bind('sb-lv', 'change', 'lv');
  bind('sb-ct', 'change', 'ct');

  lib.addEventListener('click', function(e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-type')) {
      _sb.type = btn.getAttribute('data-type');
      lib.querySelectorAll('#sb-types .sb-tab').forEach(function(b) { b.classList.toggle('on', b === btn); });
    } else if (btn.hasAttribute('data-sort')) {
      var key = btn.getAttribute('data-sort');
      if (_sb.sk === key) _sb.sd = -_sb.sd; else { _sb.sk = key; _sb.sd = 1; }
    } else if (btn.hasAttribute('data-id')) {
      var id = btn.getAttribute('data-id');
      _sb.open[id] = !_sb.open[id];
    } else return;
    renderSpells();
  });

  loadWikiSpells().then(renderSpells).catch(function() {
    var list = document.getElementById('sb-list');
    if (list) list.innerHTML = '<div class="sb-empty">The spellbook would not open. Check your connection and reload the page.</div>';
  });
}

// ══ INIT ═════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', function() {
  buildSidebar();
  buildSearchIndex();
  buildWikiLinkMap();
  handleRoute();   // router.js wired to hashchange; call once on load
});
