// ══ TOP MENU PANELS — js/wiki-menu.js ═══════════════════════════════════
// The full-width panels under the top bar (DM 2026-12-31). Two shapes:
//   split: a list, then another list, then a preview (Places,
//          Organizations), with a wide picture on top where there is one
//   cards: picture cards (Faith & Religion, People, World)
//   shelves: region pictures over rows of portraits (Creatures)
// A name is always the link to its own page. Lists stop at ten with View All.
// ========================================================================

var MENU_LIMIT = 10;

// One line under each god and religion card, from player-safe text only
var MENU_GOD_LINES = {
  grak:    'The fallen god of order. People lower their voices at his name.',
  nara:    'God of wild magic and living things, fractured by the Partition.',
  oro:     'God of color and joy, and the most widely worshipped.',
  solvara: 'God of secrets and shadow, who holds something back.',
  thyun:   'God of memory and patience, born from the Partition.'
};
var MENU_RELIGION_LINES = {
  brightcreed: 'Color is sacred, and joy is a form of devotion.',
  stillkeep:   'A monastic order devoted to remembering the world accurately.',
  veilborn:    'A secretive faith that believes Solvara guards a hidden truth.'
};

// A few words under each nation, from player-safe text only
var MENU_NATION_LINES = {
  bunari:              'Seafarers who think leaving is good',
  dingurei:            'Scholars studying the Partition Scar',
  janiveth:            'Steadfast keepers of the mountain passes',
  opuri:               'Quiet listeners of Opu Forest',
  solenmere:           'Colorful diplomats who welcome everyone',
  zippan:              'Proud bakers, crafters and festival champions',
  'kalori-republic':   'Young republic where all are equal',
  verdathi:            'Ancient keepers of the rainforest',
  solvanu:             'Patient contemplatives who read color',
  tekhari:             'Inventors who trust evidence over tradition',
  vorrkai:             'Fjord warriors who earn honor',
  'auvari-remnance':   'Proud heirs of a fallen empire',
  'sorvathi-conclave': 'Devout worshippers of Oro',
  'telvari-exchange':  'Charming merchants who remember everything',
  vokrath:             'Desert raiders with a code'
};

// Menu copies of the region pictures, cut to the size the menu draws them
function mmArt(name, w) { return 'assets/images/menu/' + name + '-' + w + '.webp'; }

// Only the pictures a panel is showing are asked for (egress). sizes is
// given with a srcset so a phone takes the smaller banner.
function mmImg(src, cls, srcset) {
  return src ? '<img class="' + (cls || '') + '"' + (srcset ? ' data-srcset="' + esc(srcset) + '" sizes="(max-width: 640px) 110vw, 1344px"' : '')
    + ' data-src="' + esc(src) + '" alt="">' : '';
}
function loadMegaImages(root) {
  root.querySelectorAll('img[data-src]').forEach(function(img) {
    if (!img.closest('[hidden]')) mmLoad(img);
  });
}
function mmLoad(img) {
  if (img.hasAttribute('data-srcset')) img.srcset = img.getAttribute('data-srcset');
  img.src = img.getAttribute('data-src');
  img.removeAttribute('data-src');
  img.removeAttribute('data-srcset');
}

// Pictures are fetched before a menu opens: with a mouse, what each panel
// shows first is fetched once the page is idle; otherwise as soon as a
// finger, pointer or keyboard reaches the menu.
function mmWarm(e) {
  var group = e.target.closest && e.target.closest('.wnav-group--mega');
  if (group) loadMegaImages(group);
}
['pointerover', 'pointerdown', 'focusin'].forEach(function(type) {
  document.addEventListener(type, mmWarm, { passive: true });
});
function mmWarmWhenIdle(nav) {
  if (!navHovers() || (navigator.connection && navigator.connection.saveData)) return;
  var run = function() {
    var go = function() {
      loadMegaImages(nav);
      // The other regions' banners and emblems are small site files, not
      // storage pictures, so they are fetched too and switching is instant
      nav.querySelectorAll('.mm-banner img[data-src], .mm-em img[data-src]').forEach(mmLoad);
    };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 600);
  };
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
}

// A rumoured (teaser) entry never shows its picture, only its first letter
function mmThumb(t, cls) {
  var src = t.vis === 'teaser' ? '' : t.img;
  return '<span class="' + cls + (src ? '' : ' is-empty') + '">'
    + (src ? mmImg(anvThumb(src)) : '<span aria-hidden="true">' + esc(navSortName(t.label).charAt(0)) + '</span>')
    + '</span>';
}

