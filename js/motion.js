/* Motion on every interaction (DM rule 2026-12-30: subtle, organic, smooth, with
   velocity). Loaded by every page, so new screens get it without extra code:
   - anything tappable dips when pressed and springs back;
   - anything a tap opens or adds springs into place;
   - whatever that pushes or pulls glides to its new spot;
   - a popup that closes drifts away.
   It only uses translate, scale and opacity, so it never fights an element's own
   transform, and it leaves alone anything already animating (dm-motion.js).
   When the device asks for less motion, things only fade. */
(function() {
  if (window.anvMotion || !Element.prototype.animate) return;
  window.anvMotion = true;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAP = 'button, a[href], summary, label, select, [onclick], [role="button"], [role="tab"], [data-act], input[type="checkbox"], input[type="radio"]';
  // A quick start with a tiny overshoot; older browsers get a long soft settle.
  var SPRING = 'linear(0, 0.19 7%, 0.53 16%, 0.82 27%, 0.97 37%, 1.02 47%, 1.012 60%, 1)';
  var SOFT = 'cubic-bezier(0.32, 0.72, 0, 1)';
  var EXIT = 'cubic-bezier(0.4, 0, 1, 1)';
  try { document.createElement('i').animate([], { easing: SPRING }); } catch (e) { SPRING = SOFT; }

  function anim(el, frames, ms, ease, extra) {
    if (calm.matches) {
      frames = frames.map(function(k) { return { opacity: 'opacity' in k ? k.opacity : 1 }; });
      if (frames.every(function(k) { return k.opacity === 1; })) frames[0].opacity = 0;
      ms = Math.min(ms, 250);
      ease = SOFT;
    }
    var o = { duration: ms, easing: ease || SPRING };
    for (var k in extra) o[k] = extra[k];
    var a = el.animate(frames, o);
    a.id = 'anv';
    return a;
  }
  function busy(el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      if (n.getAnimations && n.getAnimations().some(function(a) { return a.playState === 'running' && a.id !== 'anv-press' && !(a.effect && a.effect.getTiming().iterations === Infinity); })) return true;
    }
    return false;
  }
  function shown(el) { return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function onScreen(r) { return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }

  // ---- press ----
  var held = null;
  function release() {
    if (!held) return;
    var h = held; held = null;
    h.a.cancel();
    anim(h.el, [{ scale: h.to }, { scale: '1' }], 380).id = 'anv-press';
  }
  document.addEventListener('pointerdown', function(e) {
    if (calm.matches || e.button > 0 || !e.target.closest) return;   // press is all movement
    var el = e.target.closest(TAP);
    if (!el || el.disabled) return;
    var w = el.getBoundingClientRect().width;
    // Wide rows dip less than small buttons, so the movement looks the same size.
    var to = String(Math.max(0.94, Math.min(0.99, 1 - 6 / Math.max(w, 1))));
    release();
    held = { el: el, to: to, a: anim(el, [{ scale: '1' }, { scale: to }], 110, 'ease-out', { fill: 'forwards' }) };
    held.a.id = 'anv-press';
  }, true);
  ['pointerup', 'pointercancel', 'dragstart'].forEach(function(n) { addEventListener(n, release, true); });
  addEventListener('scroll', release, true);

  // ---- open, close, move ----
  var watch = null;   // what the page looked like just before the tap

  // Everything not on show, so whatever the tap reveals can be told apart,
  // however it was hidden.
  function hiddenNow() {
    var out = [];
    (function walk(node) {
      for (var c = node.firstElementChild; c; c = c.nextElementSibling) {
        if (/^(SCRIPT|STYLE|TEMPLATE|LINK|svg|SELECT)$/.test(c.tagName)) continue;
        if (!c.getClientRects().length) {
          if (getComputedStyle(c).display === 'contents') walk(c); else out.push(c);
        } else if (getComputedStyle(c).visibility === 'hidden') out.push(c);
        else walk(c);
      }
    })(document.body);
    return out;
  }
  // The blocks that can be pushed around by a change at the tapped spot.
  function neighbours(target) {
    var out = [];
    // A screen that moves its own things every frame opts out with data-anv-still.
    if (target.closest && target.closest('[data-anv-still]')) return out;
    for (var n = target; n && n !== document.body && out.length < 60; n = n.parentElement) {
      for (var s = n.nextElementSibling, i = 0; s && i < 12; s = s.nextElementSibling, i++) {
        var r = s.getBoundingClientRect();
        if (r.top > innerHeight) break;
        if (onScreen(r) && getComputedStyle(s).position !== 'fixed') out.push({ el: s, parent: s.parentElement, x: r.left - s.parentElement.getBoundingClientRect().left, y: r.top - s.parentElement.getBoundingClientRect().top });
      }
    }
    return out;
  }
  // Popups and floating menus, which can be given an exit after they are gone.
  function floating() {
    var out = [];
    var all = document.querySelectorAll('body > *, [class*="modal"], [class*="overlay"], [class*="popup"], [class*="pop"], [class*="sheet"], [class*="menu"], [class*="drop"], [role="dialog"]');
    for (var i = 0; i < all.length && out.length < 8; i++) {
      var el = all[i], s = getComputedStyle(el);
      if ((s.position !== 'fixed' && s.position !== 'absolute') || !shown(el)) continue;
      var r = el.getBoundingClientRect();
      if (!onScreen(r) || r.width < 60 || r.height < 40 || el.getElementsByTagName('*').length > 600) continue;
      out.push({ el: el, rect: r, z: s.zIndex, display: s.display });
    }
    return out;
  }
  function ghost(f) {
    var g = f.el.cloneNode(true);
    g.removeAttribute('id');
    g.querySelectorAll('[id], iframe, video, audio, script').forEach(function(x) { if (x.id) x.removeAttribute('id'); else x.remove(); });
    g.setAttribute('aria-hidden', 'true');
    g.style.cssText += ';position:fixed;margin:0;display:' + (f.display || 'block') + ';visibility:visible;pointer-events:none;transform:none;left:' + f.rect.left + 'px;top:' + f.rect.top + 'px;width:' + f.rect.width + 'px;height:' + f.rect.height + 'px;right:auto;bottom:auto;z-index:' + (f.z === 'auto' ? 1000 : f.z);
    document.body.appendChild(g);
    var done = function() { g.remove(); };
    anim(g, [{ opacity: 1, translate: '0 0', scale: '1' }, { opacity: 0, translate: '0 10px', scale: '0.98' }], 220, EXIT, { fill: 'forwards' }).onfinish = done;
    setTimeout(done, 600);
  }

  function arrive(el) {
    if (!el.isConnected || busy(el) || !shown(el)) return false;
    var r = el.getBoundingClientRect();
    if (!onScreen(r)) return false;
    var s = getComputedStyle(el);
    if (s.display === 'inline' || s.display === 'contents') anim(el, [{ opacity: 0 }, { opacity: 1 }], 260, SOFT);
    else if (s.position === 'fixed' && r.width >= innerWidth - 2 && r.height >= innerHeight * 0.8) {
      // A full-screen layer fades; its panel is what moves.
      anim(el, [{ opacity: 0 }, { opacity: 1 }], 260, SOFT);
      if (el.firstElementChild) anim(el.firstElementChild, [{ translate: '0 18px', scale: '0.97' }, { translate: '0 0', scale: '1' }], 440);
    } else {
      var small = r.height < 60;
      anim(el, [{ opacity: 0, translate: '0 ' + (small ? -5 : -10) + 'px', scale: small ? '0.97' : '0.99' }, { opacity: 1, translate: '0 0', scale: '1' }], 420);
    }
    return true;
  }

  // The page is already moving its own layout (dm-motion.js, a CSS height
  // transition). Gliding the neighbours too would replay the move as a jump.
  function pageMoving() {
    return !!document.getAnimations && document.getAnimations().some(function(a) {
      if (/^anv/.test(a.id) || !a.effect || !a.effect.getKeyframes) return false;
      return a.effect.getKeyframes().some(function(k) { return 'height' in k || 'maxHeight' in k || 'gridTemplateRows' in k; });
    });
  }
  function settle() {
    var w = watch;
    if (!w) return;
    if (w.near.length && pageMoving()) w.near = [];
    var fresh = [];
    w.hidden = w.hidden.filter(function(el) {
      if (!el.isConnected || !el.getClientRects().length) return true;
      fresh.push(el);
      return false;
    });
    var added = w.added.splice(0), all = w.all.splice(0);
    added.forEach(function(el) { fresh.push(el); });
    var taken = 0;
    for (var i = 0; i < fresh.length && taken < 14; i++) {
      var el = fresh[i];
      if (w.done.has(el) || !el.isConnected) continue;
      // Redrawn with the same words is not news.
      if (added.indexOf(el) > -1 && w.gone.has(el.tagName + el.textContent) && el.textContent.trim()) continue;
      if (fresh.some(function(o) { return o !== el && o.contains(el); })) continue;
      w.done.add(el);
      if (arrive(el)) taken++;
    }
    w.near.forEach(function(n) {
      var el = n.el;
      if (w.done.has(el) || !el.isConnected || el.parentElement !== n.parent || !shown(el)) return;
      var r = el.getBoundingClientRect(), p = n.parent.getBoundingClientRect();
      var dx = n.x - (r.left - p.left), dy = n.y - (r.top - p.top);
      if (Math.abs(dy) < 3 && Math.abs(dx) < 3) return;
      n.x -= dx; n.y -= dy;
      if (Math.abs(dy) > innerHeight || Math.abs(dx) > innerWidth || busy(el)) return;
      w.done.add(el);
      anim(el, [{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], 420);
    });
    w.floats = w.floats.filter(function(f) {
      if (f.el.isConnected && shown(f.el)) {
        // The page is animating it out itself: leave the exit to the page.
        if (f.el.getAnimations().some(function(a) { return a.id !== 'anv' && a.id !== 'anv-press'; })) f.own = true;
        return true;
      }
      // A redraw that put the same popup back is not a close.
      if (!f.own && !all.some(function(a) { return a.className === f.el.className || f.el.classList.length && a.getElementsByClassName(f.el.classList[0]).length; })) ghost(f);
      return false;
    });
  }

  // A redraw throws a block away and builds it again. Only the parts that were
  // not there before are new; fading the whole block in again reads as a blink.
  function kind(n) { return n.tagName + '#' + n.id + '.' + ((n.getAttribute('class') || '').trim().split(/\s+/)[0]); }
  function unmatched(olds, news, out) {
    var pool = {};
    Array.prototype.forEach.call(olds, function(o) { var k = kind(o); (pool[k] || (pool[k] = [])).push(o); });
    Array.prototype.forEach.call(news, function(n) {
      var k = kind(n), o = pool[k] && pool[k].shift();
      if (o) unmatched(o.children, n.children, out);
      else out.push(n);
    });
    return out;
  }
  var seen = new MutationObserver(function(list) {
    if (!watch) return;
    var swaps = new Map();
    function element(n) { return n.nodeType === 1 && !n.hasAttribute('aria-hidden'); }
    list.forEach(function(m) {
      if (m.type !== 'childList') return;
      var s = swaps.get(m.target) || { out: [], in: [] };
      swaps.set(m.target, s);
      Array.prototype.forEach.call(m.removedNodes, function(n) { if (n.nodeType === 1) { s.out.push(n); watch.gone.add(n.tagName + n.textContent); } });
      Array.prototype.forEach.call(m.addedNodes, function(n) { if (element(n)) { s.in.push(n); watch.all.push(n); } });
    });
    // A new address means a new page, which arrives whole even if it is built alike.
    var samePage = location.href === watch.href;
    swaps.forEach(function(s) {
      (samePage ? unmatched(s.out, s.in, []) : s.in).forEach(function(n) { watch.added.push(n); });
    });
    queue();
  });
  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function() { queued = false; settle(); });
  }
  var stop = null;
  function begin(e) {
    if (!document.body) return;
    var target = e && e.target && e.target.nodeType === 1 ? e.target : document.body;
    watch = { hidden: hiddenNow(), near: calm.matches ? [] : neighbours(target), floats: floating(), href: location.href, added: [], all: [], gone: new Set(), done: new WeakSet() };
    seen.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    clearTimeout(stop);
    // Long enough for a screen that loads its data first.
    stop = setTimeout(function() { seen.disconnect(); watch = null; }, 1500);
    queue();
  }
  // Capture phase: runs before the page's own handler changes anything.
  document.addEventListener('click', begin, true);
  document.addEventListener('change', begin, true);
  document.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ' && !/INPUT|TEXTAREA/.test(e.target.tagName)) begin(e); }, true);
  // A link's page change follows its click: keep what that click is watching.
  function route(e) { if (!watch) begin(e); else queue(); }
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
})();
