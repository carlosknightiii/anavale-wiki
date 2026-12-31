// ══ WIKI-TOC.JS — sticky page contents, Wikipedia style (DM 2026-12-31) ═════
// Built from the headings already on the page, so every renderer gets it with
// no extra code. Wide screens: a rail beside the article that stays put and
// marks the section you are reading. Narrower screens (or once hidden): a gold
// Contents button that opens the same list. A page needs two headings and at
// least half a screen of scrolling to get one. The rail starts under the header
// picture and sticks once you scroll past it.
(function() {
  var content = document.getElementById('wiki-content');
  var frame   = document.getElementById('wiki-frame');
  if (!content || !frame) return;

  var HEADINGS = '.nx-sec-h, .cw-h2, .cw-h3, .nx-body > h3, .section-heading';
  var HIDE_KEY = 'wikiTocHidden';

  var rail = document.getElementById('wiki-toc');
  var fab  = document.getElementById('wiki-toc-btn');
  var pop  = document.getElementById('wiki-toc-pop');

  var items = [];        // { el: heading, label, sub: bool, parent: index }
  var sig = '';
  var current = -1;      // -1 = (Top)
  var pinned = null;     // the entry just clicked, held until you scroll yourself
  var opened = {};       // parent index -> true/false, when you use a chevron
  var longEnough = false; // this page scrolls far enough to need a menu
  var flashTimer = null;

  function hidden() { try { return localStorage.getItem(HIDE_KEY) === '1'; } catch (e) { return false; } }
  function setHidden(v) { try { localStorage.setItem(HIDE_KEY, v ? '1' : '0'); } catch (e) {} }
  function calm() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function collect() {
    var list = [], parent = -1;
    if (content.querySelector('.home-page-wrap')) return list;   // the home page is a landing page
    content.querySelectorAll(HEADINGS).forEach(function(h) {
      var label = h.textContent.replace(/\s+/g, ' ').trim();
      if (!label || !h.getClientRects().length) return;
      var sub = h.tagName === 'H3' && !h.classList.contains('section-heading') && parent >= 0;
      list.push({ el: h, label: label, sub: sub, parent: sub ? parent : -1 });
      if (!sub) parent = list.length - 1;
    });
    return list;
  }

  function listHtml() {
    var html = '<ul class="wiki-toc-list"><li><a class="wiki-toc-link" data-i="-1">(Top)</a></li>';
    for (var i = 0; i < items.length; i++) {
      if (items[i].sub) continue;
      var kids = [];
      for (var j = i + 1; j < items.length && items[j].sub; j++) kids.push(j);
      html += '<li data-group="' + i + '">'
        + (kids.length ? '<button type="button" class="wiki-toc-chev" data-chev="' + i + '" aria-expanded="false" aria-label="Show subsections of ' + esc(items[i].label) + '"></button>' : '')
        + '<a class="wiki-toc-link" data-i="' + i + '">' + esc(items[i].label) + '</a>'
        + (kids.length ? '<ul class="wiki-toc-sub">' + kids.map(function(k) {
            return '<li><a class="wiki-toc-link" data-i="' + k + '">' + esc(items[k].label) + '</a></li>';
          }).join('') + '</ul>' : '')
        + '</li>';
    }
    return html + '</ul>';
  }

  function render() {
    var list = listHtml();
    rail.innerHTML = '<div class="wiki-toc-head"><span>Contents</span><button type="button" class="wiki-toc-toggle" data-toc="hide">Hide</button></div>' + list;
    pop.innerHTML = '<div class="wiki-toc-head"><span>Contents</span><button type="button" class="wiki-toc-toggle wiki-toc-dock" data-toc="dock">Keep open</button></div>' + list;
    // Real links, so they work with the keyboard and show a pointer.
    var hash = '#' + (window.location.hash.replace(/^#/, '') || 'home');
    [rail, pop].forEach(function(box) {
      box.querySelectorAll('.wiki-toc-link').forEach(function(a) { a.setAttribute('href', hash); });
    });
    mark();
  }

  function mark() {
    var group = current < 0 ? -1 : (items[current].sub ? items[current].parent : current);
    [rail, pop].forEach(function(box) {
      box.querySelectorAll('.wiki-toc-link').forEach(function(a) {
        var on = +a.getAttribute('data-i') === current;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      box.querySelectorAll('[data-group]').forEach(function(li) {
        var i = +li.getAttribute('data-group');
        var open = opened[i] !== undefined ? opened[i] : i === group;
        li.classList.toggle('is-open', open);
        var chev = li.querySelector('.wiki-toc-chev');
        if (chev) chev.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    // Keep the marked entry in view inside a long list.
    var a = rail.querySelector('.is-current');
    if (a && rail.clientHeight) {
      var r = a.getBoundingClientRect(), box = rail.getBoundingClientRect();
      if (r.top < box.top + 40 || r.bottom > box.bottom - 20) rail.scrollTop += r.top - box.top - box.height / 3;
    }
  }

  function spy() {
    if (!items.length) return;
    var next = -1;
    if (pinned !== null) next = pinned;
    else {
      var line = Math.min(160, window.innerHeight * 0.3);
      for (var i = 0; i < items.length; i++) {
        if (items[i].el.getBoundingClientRect().top <= line) next = i;
      }
      // The last sections may never reach the top of the screen.
      var doc = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2) next = items.length - 1;
    }
    if (next !== current) { current = next; opened = {}; mark(); }
  }

  // A short page has nowhere to jump to, so it gets no menu. Once shown it stays
  // for that page, so pictures loading can't make it blink.
  function layout() {
    var scrolls = document.documentElement.scrollHeight - window.innerHeight;
    if (scrolls >= window.innerHeight * 0.5) longEnough = true;
    var has = items.length > 1 && longEnough;
    frame.classList.toggle('has-toc', has);
    frame.classList.toggle('toc-hidden', hidden());
    if (!has) closePop();
    place();
  }

  // Distance from the top of .main, ignoring any entrance animation.
  function topOf(el) {
    var y = 0;
    while (el && el !== frame.offsetParent) { y += el.offsetTop; el = el.offsetParent; }
    return y;
  }

  // Start the rail below the header picture (or page title), which then runs the
  // full width above it.
  function place() {
    content.querySelectorAll('.wiki-toc-span').forEach(function(n) { n.classList.remove('wiki-toc-span'); });
    rail.style.marginTop = '';
    if (!frame.classList.contains('has-toc') || !rail.offsetParent) return;
    var head = content.querySelector('.nx-hero, .page-header');
    if (head) {
      head.classList.add('wiki-toc-span');
      for (var n = head; n && n !== content; n = n.parentElement) {
        for (var p = n.previousElementSibling; p; p = p.previousElementSibling) p.classList.add('wiki-toc-span');
      }
    }
    var y = head ? topOf(head) + head.offsetHeight + 8
                 : (items[0] ? topOf(items[0].el) - 64 : 0);
    rail.style.marginTop = Math.max(0, y - topOf(frame)) + 'px';
  }

  function build() {
    var list = collect();
    var nextSig = window.location.hash + '|' + list.map(function(x) { return (x.sub ? '-' : '') + x.label; }).join('|');
    var same = nextSig === sig && list.every(function(x, i) { return items[i] && items[i].el === x.el; });
    if (same) { layout(); return; }
    var samePage = nextSig === sig;
    sig = nextSig; items = list;
    if (!samePage) { current = -1; pinned = null; opened = {}; longEnough = false; closePop(); rail.scrollTop = 0; }
    else if (current >= items.length) current = -1;
    layout();
    if (items.length > 1) { render(); spy(); }
    else { rail.innerHTML = ''; pop.innerHTML = ''; }
  }

  function openPop() {
    pop.classList.add('is-open');
    fab.setAttribute('aria-expanded', 'true');
    var a = pop.querySelector('.is-current');
    if (a) pop.scrollTop = Math.max(0, a.offsetTop - pop.clientHeight / 2);
  }
  function closePop() {
    pop.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
  }

  function go(i) {
    pinned = i;
    current = i; opened = {};
    mark();
    var behavior = calm() ? 'auto' : 'smooth';
    if (i < 0) window.scrollTo({ top: 0, behavior: behavior });
    else {
      var target = (items[i].el.classList.contains('nx-sec-h') && items[i].el.closest('.nx-sec')) || items[i].el;
      target.scrollIntoView({ behavior: behavior, block: 'start' });
      flash(items[i].el);
    }
  }

  // Near the end of a page a section can't reach the top, so light it up too.
  function flash(el) {
    content.querySelectorAll('.wiki-toc-flash').forEach(function(n) { n.classList.remove('wiki-toc-flash'); });
    clearTimeout(flashTimer);
    void el.offsetWidth;
    el.classList.add('wiki-toc-flash');
    flashTimer = setTimeout(function() { el.classList.remove('wiki-toc-flash'); }, 1600);
  }

  document.addEventListener('click', function(e) {
    var t = e.target;
    if (t.closest('#wiki-toc-btn')) {
      if (pop.classList.contains('is-open')) closePop(); else openPop();
      return;
    }
    var box = t.closest('#wiki-toc, #wiki-toc-pop');
    if (!box) { closePop(); return; }
    var link = t.closest('.wiki-toc-link');
    if (link) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      closePop();
      go(+link.getAttribute('data-i'));
      return;
    }
    var chev = t.closest('.wiki-toc-chev');
    if (chev) {
      opened[+chev.getAttribute('data-chev')] = chev.getAttribute('aria-expanded') !== 'true';
      mark();
      return;
    }
    var toggle = t.closest('[data-toc]');
    if (toggle) {
      setHidden(toggle.getAttribute('data-toc') === 'hide');
      closePop();
      layout();
      spy();
    }
  });
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closePop(); });

  // Your own scrolling takes the highlight back from a clicked entry.
  function unpin(e) {
    if (e.target && e.target.closest && e.target.closest('#wiki-toc, #wiki-toc-pop')) return;
    pinned = null;
  }
  ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function(type) {
    window.addEventListener(type, unpin, { passive: true });
  });

  var queued = false;
  window.addEventListener('scroll', function() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function() { queued = false; spy(); });
  }, { passive: true });
  window.addEventListener('resize', function() { closePop(); build(); spy(); });
  // Pictures and fonts change the page's height after it is drawn.
  if ('ResizeObserver' in window) {
    var sizing = null;
    new ResizeObserver(function() {
      clearTimeout(sizing);
      sizing = setTimeout(build, 80);
    }).observe(content);
  }

  // Pages are drawn and redrawn by several renderers (route changes, the live
  // data refresh, calendar tabs), so follow the content itself.
  var timer = null;
  new MutationObserver(function() {
    clearTimeout(timer);
    timer = setTimeout(build, 60);
  }).observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
  build();
})();