function mmOpen(cls, hash, extra) {
  return '<a class="mega-link ' + cls + '" href="#' + esc(hash) + '" data-hash="' + esc(hash) + '"' + (extra || '') + '>';
}
// A name that is a link, with the arrow that says so
function mmName(t, cls) { return mmOpen('mm-title ' + (cls || ''), t.hash) + navLabel(t.label, t.vis) + '</a>'; }

// A list row that goes to a page: { label, hash, img, vis }
function mmRow(t, extra, noThumb) {
  return mmOpen('mm-row', t.hash, extra) + (noThumb ? '' : mmThumb(t, 'mm-th'))
    + '<span class="mm-text">' + navLabel(t.label, t.vis) + '</span></a>';
}

// Rows in one or two columns, the first ten showing
function mmList(rows, two) {
  var html = rows.map(function(t, i) {
    return mmRow(t, i >= MENU_LIMIT ? ' hidden' : '');
  }).join('');
  return '<div class="mm-list' + (two ? ' mm-list--two' : '') + '">' + html + '</div>' + mmMoreButton(rows.length);
}
function mmMoreButton(n, limit) {
  return n > (limit || MENU_LIMIT) ? '<button type="button" class="mm-more" onclick="mmMore(this)">View All</button>' : '';
}
function mmMore(btn) {
  var box = btn.closest('[data-more]') || btn.previousElementSibling;
  box.querySelectorAll('[hidden]').forEach(function(el) { el.hidden = false; });
  btn.remove();
  loadMegaImages(box);
}

// ── Choosing within a panel ─────────────────────────────────────────────
// Pointing at a row previews it, clicking its name opens its page. A touch
// screen has no pointing, so there the first tap previews and the name in
// the preview opens the page.
function mmCanHover() { return window.matchMedia('(hover: hover)').matches; }
function mmSelect(el) {
  var group = el.getAttribute('data-group');
  var id = el.getAttribute('data-sel');
  var scope = el.closest('[data-scope="' + group + '"]');
  if (!scope) return;
  var hadFocus = document.activeElement === el;
  scope.querySelectorAll('[data-sel][data-group="' + group + '"]').forEach(function(x) {
    x.classList.toggle('is-on', x.getAttribute('data-sel') === id);
  });
  scope.querySelectorAll('[data-pane][data-group="' + group + '"]').forEach(function(x) {
    x.hidden = x.getAttribute('data-pane') !== id;
  });
  loadMegaImages(scope);
  // Each region pane carries its own region list, so keep keyboard focus on
  // the copy that is now showing
  if (hadFocus && el.closest('[hidden]')) {
    var twin = Array.prototype.filter.call(scope.querySelectorAll('[data-sel="' + id + '"][data-group="' + group + '"]'),
      function(x) { return !x.closest('[hidden]'); })[0];
    if (twin) twin.focus({ preventScroll: true });
  }
}
function mmPoint(el) { if (mmCanHover()) mmSelect(el); }
function mmTap(event, el) {
  if (el.tagName === 'A' && (mmCanHover() || el.classList.contains('is-on'))) return;
  event.preventDefault();
  mmSelect(el);
}
// A selector row: a link when it has a page of its own, otherwise a button
function mmSelector(group, id, on, hash, inner, cls) {
  var attrs = ' data-group="' + esc(group) + '" data-sel="' + esc(id) + '"'
    + ' onmouseenter="mmPoint(this)" onfocus="mmPoint(this)" onclick="mmTap(event, this)"';
  var klass = 'mm-row ' + (cls || '') + (on ? ' is-on' : '');
  if (hash) return mmOpen(klass, hash, attrs) + inner + '</a>';
  return '<button type="button" class="' + klass + '"' + attrs + '>' + inner + '</button>';
}
function mmPane(group, id, on, html) {
  return '<div data-group="' + esc(group) + '" data-pane="' + esc(id) + '"' + (on ? '' : ' hidden') + '>' + html + '</div>';
}
function mmHead(label) { return '<div class="nav-head">' + esc(label) + '</div>'; }
// The picture drifts slowly right to left under that region's weather
function mmBanner(t, key) {
  return '<div class="mm-banner mm-banner--' + esc(key) + '">'
    + mmImg(t.img, 'mm-pan', mmArt(key, 660) + ' 660w, ' + mmArt(key, 1400) + ' 1400w')
    + (window.anvRegionFx ? anvRegionFx(key) : '') + '<div class="mm-banner-cap">' + mmName(t, 'mm-title--xl') + '</div></div>';
}

