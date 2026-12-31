/* Transitions for DM Tools (DM ask 2026-12-30: smooth, organic, nothing
   abrupt; phones first, then desktop too). Wraps the existing open, close and
   switch functions, so their logic stays where it is. Only transform and
   opacity move (CLAUDE.md "Animation standard"); neighbours are glided by
   motion.js. When the device asks for less motion, things only fade.
   The tools sheet only exists on phones. */
(function() {
  var EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';   // quick start, long soft settle
  var IN = 420, OUT = 300;
  var phone = window.matchMedia('(max-width: 600px)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var LEAVE = 'cubic-bezier(0.4, 0, 1, 1)';
  function on() { return !!Element.prototype.animate; }
  function still(frames) {
    if (!calm.matches) return frames;
    return frames.map(function(k) {
      var o = { opacity: 'opacity' in k ? k.opacity : 1 };
      if ('offset' in k) o.offset = k.offset;
      return o;
    });
  }

  function run(el, frames, ms, done, ease) {
    if (el._motion) el._motion.cancel();
    var a = el._motion = el.animate(still(frames), { duration: ms, easing: ease || EASE, fill: 'both' });
    a.onfinish = function() { if (done) done(); a.cancel(); if (el._motion === a) el._motion = null; };
    return a;
  }
  // The layout changes once; only the content moves.
  var AWAY = { opacity: 0, transform: 'translateY(-8px)' }, HERE = { opacity: 1, transform: 'none' };
  function expand(el, done) {
    if (!on()) return done && done();
    run(el, [AWAY, HERE], IN, done);
  }
  function collapse(el, done) {
    if (!on()) return done && done();
    run(el, [HERE, AWAY], OUT, done, LEAVE);
  }
  function rise(el, ms, from) {
    if (on()) run(el, [{ opacity: 0, transform: from || 'translateY(10px)' }, HERE], ms || IN);
  }
  // New content in the same box fades in.
  function swap(el, change) {
    if (!el || !on()) return change();
    if (el._motion) el._motion.cancel();
    var out = change();
    run(el, [{ opacity: 0.35 }, { opacity: 1 }], IN);
    return out;
  }

  function wrap(name, make) {
    var real = window[name];
    if (typeof real === 'function') window[name] = make(real);
  }

  // Scenes panel: slides in from the right and back out, over a fading backdrop.
  wrap('sccFgOpenBoard', function(real) {
    return function() {
      var had = document.getElementById('scc-fg-board');
      real.apply(this, arguments);
      var board = document.getElementById('scc-fg-board');
      if (had || !board || !on()) return;
      run(board, [{ opacity: 0 }, { opacity: 1 }], OUT);
      run(board.querySelector('.scc-fg-board-panel'), [{ transform: 'translateX(100%)' }, { transform: 'none' }], IN);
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
      run(board.querySelector('.scc-fg-board-panel'), [{ transform: 'none' }, { transform: 'translateX(100%)' }], OUT);
      run(board, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], OUT, function() { board.remove(); });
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
      // CSS turns the arrow from the banner's aria-expanded.
      var mark = function(i, isOpen) {
        var btn = tiles[i] && tiles[i].querySelector('.scc-fg-board-go[aria-expanded]');
        if (btn) btn.setAttribute('aria-expanded', isOpen);
      };
      // A scene's list sits right under its own tile.
      var old = board.querySelector('.scc-fg-board-inside:not([data-closing])');
      if (old) {
        old.dataset.closing = '1';
        mark(was, false);
        // A list above the tapped banner goes at once, so the banner stays under the finger.
        if (opening && tiles[n] && (old.compareDocumentPosition(tiles[n]) & 4)) {
          var top = tiles[n].getBoundingClientRect().top;
          old.remove();
          scroller.scrollTop += tiles[n].getBoundingClientRect().top - top;
          at = scroller.scrollTop;
        } else collapse(old, function() { old.remove(); });
      }
      if (opening) {
        var fresh = next.querySelector('.scc-fg-board-inside');
        if (!fresh) return;
        tiles[n].after(fresh);
        mark(n, true);
        scroller.scrollTop = at;
        expand(fresh);
        Array.prototype.forEach.call(fresh.children, function(chip, i) {
          chip.animate(still([AWAY, HERE]),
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
      var args = arguments, self = this;
      var body = function() { return Array.prototype.filter.call(box.children, function(c) { return c !== head && !c.contains(head); }); };
      // A second tap while the content is leaving keeps the box open.
      if (box._leaving) {
        box._leaving.forEach(function(a) { a.onfinish = null; a.cancel(); });
        box._leaving = null;
        return;
      }
      if (!box.classList.contains('scc-fg-box--open')) {
        real.apply(self, args);
        body().forEach(function(c) { expand(c); });
        return;
      }
      var parts = body();
      if (!parts.length) return real.apply(self, args);
      box._leaving = parts.map(function(c) { return c.animate(still([HERE, AWAY]), { duration: OUT, easing: LEAVE, fill: 'forwards' }); });
      box._leaving[0].onfinish = function() {
        var was = box._leaving;
        box._leaving = null;
        real.apply(self, args);
        was.forEach(function(a) { a.cancel(); });
      };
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
