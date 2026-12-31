/* Transitions for DM Tools (DM ask 2026-12-30: smooth, organic, nothing
   abrupt; phones first, then desktop too). Wraps the existing open, close and
   switch functions, so their logic stays where it is. Off when the device asks
   for less motion. The tools sheet only exists on phones. */
(function() {
  var EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';   // quick start, long soft settle
  var IN = 420, OUT = 300;
  var phone = window.matchMedia('(max-width: 600px)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function on() { return !calm.matches && !!Element.prototype.animate; }

  function run(el, frames, ms, done) {
    if (el._motion) el._motion.cancel();
    var a = el._motion = el.animate(frames, { duration: ms, easing: EASE, fill: 'both' });
    a.onfinish = function() { if (done) done(); a.cancel(); if (el._motion === a) el._motion = null; };
    return a;
  }
  // Everything that takes up height, so a closing element leaves no jump behind.
  function shut(el) {
    var gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
    return { height: '0px', minHeight: '0px', marginTop: '0px', marginBottom: -gap + 'px',
      paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px', opacity: 0 };
  }
  function full(el) {
    var s = getComputedStyle(el);
    return { height: el.getBoundingClientRect().height + 'px', minHeight: '0px', marginTop: s.marginTop, marginBottom: s.marginBottom,
      paddingTop: s.paddingTop, paddingBottom: s.paddingBottom, borderTopWidth: s.borderTopWidth, borderBottomWidth: s.borderBottomWidth, opacity: 1 };
  }
  function expand(el, done) {
    if (!on()) return done && done();
    var to = full(el), was = el.style.overflow;
    el.style.overflow = 'hidden';
    run(el, [shut(el), to], IN, function() { el.style.overflow = was; if (done) done(); });
  }
  function collapse(el, done) {
    if (!on()) return done && done();
    var from = full(el);
    el.style.overflow = 'hidden';
    run(el, [from, shut(el)], OUT, done);
  }
  function rise(el, ms, from) {
    if (on()) run(el, [{ opacity: 0, transform: from || 'translateY(10px)' }, { opacity: 1, transform: 'none' }], ms || IN);
  }
  // New content in the same box: the height glides and the content fades in.
  function swap(el, change) {
    if (!el || !on()) return change();
    var before = el.getBoundingClientRect().height;
    if (el._motion) el._motion.cancel();
    var out = change();
    var after = el.getBoundingClientRect().height;
    var was = el.style.overflow;
    el.style.overflow = 'hidden';
    run(el, [{ height: before + 'px', opacity: 0.35 }, { height: after + 'px', opacity: 1 }], IN, function() { el.style.overflow = was; });
    return out;
  }

  // The card tab row opening into a list and closing again.
  window.sccMotionRow = function(row, open) {
    var rest = function() { return Array.prototype.filter.call(row.querySelectorAll('.scc-fg-sc-tile'), function(t) { return !t.classList.contains('scc-fg-sc-tile--active'); }); };
    if (open) { row.classList.add('scc-fg-row--open'); rest().forEach(function(t) { expand(t); }); return; }
    var tiles = rest();
    if (!on() || !tiles.length) return row.classList.remove('scc-fg-row--open');
    row.classList.add('scc-fg-row--closing');
    var left = tiles.length;
    tiles.forEach(function(t) {
      collapse(t, function() { if (!--left) row.classList.remove('scc-fg-row--open', 'scc-fg-row--closing'); });
    });
  };

  function wrap(name, make) {
    var real = window[name];
    if (typeof real === 'function') window[name] = make(real);
  }

  // Scenes screen: on desktop the side panel slides in and out from the left;
  // full screen it fades and lifts in, and drifts away on close.
  wrap('sccFgOpenBoard', function(real) {
    return function() {
      var had = document.getElementById('scc-fg-board');
      real.apply(this, arguments);
      var board = document.getElementById('scc-fg-board');
      if (had || !board || !on()) return;
      run(board, [{ opacity: 0 }, { opacity: 1 }], OUT);
      if (sccFgBoardSide()) return run(board.querySelector('.scc-fg-board-panel'), [{ transform: 'translateX(-100%)' }, { transform: 'none' }], IN);
      rise(board.querySelector('.scc-fg-board-body'), IN, 'translateY(28px)');
    };
  });
  wrap('sccFgCloseBoard', function(real) {
    return function() {
      var board = document.getElementById('scc-fg-board');
      if (!board || !on()) return real.apply(this, arguments);
      // Give up the ids at once so the page behaves as closed while it fades.
      board.removeAttribute('id');
      board.querySelectorAll('[id]').forEach(function(x) { x.removeAttribute('id'); });
      document.body.classList.remove('scc-fg-board-open');
      board.style.pointerEvents = 'none';
      var gone = function() { board.remove(); };
      if (sccFgBoardSide()) {
        run(board.querySelector('.scc-fg-board-panel'), [{ transform: 'none' }, { transform: 'translateX(-100%)' }], OUT);
        run(board, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], OUT, gone);
      } else run(board, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px)' }], OUT, gone);
    };
  });
  // Sub scenes: opened and closed in place, without redrawing the list.
  wrap('sccFgBoardToggle', function(real) {
    return function(n) {
      var board = document.getElementById('scc-fg-board');
      if (!board || !on()) return real.apply(this, arguments);
      var tiles = board.querySelectorAll('.scc-fg-board-tile');
      var scroller = board.querySelector('.scc-fg-board-body'), at = scroller.scrollTop;
      var was = SCC_FG_BOARD.open, opening = was !== n;
      SCC_FG_BOARD.open = opening ? n : -1;
      // The finished list is built off screen and only the changed part copied in.
      var next = document.createElement('div');
      next.innerHTML = sccFgBoardTilesHtml();
      var mark = function(i, isOpen) {
        var btn = tiles[i] && tiles[i].querySelector('.scc-fg-board-more, .scc-fg-board-acc');
        if (!btn) return;
        btn.setAttribute('aria-expanded', isOpen);
        // The side panel's accordion header shows its arrow with CSS.
        if (btn.classList.contains('scc-fg-board-acc')) return;
        btn.innerHTML = SCC_FG_BOARD.scenes[i].subs.length + (isOpen ? ' &#9652;' : ' &#9662;');
      };
      // Stacked tiles keep the list under its tile; a tile grid puts it under the group.
      var old = board.querySelector('.scc-fg-board-inside:not([data-closing])');
      if (old) {
        old.dataset.closing = '1';
        mark(was, false);
        collapse(old, function() { old.remove(); });
      }
      if (opening) {
        var fresh = next.querySelector('.scc-fg-board-inside');
        if (!fresh) return;
        if (sccFgBoardStacked()) tiles[n].after(fresh); else tiles[n].closest('.scc-fg-board-group').appendChild(fresh);
        mark(n, true);
        scroller.scrollTop = at;
        expand(fresh);
        Array.prototype.forEach.call(fresh.children, function(chip, i) {
          chip.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }],
            { duration: IN, delay: Math.min(i, 6) * 30, easing: EASE, fill: 'backwards' });
        });
      }
    };
  });
  // Picking a card or a question.
  wrap('sccFgSwitchScenarioCard', function(real) {
    return function(domId) {
      var args = arguments, self = this;
      return swap(document.getElementById(domId + '-body'), function() { return real.apply(self, args); });
    };
  });
  wrap('sccFgSwitchQuestionPanelQuestion', function(real) {
    return function(domId) {
      var args = arguments, self = this;
      return swap(document.getElementById(domId + '-right'), function() { return real.apply(self, args); });
    };
  });
  wrap('sccFgQpPickTab', function(real) {
    return function(domId) {
      var out = real.apply(this, arguments);
      var left = document.getElementById(domId + '-left');
      if (left) rise(left);
      return out;
    };
  });
  // Boxes that open on tap.
  wrap('sccFgToggleBoxCollapse', function(real) {
    return function(head) {
      var box = head.closest('.scc-fg-box--collapsible');
      if (!box || !on()) return real.apply(this, arguments);
      if (box._motion) box._motion.cancel();
      var before = box.getBoundingClientRect().height;
      var closing = box.classList.contains('scc-fg-box--open');
      real.apply(this, arguments);
      var after = box.getBoundingClientRect().height;
      var was = box.style.overflow;
      box.style.overflow = 'hidden';
      // While shutting, keep the content drawn so it slides away instead of vanishing.
      if (closing) box.classList.add('scc-fg-box--open');
      run(box, [{ height: before + 'px' }, { height: after + 'px' }], closing ? OUT : IN, function() {
        box.style.overflow = was;
        if (closing) box.classList.remove('scc-fg-box--open');
      });
    };
  });
  // Tools sheet: slides up from the bar and back down.
  wrap('sccLiveToggleMobileTools', function(real) {
    var shutting = null;
    return function(force) {
      var panel = document.getElementById('scc-panel-live');
      var sheet = panel && panel.querySelector('.scc-live-sidebar');
      if (!sheet || !phone.matches || !on()) return real.apply(this, arguments);
      var isOpen = panel.classList.contains('scc-live-tools-open') && !shutting;
      var want = force === undefined ? !isOpen : !!force;
      if (shutting) { shutting.onfinish = null; shutting.cancel(); shutting = null; sheet._motion = null; }
      var down = { transform: 'translateY(100%)', opacity: 0 }, up = { transform: 'none', opacity: 1 };
      if (want) {
        var was = panel.classList.contains('scc-live-tools-open');
        real.call(this, true);
        if (!was || !isOpen) run(sheet, [down, up], IN);
      } else if (isOpen) {
        shutting = run(sheet, [up, down], OUT, function() { shutting = null; real(false); });
      } else {
        real.call(this, false);
      }
    };
  });
})();