// ── Places: region, then nation, then its cities and towns ──────────────
function mmPlaces(data) {
  var tabs = data.regions.map(function(r) {
    return { r: r,
      nations: data.nations.filter(function(n) { return n.region === r.id; }),
      pois: data.pois.filter(function(p) { return p.region === r.id; }),
      cities: data.cities.filter(function(c) { return c.region === r.id; }) };
  }).filter(function(x) { return x.nations.length || x.pois.length || x.cities.length; });
  if (!tabs.length) return '';

  var panes = tabs.map(function(x, i) {
    var r = x.r, group = 'place-' + r.id;
    var first = x.nations.length ? x.nations[0].id : 'landmarks';

    var list = mmHead('Nations of ' + r.name) + x.nations.map(function(n) {
      var sigil = window.NationExtra ? NationExtra.sigilUrl(n.id) : null;
      var icon = '<span class="mm-em' + (sigil ? '' : ' is-empty') + '">'
        + (sigil ? mmImg(sigil) : '<span aria-hidden="true">' + esc(navSortName(n.name).charAt(0)) + '</span>') + '</span>';
      return mmSelector(group, n.id, n.id === first, 'nation/' + n.id,
        icon + '<span class="mm-stack"><span class="mm-text">' + navLabel(n.name, getVisibility(n)) + '</span>'
          + (MENU_NATION_LINES[n.id] && getVisibility(n) !== 'teaser' ? '<span class="mm-note">' + esc(MENU_NATION_LINES[n.id]) + '</span>' : '') + '</span>');
    }).join('');
    if (x.pois.length) list += mmHead('Also here') + mmSelector(group, 'landmarks', first === 'landmarks', null,
      '<span class="mm-text">Landmarks &amp; Points of Interest</span>');

    var details = x.nations.map(function(n) {
      var t = data.tile(n, 'nation');
      // Capital first, then cities, then towns
      var towns = SETTLEMENT_GROUPS.reduce(function(all, g) {
        return all.concat(data.cities.filter(function(c) {
          return c.nation === n.id && g.types.indexOf(c.type || c.city_type || 'town') >= 0;
        }).map(function(c) {
          var row = data.tile(c, 'city');
          if ((c.type || c.city_type) === 'capital') row.label = navSortName(c.name) + ' (Capital)';
          return row;
        }));
      }, []);
      var pic = (t.vis !== 'teaser' && t.img) ? '<div class="mm-pic">' + mmImg(anvThumb(t.img)) + '</div>' : '';
      return mmPane(group, n.id, n.id === first, '<div class="mm-detail' + (pic ? '' : ' no-pic') + '">' + pic
        + '<div>' + mmName(t) + (towns.length ? mmHead('Cities and towns') + mmList(towns) : '') + '</div></div>');
    }).join('');
    if (x.pois.length) details += mmPane(group, 'landmarks', first === 'landmarks',
      mmHead('Landmarks & Points of Interest')
      + mmList(x.pois.map(function(p) { return data.tile(p, 'poi'); }), true));

    var banner = mmBanner({ label: r.name, hash: 'region/' + r.id, img: r.art }, r.id);
    return mmPane('region', r.id, !i, '<div data-scope="' + group + '">' + banner
      + '<div class="mm-split"><div class="mm-col mm-col--tabs" data-slot="tabs"></div>'
      + '<div class="mm-col mm-col--list">' + list + '</div>'
      + '<div class="mm-col mm-col--detail">' + details + '</div></div></div>');
  });
  return mmRegionTabs(tabs.map(function(x) { return x.r; }), panes, 'region/');
}

// The region list sits inside each region's pane, under its wide picture
function mmRegionTabs(regions, panes, hashPrefix) {
  var html = panes.map(function(pane, i) {
    var tabs = mmHead('Region') + regions.map(function(r, j) {
      return mmSelector('region', r.id, i === j, hashPrefix ? hashPrefix + r.id : null,
        '<span class="mm-text">' + esc(r.name) + '</span>');
    }).join('');
    return pane.replace('data-slot="tabs">', 'data-slot="tabs">' + tabs);
  }).join('');
  return '<div class="mega-inner" data-scope="region">' + html + '</div>';
}

