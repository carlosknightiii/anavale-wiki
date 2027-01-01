// ══ ROUTER — js/router.js ══════════════════════════════════════════════
// Hash-based routing for the Anavale Wiki.
// URL format: #section   or   #type/id
//   #home          → home page
//   #gigglegloom   → Gigglegloom page
//   #gigglegloom/featherflow → that type on the page
//   #color         → Color & The Dimming
//   #gods          → Gods
//   #rumors        → Rumours
//   #spells        → Spellbook page
//   #history       → World History (timeline and events)
//   #calendar      → The Anavale Calendar (The Calendar / Weather tabs)
//   #weather       → Same page, opened on the Weather tab
//   #region/caparia        → Region page
//   #nation/solenmere      → Nation entry
//   #city/solenveil        → City entry
//   #creatures, #creature  → All creatures
//   #creature/common       → One group (common, rare, dangerous)
//   #creature/common/jugabi → One group in one region
//   #region #nation #city #poi #org #character #species #lore
//                          → Parent page listing everything of that kind
//   #creature/fluffets     → Creature entry
//   #org/the-formery       → Organization entry
//   #item/voidblush-vial   → Item entry
//   #poi/partition-scar    → POI entry
//   #faiths                → Faith & Religion overview
//   #religion/brightcreed  → Religion entry
// ======================================================================

function getHash() {
  // Tolerates doubled or trailing marks: #creature/#common, #org/
  return window.location.hash.replace(/#/g, '').replace(/\/+$/, '') || 'home';
}

function parseHash(hash) {
  var parts = hash.split('/');
  return { type: parts[0] || 'home', id: parts[1] || null };
}

function navigate(hash) {
  window.location.hash = hash;
}

function handleRoute() {
  var hash    = getHash();
  var parsed  = parseHash(hash);
  var el      = document.getElementById('wiki-content');
  if (!el) return;

  // Clear and render
  el.innerHTML = '';

  var type = parsed.type;
  var id   = parsed.id;

  if      (type === 'home')          renderHome(el);
  else if (type === 'gigglegloom')   renderGigglegloom(el);
  else if (type === 'color')         renderColor(el);
  else if (type === 'gods')          renderGods(el);
  else if (type === 'rumors')        renderRumors(el);
  else if (type === 'spells')        renderSpellsPage(el);
  else if (type === 'items' || (type === 'item' && !id)) renderItemsPage(el);
  else if (type === 'creatures' || type === 'creature') {
    if (!id || TIER_GROUPS.some(function(g) { return g.key === id; })) renderBestiary(el, id, hash.split('/')[2]);
    else                             renderCreature(id, el);
  }
  else if (type === 'faiths' || (type === 'religion' && !id)) renderFaiths(el);
  else if (!id && INDEX_PAGES[type]) INDEX_PAGES[type](el);
  else if (type === 'history')       renderHistoryPage(el);
  else if (type === 'calendar')      renderCalendarPage(el, 'cal');
  else if (type === 'weather')       renderCalendarPage(el, 'wx');
  else if (type === 'region'  && id) renderRegion(id, el);
  else if (type === 'nation'  && id) renderNation(id, el);
  else if (type === 'city'    && id) renderCity(id, el);
  else if (type === 'org'     && id) renderOrg(id, el);
  else if (type === 'item'    && id) renderItem(id, el);
  else if (type === 'poi'     && id) renderPOI(id, el);
  else if (type === 'character'&& id) renderCharacter(id, el);
  else if (type === 'religion'&& id) renderReligion(id, el);
  else if (type === 'lore'    && id) renderLore(id, el);
  else if (type === 'species' && id) renderSpeciesPage(id, el);
  else                               renderNotFound(el, hash);

  wikiRestoreScroll();
  if (typeof closeMobileNav === 'function') closeMobileNav();
  updateSidebarActive(id && type === 'gigglegloom' ? type : hash);
  addWikiLinks();
  // #gigglegloom/<type> lands on that type's card
  if (type === 'gigglegloom' && id) setTimeout(function() {
    var card = document.querySelector('.gg-type.gg-c-' + id.replace(/[^a-z]/g, ''));
    if (card) card.scrollIntoView({ block: 'start' });
  }, 80);
}

function updateSidebarActive(hash) {
  // Remove all active states
  document.querySelectorAll('.mega-link.active').forEach(function(el) {
    el.classList.remove('active');
  });

  // Mark matching link active
  document.querySelectorAll('.wnav-link.active').forEach(function(el) { el.classList.remove('active'); });
  document.querySelectorAll('.mega-link[data-hash]').forEach(function(el) {
    if (el.getAttribute('data-hash') === hash) el.classList.add('active');
  });

  // An item's own page belongs under Items, a person's under People
  var activeLink = document.querySelector('[data-hash="' + hash + '"]')
    || (hash.indexOf('item/') === 0 ? document.querySelector('[data-hash="items"]') : null)
    || (hash.indexOf('character/') === 0 ? document.querySelector('[data-hash="character"]') : null)
    || (/^[a-z]+$/.test(hash) ? document.querySelector('.mega-link[data-hash^="' + (hash === 'region' ? 'nation' : hash) + '/"]') : null);

  // Highlight the top-bar menu that holds the current page
  document.querySelectorAll('.wnav-link.has-active').forEach(function(el) { el.classList.remove('has-active'); });
  var group = activeLink && activeLink.closest ? activeLink.closest('.wnav-group') : null;
  if (group) group.querySelector('.wnav-link').classList.add('has-active');
}

// ── Top bar (index.html .wnav): dropdown menus, phone menu and search ──
function closeNavGroups(except) {
  document.querySelectorAll('.wnav-group.open').forEach(function(g) {
    if (g === except) return;
    g.classList.remove('open');
    g.querySelector('.wnav-link').setAttribute('aria-expanded', 'false');
    g.removeAttribute('data-hovered');
  });
}
function toggleNavGroup(btn) {
  var group = btn.parentElement;
  var open = !group.classList.contains('open');
  // Pointing already opened it, so the click that follows keeps it open
  if (!open && navHovers() && group.hasAttribute('data-hovered')) { group.removeAttribute('data-hovered'); return; }
  closeNavGroups(group);
  group.classList.toggle('open', open);
  if (open && typeof loadMegaImages === 'function') loadMegaImages(group);
  btn.setAttribute('aria-expanded', String(open));
}
// With a mouse on a wide screen, the menus open by pointing at their names.
// The short waits stop a passing pointer from opening or dropping a menu.
function navHovers() { return window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1201px)').matches; }
var _navHoverTimer = null;
function openNavGroup(group) {
  if (!group.classList.contains('open')) {
    toggleNavGroup(group.querySelector('.wnav-link'));
    group.setAttribute('data-hovered', '');
  }
}
document.addEventListener('pointerover', function(e) {
  if (e.pointerType !== 'mouse' || !navHovers()) return;
  var group = e.target.closest('.wnav-group');
  if (!group) return;
  if (e.relatedTarget && group.contains(e.relatedTarget)) return;
  clearTimeout(_navHoverTimer);
  _navHoverTimer = setTimeout(function() {
    if (group.classList.contains('wnav-group--mega')) openNavGroup(group);
    else closeNavGroups();
  }, document.querySelector('.wnav-group.open') ? 60 : 120);
});
document.addEventListener('pointerout', function(e) {
  if (e.pointerType !== 'mouse' || !navHovers()) return;
  var group = e.target.closest('.wnav-group');
  if (!group || (e.relatedTarget && group.contains(e.relatedTarget))) return;
  clearTimeout(_navHoverTimer);
  _navHoverTimer = setTimeout(function() {
    if (!group.querySelector(':focus-visible')) closeNavGroups();
  }, 300);
});

function setMobileNav(open) {
  document.body.classList.toggle('nav-open', !!open);
  if (open) document.body.classList.remove('search-open');
  var btn = document.getElementById('mobile-nav-btn');
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
}
function toggleMobileNav() { setMobileNav(!document.body.classList.contains('nav-open')); }
function closeMobileNav() {
  setMobileNav(false);
  closeNavGroups();
  document.body.classList.remove('search-open');
}
function openMobileSearch() {
  var open = !document.body.classList.contains('search-open');
  closeMobileNav();
  document.body.classList.toggle('search-open', open);
  var input = document.getElementById('wiki-search');
  if (open && input) input.focus();
}
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeMobileNav(); });
document.addEventListener('click', function(e) {
  if (!e.target.closest) return;
  // A page link closes the menus, also when it is the page you are on
  if (e.defaultPrevented) return; // a tap that only chose something in a menu
  if (e.target.closest('.wnav .mega-link, .wnav .search-result')) closeMobileNav();
  // View All removes itself before this runs, so it is no longer inside its menu
  else if (document.contains(e.target) && !e.target.closest('.wnav-group')) closeNavGroups();
});