// ── Creatures: region pictures on top, a shelf of portraits per type ────
var MENU_SHELF = 8;
function mmCreatures(data) {
  var tiers = TIER_GROUPS.slice().sort(navByName);
  var tabs = data.regions.map(function(r) {
    // People with stat blocks (tier "humanoid", like the Grusk) are not creatures
    var here = data.creatures.filter(function(c) { return c.tier !== 'humanoid' && (c.regions || []).indexOf(r.id) >= 0; });
    return { r: r, shelves: tiers.map(function(g) {
      return { g: g, list: here.filter(function(c) { return g.tiers.indexOf(c.tier) >= 0; }) };
    }).filter(function(x) { return x.list.length; }) };
  }).filter(function(x) { return x.shelves.length; });
  if (!tabs.length) return '';

  // Pointing at a picture shows that region; its name opens the region page
  var tiles = tabs.map(function(x, i) {
    var r = x.r;
    return mmSelector('beast', r.id, !i, 'region/' + r.id,
      mmImg(mmArt(r.id, 660), 'mm-pan') + (window.anvRegionFx ? anvRegionFx(r.id) : '')
      + '<span class="mm-region-name"><span class="mm-text">' + esc(r.name) + '</span></span>',
      'mm-region mm-banner--' + r.id);
  }).join('');

  var panes = tabs.map(function(x, i) {
    return mmPane('beast', x.r.id, !i, x.shelves.map(function(k) {
      var faces = k.list.map(function(c, j) {
        var t = data.tile(c, 'creature');
        return mmOpen('mm-face', t.hash, j >= MENU_SHELF ? ' hidden' : '')
          + mmThumb(t, 'mm-round') + '<span class="mm-face-name"><span class="mm-text">' + navLabel(t.label, t.vis) + '</span></span></a>';
      }).join('');
      return '<div class="mm-shelf" data-more><div class="mm-shelf-label"><h4>' + esc(k.g.label) + '</h4>'
        + mmMoreButton(k.list.length, MENU_SHELF) + '</div><div class="mm-faces">' + faces + '</div></div>';
    }).join(''));
  }).join('');

  return '<div class="mega-inner" data-scope="beast"><div class="mm-regions">' + tiles + '</div>' + panes
    + '<div class="mm-all">' + mmOpen('mm-head-link', 'creatures') + 'All Creatures</a></div></div>';
}

// ── Organizations: type, then the organizations ─────────────────────────
function mmOrgs(data) {
  var kindOf = function(o) { return o.type || o.org_type || ''; };
  var known = [];
  var kinds = ORG_KINDS.map(function(k) {
    var list = data.orgs.filter(function(o) { return k.types.indexOf(kindOf(o)) >= 0; });
    known = known.concat(list);
    return { label: k.label, list: list };
  });
  kinds.push({ label: 'Other', list: data.orgs.filter(function(o) { return known.indexOf(o) < 0; }) });
  kinds = kinds.filter(function(k) { return k.list.length; });
  if (!kinds.length) return '';

  var tabs = mmHead('Type') + kinds.map(function(k, i) {
    return mmSelector('org', k.label, !i, null, '<span class="mm-text">' + esc(k.label) + '</span>');
  }).join('');
  var details = kinds.map(function(k, i) {
    return mmPane('org', k.label, !i, mmHead(k.label)
      + mmList(k.list.map(function(o) { return data.tile(o, 'org'); }), true));
  }).join('');
  return '<div class="mega-inner" data-scope="org"><div class="mm-split mm-split--two">'
    + '<div class="mm-col mm-col--tabs">' + tabs + '</div><div class="mm-col mm-col--detail">' + details + '</div></div></div>';
}

// ── Picture cards ───────────────────────────────────────────────────────
// group: { head, hash, cols, shape, cards: [{label, hash, img, vis, emblem, line}] }
function mmCards(groups) {
  return '<div class="mega-inner">' + groups.map(function(g) {
    if (!g.cards.length) return '';
    var head = g.head ? (g.hash ? mmOpen('nav-head mm-head-link', g.hash) + esc(g.head) + '</a>' : mmHead(g.head)) : '';
    return head + '<div class="mm-cards mm-cards--' + g.cols + '">' + g.cards.map(function(c, i) {
      var src = c.vis === 'teaser' ? '' : c.img;
      return mmOpen('mm-card', c.hash, i >= MENU_LIMIT ? ' hidden' : '')
        + '<span class="mm-art mm-art--' + (g.shape || 'std') + (src ? '' : ' is-empty') + '">'
        + (src ? mmImg(anvThumb(src)) : '<span aria-hidden="true">' + esc(navSortName(c.label).charAt(0)) + '</span>')
        + (c.emblem ? mmImg(c.emblem, 'mm-emblem') : '') + '</span>'
        + '<span class="mm-card-name"><span class="mm-text">' + navLabel(c.label, c.vis) + '</span></span>'
        + (c.line ? '<span class="mm-line">' + esc(c.line) + '</span>' : '')
        + '</a>';
    }).join('') + '</div>' + mmMoreButton(g.cards.length);
  }).join('') + '</div>';
}

function buildSidebar() {
  var currentHash = getHash();
  var nav = document.getElementById('sidebar-nav');
  if (!nav) return;

  function visible(list) { return list.filter(function(x) { return getVisibility(x) !== 'hidden'; }).sort(navByName); }
  function all(name) { return typeof window[name] !== 'undefined' ? window[name] : []; }
  var regions   = typeof REGIONS !== 'undefined' ? REGIONS : [];
  var items     = visible(typeof ITEMS !== 'undefined' ? ITEMS : []);
  var data = {
    nations:   visible(typeof NATIONS !== 'undefined' ? NATIONS : []),
    cities:    visible(typeof CITIES !== 'undefined' ? CITIES : []),
    creatures: visible(typeof CREATURES !== 'undefined' ? CREATURES : []),
    orgs:      visible(typeof ORGANIZATIONS !== 'undefined' ? ORGANIZATIONS : []),
    pois:      visible(typeof POIS !== 'undefined' ? POIS : []),
    chars:     visible(typeof CHARACTERS !== 'undefined' ? CHARACTERS : []),
    religions: visible(typeof RELIGIONS !== 'undefined' ? RELIGIONS : []),
    // Every region, A to Z
    regions: ['caparia', 'jugabi', 'nombi', 'sohot'].map(function(id) {
      var r = regions.filter(function(x) { return x.id === id; })[0];
      return { id: id, name: r ? r.name : titleCase(id),
               art: mmArt(id, 1400) };
    }),
    tile: function(x, type) { return { label: x.name, hash: type + '/' + x.id, img: x.image, vis: getVisibility(x) }; }
  };

  var menus = [];
  function add(label, html) { if (html) menus.push([label, html]); }

  add('Creatures', mmCreatures(data));

  var gods = data.chars.filter(function(c) { return MENU_GOD_LINES[c.id]; });
  add('Faith & Religion', mmCards([
    { head: 'Gods', hash: 'gods', cols: 5, shape: 'tall', cards: gods.map(function(g) {
      var t = data.tile(g, 'character'); t.hash = 'gods'; t.line = MENU_GOD_LINES[g.id]; return t; }) },
    { head: 'Religions', hash: 'faiths', cols: 3, shape: 'wide', cards: data.religions.map(function(r) {
      var t = data.tile(r, 'religion'); t.line = MENU_RELIGION_LINES[r.id];
      t.emblem = 'assets/images/sigils/sigil-' + r.id + '.svg'; return t; }) }
  ]));

  // Items has its own page
  if (typeof renderItemsPage === 'function') menus.push(['Items', null, 'items']);
  else if (items.length) add('Items', mmCards([{ cols: 5, cards: items.map(function(x) { return data.tile(x, 'item'); }) }]));

  add('Organizations', mmOrgs(data));
  if (data.chars.length) add('People', mmCards([{ head: 'Characters', cols: 5, cards: data.chars.map(function(c) { return data.tile(c, 'character'); }) }]));
  add('Places', mmPlaces(data));
  menus.push(['Spells', null, 'spells']);
  add('World', mmCards([{ cols: 5, cards: [
    { label: 'Calendar', hash: 'calendar', img: 'assets/images/calendar/gobblewump-map.webp' },
    { label: 'Color & The Dimming', hash: 'color', img: 'assets/images/calendar/doopu-peaks.webp' },
    { label: 'Gigglegloom', hash: 'gigglegloom', img: mmArt('reveltown', 660) },
    { label: 'Weather', hash: 'weather', img: mmArt('nombi', 660) },
    { label: 'World History', hash: 'history', img: 'assets/images/calendar/partition-scar.webp' }] }]));

  nav.innerHTML = menus.sort(function(a, b) { return a[0].localeCompare(b[0]); }).map(function(m) {
    return m[2] ? makeNavLink(m[0], m[2]) : makeNavGroup(m[0], m[1]);
  }).join('');
  updateSidebarActive(currentHash);
  mmWarmWhenIdle(nav);
}