// Scroll memory (DM 2026-12-21): Back and Forward return to where you were on
// that page, and a data refresh re-render keeps your place. Each history entry
// gets a key in history.state; its scroll position is saved per key.
var _wikiScroll = {};
try { _wikiScroll = JSON.parse(sessionStorage.getItem('wikiScroll') || '{}') || {}; } catch (e) { _wikiScroll = {}; }
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function wikiScrollKey() { return history.state && history.state.wikiKey; }
function wikiRestoreScroll() {
  var k = wikiScrollKey();
  if (k && _wikiScroll[k] != null) {
    var y = _wikiScroll[k];
    window.scrollTo(0, y);
    // Again after images and late layout settle.
    setTimeout(function() { if (wikiScrollKey() === k) window.scrollTo(0, y); }, 150);
    setTimeout(function() { if (wikiScrollKey() === k) window.scrollTo(0, y); }, 600);
  } else {
    window.scrollTo(0, 0);
    if (!k) {
      var st = {}; for (var p in (history.state || {})) st[p] = history.state[p];
      st.wikiKey = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      history.replaceState(st, '', window.location.href);
    }
  }
}
var _wikiScrollTimer = null;
window.addEventListener('scroll', function() {
  var k = wikiScrollKey();
  if (!k) return;
  _wikiScroll[k] = window.scrollY;
  clearTimeout(_wikiScrollTimer);
  _wikiScrollTimer = setTimeout(function() {
    try { sessionStorage.setItem('wikiScroll', JSON.stringify(_wikiScroll)); } catch (e) {}
  }, 200);
}, { passive: true });

// Back to Top (DM 2026-12-31): the button shows once you are about a screen
// down the page.
function updateBackToTop() {
  var btn = document.getElementById('back-to-top');
  if (btn) btn.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.75);
}
function backToTop() {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
window.addEventListener('scroll', updateBackToTop, { passive: true });
window.addEventListener('resize', updateBackToTop);

// Wire up hashchange
window.addEventListener('hashchange', handleRoute);
