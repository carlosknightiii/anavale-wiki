// ══ DM TOOLS CALENDAR — js/dm-calendar.js ═══════════════════════════════
// ANV-43, DM Tools (dm.html) only. Three pieces, all backed by the single
// campaign_clock row (id=1, `minutes` since Janufrost 1, 312 AA 00:00,
// `region` = region id used for temperatures):
//   1. DmClock      the pinned time-of-day bar at the top of the Field Guide
//   2. scenario cards  optional card.duration_minutes (+ duration_label):
//                   "Advance the clock N min" -> Undo time; on decision
//                   cards this also logs the decision, once
//   3. calendar panel  the Calendar entry in the Field Guide quick-actions
//                   drawer (sidebar rail), reading world_concepts
//                   'anavale-calendar'
// Depends on dm.html globals: sccFetch, sccPatch, showDMToast,
// SCC_VIEWING_HISTORY, SCC_FG_DOC_CACHE, sccFgActiveSessionNum,
// sccFgFindScenarioCardsBlockByDomId, sccFgSwitchScenarioCard,
// sccFgRedrawScenarioCardsBlock. Nothing here moves the clock except an
// explicit control press (slider release, Add, or Advance on a card).
(function(root) {
  'use strict';
  var Cal = root.AnavaleCal;
  var esc = Cal.esc;
  var DEFAULT_MINUTES = 189 * 1440 + 11 * 60; // Frogday, Julisun 9, 11:00 AM
  var CLOCK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>';
  var CHECK_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>';

  function locked() { return typeof root.SCC_VIEWING_HISTORY !== 'undefined' && !!root.SCC_VIEWING_HISTORY; }
  function toast(msg, kind) { if (typeof root.showDMToast === 'function') root.showDMToast(msg, kind || 'error'); }

  // ═══ 1. Clock + time bar ═══════════════════════════════════════════
  var S = { minutes: null, region: 'caparia', row: null, loading: null, subs: [], chain: Promise.resolve(), dragMin: null };
  var Clock = {};
  root.DmClock = Clock;

  Clock.minutes = function() { return S.minutes == null ? DEFAULT_MINUTES : S.minutes; };
  Clock.region = function() { return S.region || 'caparia'; };
  Clock.loaded = function() { return S.minutes != null; };
  // The whole campaign_clock row (also carries party_location_*, read by
  // js/dm-party-location.js). null until Clock.ensure() has loaded it.
  Clock.row = function() { return S.row; };
  Clock.subscribe = function(fn) { S.subs.push(fn); };
  function notify() { S.subs.forEach(function(fn) { try { fn(); } catch (e) {} }); }

  // Reads campaign_clock and the calendar concept once; safe to call often.
  Clock.ensure = function() {
    if (S.loading) return S.loading;
    S.loading = Promise.all([
      root.sccFetch('campaign_clock', '&id=eq.1'),
      Cal.loadConcept(root.sccFetch)
    ]).then(function(res) {
      var row = Array.isArray(res[0]) && res[0][0];
      if (row && typeof row.minutes === 'number') {
        S.row = row;
        S.minutes = row.minutes;
        if (row.region) S.region = row.region;
      } else {
        throw new Error('no campaign_clock row');
      }
      updateBar(); notify();
    }).catch(function() {
      S.loading = null;
      setStatus('Could not read the clock', true);
    });
    return S.loading;
  };

  // Every write goes through one promise chain so two quick changes can
  // never land out of order (see CLAUDE.md on the relationship-badge race).
  Clock.set = function(mins) {
    mins = Math.max(0, Math.round(mins));
    S.minutes = mins;
    updateBar(); notify();
    S.chain = S.chain.then(function() {
      return root.sccPatch('campaign_clock', '?id=eq.1', { minutes: mins, updated_at: new Date().toISOString() });
    }).then(function(r) {
      if (!r.ok) { setStatus('Could not save the time', true); toast('Could not save the time'); } else setStatus('', false);
    }).catch(function() { setStatus('Could not save the time', true); toast('Could not save the time'); });
    return S.chain;
  };

  // Party location (js/dm-party-location.js): one write for where the party
  // is, plus the region the temperatures follow. Same promise chain as the
  // time so the two can never land out of order.
  Clock.setPartyLocation = function(collection, id, region) {
    var body = { party_location_collection: collection, party_location_id: id, party_location_set_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    if (region && Cal.regions && Cal.regions[region]) { body.region = region; S.region = region; }
    S.row = S.row || {};
    for (var k in body) S.row[k] = body[k];
    updateBar(); notify();
    S.chain = S.chain.then(function() {
      return root.sccPatch('campaign_clock', '?id=eq.1', body);
    }).then(function(r) {
      if (!r.ok) toast('Could not save where the party is');
      return r;
    }).catch(function() { toast('Could not save where the party is'); });
    return S.chain;
  };

  var barEls = null;
  function setStatus(msg, isErr) {
    if (!barEls) return;
    barEls.status.textContent = msg;
    barEls.status.classList.toggle('tb-status--err', !!isErr);
  }

  // One tick + label per hour (Figma 166:2438). Placed at h/24 so each
  // tick lines up with the marker, which sits at minOfDay/1440. Labels on
  // the light daytime stretch of the gradient (6 AM to 8 PM) are dark.
  function hourTicksHtml() {
    var out = '';
    for (var h = 0; h < 24; h++) {
      var lbl = h === 0 ? '12 AM' : h === 12 ? '12 PM' : String(h % 12);
      out += '<div class="tb-hour' + (h >= 6 && h <= 20 ? ' tb-hour--day' : '') + '" style="left:' + (h / 24 * 100) + '%">'
        + '<span class="tb-hour-tick"></span><span class="tb-hour-label">' + lbl + '</span></div>';
    }
    return out;
  }

  function buildBar() {
    var host = document.getElementById('scc-time-bar');
    if (!host || host.getAttribute('data-built')) return;
    host.setAttribute('data-built', '1');
    host.innerHTML =
      '<div id="pl-host"></div>'
      + '<div class="tb-bar tb-bar--night" id="tb-bar"><div class="tb-track">'
      + '<div class="tb-line"></div>' + hourTicksHtml()
      + '<div class="tb-icon" id="tb-icon"><span class="tb-icon-inner" id="tb-icon-inner"></span></div>'
      + '<input type="range" class="tb-slider" id="tb-slider" min="0" max="1430" step="10" value="0" aria-label="Time of day, drag to change">'
      + '</div></div>'
      + '<div class="tb-info"><div class="tb-info-left"><span class="tb-period" id="tb-period"></span><span class="tb-clock" id="tb-clock"></span><span id="tb-date"></span><span class="tb-temp" id="tb-temp"></span><span class="tb-status" id="tb-status" role="status"></span></div>'
      + '<button type="button" class="tb-more" aria-expanded="false">+ Time</button>'
      + '<div class="tb-add sct-box" data-sct-mode="bar"><div class="sct-title">Time passes</div>'
      + fieldsHtml(60)
      + '<div class="sct-when-block" data-sct-minutes="60"></div>'
      + '<div class="sct-row"><button type="button" class="sct-btn sct-btn--gold" id="tb-add-btn"></button></div></div></div>';
    barEls = {
      host: host, bar: host.querySelector('#tb-bar'), icon: host.querySelector('#tb-icon'), inner: host.querySelector('#tb-icon-inner'),
      slider: host.querySelector('#tb-slider'), period: host.querySelector('#tb-period'), clock: host.querySelector('#tb-clock'),
      date: host.querySelector('#tb-date'), temp: host.querySelector('#tb-temp'), status: host.querySelector('#tb-status'),
      add: host.querySelector('.tb-add'), btn: host.querySelector('#tb-add-btn')
    };
    var preview = function() { paintControl(barEls.add); };
    barEls.add.addEventListener('input', preview);
    // Dragging previews live; releasing writes (same day, 10-minute steps).
    barEls.slider.addEventListener('input', function() {
      var p = Cal.parts(Clock.minutes());
      S.dragMin = p.day * 1440 + Number(barEls.slider.value);
      barEls.icon.classList.add('tb-dragging');
      paint(S.dragMin);
    });
    barEls.slider.addEventListener('change', function() {
      var p = Cal.parts(Clock.minutes());
      var next = p.day * 1440 + Number(barEls.slider.value);
      S.dragMin = null;
      barEls.icon.classList.remove('tb-dragging');
      if (locked()) { paint(Clock.minutes()); return; }
      Clock.set(next);
    });
    barEls.btn.addEventListener('click', function() {
      if (locked()) { toast('This session is locked for audit, the clock can’t change here'); return; }
      Clock.set(Clock.minutes() + fieldsMinutes(barEls.add));
      setAdding(false);
    });
    // "+ Time" opens the time control under the bar.
    var more = host.querySelector('.tb-more');
    var setAdding = function(on) {
      if (on) preview();
      // On phones the panel eases in and out instead of blinking.
      var add = host.querySelector('.tb-add');
      var glide = add && add.animate && on !== host.classList.contains('tb-wrap--adding')
        && window.matchMedia('(max-width: 600px)').matches;
      var shut = { opacity: 0, transform: calm() ? 'none' : 'translateY(-8px) scale(0.96)' }, shown = { opacity: 1, transform: 'none' };
      var timing = { duration: on ? 380 : 220, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
      if (glide && !on) {
        add.animate([shown, shut], timing).onfinish = function() { host.classList.remove('tb-wrap--adding'); };
      } else {
        host.classList.toggle('tb-wrap--adding', on);
        if (glide) add.animate([shut, shown], timing);
      }
      more.setAttribute('aria-expanded', on ? 'true' : 'false');
    };
    more.addEventListener('click', function() { setAdding(!host.classList.contains('tb-wrap--adding')); });
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.tb-add, .tb-more')) setAdding(false);
    });
    updateBar();
    if (root.DmPartyLocation) root.DmPartyLocation.render();
    watchStuck(host);
  }

  // Once the bar is pinned it shrinks to a slim version (.tb-wrap--stuck).
  // A spacer under it takes up the height it gave back, so the document
  // never jumps and the pinned state can't flicker on and off.
  var stuckEls = null;
  function watchStuck(host) {
    var mark = document.createElement('div');
    var spacer = document.createElement('div');
    host.parentNode.insertBefore(mark, host);
    host.parentNode.insertBefore(spacer, host.nextSibling);
    stuckEls = { host: host, mark: mark, spacer: spacer };
    var queued = false;
    var queue = function() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function() { queued = false; Clock.syncStuck(); });
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    // Location, art or wrapping changes resize the bar while it is pinned.
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(host);
  }
  // Pinning and unpinning glide. The new layout is applied at once and a
  // copy of the old one is faded away over it, animating only transform and
  // opacity: resizing the real bar frame by frame re-lays out the whole
  // Field Guide each time, which stutters.
  var ANIM_MS = 450;
  var GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  function calm() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  var anims = [], ghost = null;
  function stopAnim() {
    anims.forEach(function(a) { a.onfinish = null; a.cancel(); });
    anims = [];
    if (ghost) { ghost.remove(); ghost = null; }
  }
  function makeGhost(host) {
    var r = host.getBoundingClientRect();
    var g = host.cloneNode(true);
    g.removeAttribute('id');
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('inert', '');
    g.classList.add('tb-wrap--ghost');
    g.style.top = r.top + 'px'; g.style.left = r.left + 'px'; g.style.width = r.width + 'px';
    return { el: g, height: r.height };
  }
  Clock.syncStuck = function() {
    if (!stuckEls) return;
    var host = stuckEls.host, spacer = stuckEls.spacer;
    if (!host.offsetParent) return;
    var cs = getComputedStyle(document.documentElement);
    var banner = parseFloat(cs.getPropertyValue('--dm-env-banner-h')) || 0;
    var header = document.querySelector('.dm-shell-header');
    var was = host.classList.contains('tb-wrap--stuck');
    // Unpinning waits for the lowest point the bar can pin at (header
    // showing), so the header sliding in and out can't flip it back and forth.
    var pinAt = banner + (was ? (header ? header.offsetHeight : 0) : (parseFloat(cs.getPropertyValue('--dm-header-visible-h')) || 0));
    var top = stuckEls.mark.getBoundingClientRect().top;
    var stuck = getComputedStyle(host).position === 'sticky' && top < pinAt - (was ? 0 : 1);

    var animate = stuck !== was && !!host.animate;
    var old = animate ? makeGhost(host) : null;
    if (stuck !== was) stopAnim();

    var gap = 0;
    if (stuck) {
      host.classList.remove('tb-wrap--stuck');
      var full = host.offsetHeight;
      host.classList.add('tb-wrap--stuck');
      slimH = host.offsetHeight; slimW = window.innerWidth;
      gap = Math.max(0, full - slimH);
    } else host.classList.remove('tb-wrap--stuck');
    spacer.style.height = gap + 'px';
    if (!old) return;

    ghost = old.el;
    spacer.parentNode.insertBefore(ghost, spacer.nextSibling);
    var grew = host.offsetHeight > old.height;
    var timing = { duration: ANIM_MS, easing: GLIDE, fill: 'both' };
    // Collapsing, the old bar lifts away. Growing, the full one eases down.
    var lift = calm() ? 'none' : 'translateY(-14px)';
    anims = [ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: grew ? 'none' : lift }], timing)];
    if (grew) anims.push(host.animate([{ opacity: 0, transform: lift }, { opacity: 1, transform: 'none' }], timing));
    anims[0].onfinish = stopAnim;
    // The real bar slides as the DM header hides or shows: stay on top of it.
    (function follow(g) {
      if (ghost !== g) return;
      g.style.top = host.getBoundingClientRect().top + 'px';
      requestAnimationFrame(function() { follow(g); });
    })(ghost);
  };
  // Height of the pinned (slim) bar, whether or not it is pinned right now:
  // in-document jumps need it to land just under the bar.
  // Scroll watchers ask for this on every frame, so it must not disturb a
  // glide in progress: use the height noted at the last pin when unpinned.
  var slimH = 0, slimW = 0;
  Clock.stuckHeight = function() {
    var host = stuckEls && stuckEls.host;
    if (!host || !host.offsetParent || getComputedStyle(host).position !== 'sticky') return 0;
    var was = host.classList.contains('tb-wrap--stuck');
    if (was) return (slimH = host.offsetHeight);
    if (slimH && slimW === window.innerWidth) return slimH;
    host.classList.add('tb-wrap--stuck');
    slimH = host.offsetHeight; slimW = window.innerWidth;
    host.classList.remove('tb-wrap--stuck');
    return slimH;
  };

  function paint(mins) {
    if (!barEls) return;
    var p = Cal.parts(mins);
    var per = Cal.periods[p.periodIdx];
    barEls.bar.className = 'tb-bar tb-bar--' + per.key;
    var from = barEls.icon.offsetLeft;
    barEls.icon.style.left = 'calc(' + (p.minOfDay / 1440 * 100) + '% - 17px)';
    // The sun is placed at once, then slides there from where it was.
    var moved = from - barEls.icon.offsetLeft;
    if (moved && barEls.icon.animate && !calm() && !barEls.icon.classList.contains('tb-dragging')) {
      barEls.icon.animate([{ translate: moved + 'px 0' }, { translate: '0 0' }], { duration: 450, easing: GLIDE });
    }
    barEls.inner.innerHTML = Cal.periodIconSvg(p.periodIdx);
    barEls.period.textContent = per.name;
    barEls.clock.textContent = Cal.clockStr(p.minOfDay);
    barEls.date.textContent = Cal.dateStr(p);
    var t = Cal.tempAt(Clock.region(), p.monthIdx, p.hour);
    barEls.temp.textContent = t + '°F ' + Cal.tempWord(t);
    if (S.dragMin == null) barEls.slider.value = String(Math.min(1430, Math.round(p.minOfDay / 10) * 10));
  }
  function updateBar() {
    buildBar();
    if (!barEls) return;
    barEls.host.classList.toggle('tb-wrap--readonly', locked());
    paint(S.dragMin != null ? S.dragMin : Clock.minutes());
  }
  Clock.update = updateBar;

  // Sticky offset: the DM header slides away on scroll-down, so the bar
  // follows it (CSS var read by .tb-wrap). Called from
  // sccUpdateHeaderScrollState() in dm.html.
  Clock.syncHeaderOffset = function() {
    var header = document.querySelector('.dm-shell-header');
    var h = (header && !header.classList.contains('dm-shell-header--hidden')) ? header.offsetHeight : 0;
    var bar = stuckEls && stuckEls.host;
    var was = bar ? bar.getBoundingClientRect().top : 0;
    document.documentElement.style.setProperty('--dm-header-visible-h', h + 'px');
    // The pinned bar follows the header by sliding, not by jumping.
    var moved = bar ? was - bar.getBoundingClientRect().top : 0;
    if (moved && bar.animate && !calm()) bar.animate([{ translate: '0 ' + moved + 'px' }, { translate: '0 0' }], { duration: 220, easing: GLIDE });
    Clock.syncStuck();
  };

  // ═══ 2. Scenario cards that advance time ═══════════════════════════
  var CARD = {}; // 'domId|idx' -> { stage: 'confirm'|'done'|'kept', prev: minutes }
  function ckey(domId, idx) { return domId + '|' + idx; }
  function redrawCard(domId, idx) { if (typeof root.sccFgSwitchScenarioCard === 'function') root.sccFgSwitchScenarioCard(domId, idx, null); }

  // Small chip shown under a tile's title (short) and in the open card
  // (long form, naming what takes the time -- S3 audit note 41).
  root.sccCalDurChip = function(card, long) {
    var d = card && Number(card.duration_minutes);
    if (!(d > 0)) return '';
    var lbl = card.duration_label ? String(card.duration_label) : '';
    var text = (long && lbl) ? esc(lbl) + ': about ' + esc(Cal.durStr(d)) : 'Takes ' + esc(Cal.durStr(d));
    return '<span class="sct-chip' + (long && lbl ? ' sct-chip--long' : '') + '">' + CLOCK_ICON + text + '</span>';
  };

  // ── Time + decision are one action (S3 audit notes 35/41) ──
  // A decision card's logged-decision row records the advance in its own
  // content ("Advanced the clock 40 min (+40 min)"), so the minutes are
  // added exactly once no matter which control the DM uses, and survive a
  // reload. Cards without a decision keep the in-memory CARD state.
  var MARK_RE = /\(\+(\d+) min\)/;
  root.sccCalTimeMarker = function(d) { return 'Advanced the clock ' + Cal.durStr(d) + ' (+' + d + ' min)'; };
  root.sccCalMarkerMinutes = function(content) { var m = MARK_RE.exec(String(content || '')); return m ? parseInt(m[1], 10) : 0; };
  function cardInfo(domId, idx) {
    var found = root.sccFgFindScenarioCardsBlockByDomId(domId);
    var card = found && found.block.cards && found.block.cards[idx];
    var info = { block: found && found.block, card: card, d: card ? Number(card.duration_minutes) || 0 : 0, row: null, title: null };
    if (card && card.decision && typeof root.sccFgScenarioDecisionTitle === 'function') {
      info.title = root.sccFgScenarioDecisionTitle(found.block, card);
      var log = (root.SCC_FG_COMBAT_OUTCOME_LOG_CACHE || {})[root.sccFgActiveSessionNum()] || [];
      info.row = log.find(function(n) { return n.title === info.title; }) || null;
    }
    return info;
  }
  root.sccCalCardInfo = cardInfo;

  // Day ribbon (DM 2026-12-28, mockup B): now, how long, after, on a 24 hour
  // strip centered on the stretch of time that passes, so it reads the same
  // for any start time and any length.
  var PERIOD_CENTERS = [1, 8.5, 14.5, 19]; // hours, same order as Cal.periods
  function pct(n) { return Math.round(n * 1000) / 1000 + '%'; }
  function ribbonEnd(label, p, extra, cls) {
    return '<div class="sct-end' + cls + '"><span class="sct-when">' + label + ', ' + esc(Cal.periods[p.periodIdx].name) + extra + '</span>'
      + '<span class="sct-clock">' + esc(Cal.clockStr(p.minOfDay)) + '</span></div>';
  }
  function ribbonHtml(d) {
    var a = Cal.parts(Clock.minutes()), z = Cal.parts(Clock.minutes() + d);
    var days = z.day - a.day;
    var later = days === 1 ? ', next day' : days > 1 ? ', ' + days + ' days on'
      : days === -1 ? ', day before' : days < -1 ? ', ' + -days + ' days before' : '';
    var span = Math.min(Math.abs(d), 1440), from = (1440 - span) / 2 / 1440 * 100, width = span / 1440 * 100;
    var winStart = (((a.minOfDay + d / 2 - 720) % 1440) + 1440) % 1440;
    var ticks = '';
    for (var h = Math.ceil(winStart / 60); h * 60 <= winStart + 1440; h++) {
      ticks += '<i class="sct-tick' + (h % 6 ? '' : ' sct-tick--big') + '" style="left:' + pct((h * 60 - winStart) / 1440 * 100) + '"></i>';
    }
    var labels = '';
    PERIOD_CENTERS.forEach(function(c, i) {
      var at = ((c * 60 - winStart + 1440) % 1440) / 1440 * 100;
      at = Math.min(92, Math.max(8, at));
      labels += '<span style="left:' + pct(at) + '">' + esc(Cal.periods[i].name) + '</span>';
    });
    return '<div class="sct-ends">' + ribbonEnd('Now', a, '', '') + '<span class="sct-span">' + (d < 0 ? '-' : '+') + esc(Cal.durStr(Math.abs(d))) + '</span>'
      + ribbonEnd('After', z, later, ' sct-end--to') + '</div>'
      + '<div class="sct-ribbon" aria-hidden="true"><div class="sct-strip"><div class="sct-sky" style="left:' + pct(-winStart / 1440 * 100) + '"></div>' + ticks + '</div>'
      + '<div class="sct-sel" style="left:' + pct(from) + ';width:' + pct(width) + '"></div>'
      + '<span class="sct-pin" style="left:' + pct(d < 0 ? from + width : from) + '"></span><span class="sct-pin sct-pin--to" style="left:' + pct(d < 0 ? from : from + width) + '"></span></div>'
      + '<div class="sct-labels" aria-hidden="true">' + labels + '</div>';
  }
  // Days, hours, minutes: the same fields wherever a length is typed.
  function fieldsHtml(mins, attrs) {
    var parts = [['d', 'Days', Math.floor(mins / 1440)], ['h', 'Hours', Math.floor(mins % 1440 / 60)], ['m', 'Minutes', mins % 60]];
    return '<div class="sct-fields">' + parts.map(function(f) {
      return '<label class="sct-field">' + f[1] + '<input type="number" inputmode="numeric" step="1" data-sct-part="' + f[0] + '" value="' + f[2] + '" ' + (attrs || '') + '></label>';
    }).join('') + '</div>';
  }
  function fieldsMinutes(el) {
    var v = function(k) { return Number(el.querySelector('[data-sct-part="' + k + '"]').value) || 0; };
    return Math.round(v('d') * 1440 + v('h') * 60 + v('m'));
  }
  // Ribbon and button text for whatever is typed in a time control.
  function paintControl(el) {
    var m = fieldsMinutes(el), rib = el.querySelector('[data-sct-minutes]'), btn = el.querySelector('.sct-btn--gold');
    if (rib) { rib.setAttribute('data-sct-minutes', m); rib.innerHTML = ribbonHtml(m); }
    if (el.getAttribute('data-sct-mode') === 'add') {
      btn.textContent = m > 0 ? 'Add ' + Cal.durStr(m) : 'Add time';
      btn.disabled = m <= 0;
    } else {
      btn.textContent = m < 0 ? 'Go back ' + Cal.durStr(-m) : 'Advance ' + Cal.durStr(m);
      btn.disabled = !m;
    }
  }
  // Now and After follow the clock while a card is open.
  Clock.subscribe(function() {
    var els = document.querySelectorAll('[data-sct-minutes]');
    for (var i = 0; i < els.length; i++) els[i].innerHTML = ribbonHtml(Number(els[i].getAttribute('data-sct-minutes')));
  });

  // Block rendered at the top of an open card's body.
  root.sccCalCardTimeHtml = function(card, domId, idx) {
    var d = card && Number(card.duration_minutes);
    if (!(d > 0)) return '';
    var k = '\'' + esc(domId) + '\',' + idx;
    var title = '<div class="sct-title">' + esc(card.duration_label ? String(card.duration_label) : 'Time passes') + '</div>';
    var inner = title;
    var advanced = false;
    if (card.decision) {
      var info = cardInfo(domId, idx);
      advanced = !!(info.row && root.sccCalMarkerMinutes(info.row.content));
    } else {
      var st = CARD[ckey(domId, idx)];
      advanced = !!(st && st.stage === 'done');
    }
    if (!advanced) {
      if (locked()) {
        inner = root.sccCalDurChip(card, true);
      } else {
        inner += '<div class="sct-when-block" data-sct-minutes="' + d + '">' + ribbonHtml(d) + '</div>'
          + '<div class="sct-row"><button type="button" class="sct-btn sct-btn--gold" onclick="sccCalCardGo(' + k + ')">Advance ' + esc(Cal.durStr(d)) + '</button>'
          + (card.decision ? '<span class="sct-note">Also logs the decision</span>' : '') + '</div>';
      }
    } else {
      inner += '<div class="sct-done"><span class="sct-done-text">' + CHECK_ICON + 'Clock advanced ' + esc(Cal.durStr(d)) + ', now ' + esc(Cal.clockStr(Cal.parts(Clock.minutes()).minOfDay)) + '</span>'
        + (locked() ? '' : '<button type="button" class="sct-undo" onclick="sccCalCardUndo(' + k + ')">Undo time</button>') + '</div>';
    }
    return '<div class="sct-box' + (advanced ? ' sct-box--active' : '') + '">' + inner + '</div>';
  };

  // The one "Add time" button (DM 2026-12-31). Every card renders the pill,
  // sccCalTimeDock() shows only the one for the innermost open choice, so
  // nested sets never stack buttons. Each press adds to the clock again, with a
  // running total and undo under the button.
  var LAST_SET = '';
  root.sccCalCardEditHtml = function(card, domId, idx) {
    if (locked()) return '';
    var v = card && Number(card.duration_minutes) > 0 ? Number(card.duration_minutes) : 0;
    var k = '\'' + esc(domId) + '\',' + idx;
    var sum = 'Add time' + (card && card.title ? '<small>' + esc(card.title) + '</small>' : '');
    var start = v || 10;
    return '<details class="sct-edit-wrap"><summary><span aria-hidden="true">&#9201;</span><span class="sct-edit-sum">' + sum + '</span></summary>'
      + '<div class="sct-box" data-sct-mode="add">'
      + fieldsHtml(start, 'oninput="sccCalControlInput(this)"')
      + '<div class="sct-when-block" data-sct-minutes="' + start + '">' + ribbonHtml(start) + '</div>'
      + '<label class="sct-keep"><input type="checkbox" data-sct-keep> Save as the usual time for this choice</label>'
      + '<div class="sct-row"><button type="button" class="sct-btn sct-btn--gold" onclick="sccCalCardAdd(this,' + k + ')">Add ' + esc(Cal.durStr(start)) + '</button></div></div></details>'
      + '<div class="sct-total" hidden></div>';
  };
  root.sccCalControlInput = function(input) { paintControl(input.closest('[data-sct-mode]')); };

  // Running total per outer section, kept on this device so a reload keeps it.
  function addsKey(set) {
    var found = root.sccFgFindScenarioCardsBlockByDomId(set.id);
    return 'sctAdds:' + root.sccFgActiveSessionNum() + ':' + (found && found.block.label || set.id);
  }
  function addsGet(key) { try { return JSON.parse(root.localStorage.getItem(key)) || []; } catch (e) { return []; } }
  function addsPut(key, list) { try { root.localStorage.setItem(key, JSON.stringify(list)); } catch (e) {} }
  function outerSet(el) {
    var set = el.closest('.scc-fg-scenario-cards'), up;
    while (set && (up = set.parentElement.closest('.scc-fg-scenario-cards'))) set = up;
    return set;
  }
  root.sccCalTimeDock = function(touched) {
    if (touched) LAST_SET = touched;
    document.querySelectorAll('#scc-fg-doc .scc-fg-scenario-cards').forEach(function(set) {
      if (set.parentElement.closest('.scc-fg-scenario-cards')) return;
      var wraps = Array.prototype.slice.call(set.querySelectorAll('.sct-edit-wrap'));
      var best = null, bestScore = -1;
      wraps.forEach(function(w) {
        var own = w.closest('.scc-fg-scenario-cards'), depth = 0, p = own;
        // A locked or hidden set has no box, so it cannot hold the button.
        if (!own.getClientRects().length) return;
        while ((p = p.parentElement.closest('.scc-fg-scenario-cards'))) depth++;
        var score = depth * 2 + (own.id === LAST_SET ? 1 : 0);
        if (score > bestScore) { best = w; bestScore = score; }
      });
      if (!best) return;
      var list = addsGet(addsKey(set)), sum = list.reduce(function(t, m) { return t + m; }, 0);
      wraps.forEach(function(w) {
        var on = w === best, total = w.nextElementSibling;
        if (w.classList.contains('sct-off') === on) w.classList.toggle('sct-off', !on);
        var html = on && sum ? '<span>' + esc(Cal.durStr(sum)) + ' added</span><button type="button" class="sct-undo" onclick="sccCalTimeUndo(this)">Undo ' + esc(Cal.durStr(list[list.length - 1])) + '</button>' : '';
        if (total.sctHtml !== html) { total.sctHtml = html; total.innerHTML = html; total.hidden = !html; }
      });
    });
  };
  root.sccCalCardAdd = function(btn, domId, idx) {
    if (locked()) return;
    var found = root.sccFgFindScenarioCardsBlockByDomId(domId);
    var card = found && found.block.cards && found.block.cards[idx];
    if (!card) return;
    var el = btn.closest('[data-sct-mode]');
    var n = fieldsMinutes(el), keep = el.querySelector('[data-sct-keep]').checked;
    if (n <= 0) return;
    Clock.ensure();
    var key = addsKey(outerSet(btn)), list = addsGet(key);
    list.push(n); addsPut(key, list);
    Clock.set(Clock.minutes() + n);
    toast('Clock advanced ' + Cal.durStr(n), 'success');
    el.closest('details').open = false;
    root.sccCalTimeDock(domId);
    if (keep) saveCard(domId, idx, card, function(c) { c.duration_minutes = n; }, '', 'Could not save the usual time');
  };
  root.sccCalTimeUndo = function(btn) {
    if (locked()) return;
    var key = addsKey(outerSet(btn)), list = addsGet(key), m = list.pop();
    if (!m) return;
    addsPut(key, list);
    Clock.set(Clock.minutes() - m);
    root.sccCalTimeDock();
  };

  function refreshLogThen(fn) {
    var num = root.sccFgActiveSessionNum();
    return root.sccFetch('session_note_entries', '&session_number=eq.' + num + '&category=eq.quest&order=created_at.desc').then(function(rows) {
      root.SCC_FG_COMBAT_OUTCOME_LOG_CACHE[num] = Array.isArray(rows) ? rows : [];
      if (fn) fn();
    });
  }
  function hdrs(extra) {
    var h = { 'Content-Type': 'application/json', 'apikey': root.SCC_ANON, 'Authorization': 'Bearer ' + root.SCC_ANON };
    for (var k in (extra || {})) h[k] = extra[k];
    return h;
  }

  // One press: advance once, and for decision cards make sure the decision
  // is logged too (with the advance recorded in its content).
  root.sccCalCardGo = function(domId, idx) {
    if (locked()) return;
    Clock.ensure();
    var info = cardInfo(domId, idx);
    var d = info.d;
    if (!(d > 0)) return;
    if (!info.card.decision) {
      var prevM = Clock.minutes();
      CARD[ckey(domId, idx)] = { stage: 'done', prev: prevM };
      Clock.set(prevM + d);
      redrawCard(domId, idx);
      return;
    }
    if (info.row && root.sccCalMarkerMinutes(info.row.content)) return; // already counted
    var num = root.sccFgActiveSessionNum();
    var content = root.sccCalTimeMarker(d);
    var req = info.row
      ? fetch(root.SCC_URL + '/rest/v1/session_note_entries?id=eq.' + info.row.id, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ content: content }) })
      : fetch(root.SCC_URL + '/rest/v1/session_note_entries', { method: 'POST', headers: hdrs({ 'Prefer': 'return=representation' }), body: JSON.stringify({ session_number: num, category: 'quest', title: info.title, content: content }) });
    req.then(function(r) {
      if (!r.ok) { toast('Could not log this'); return; }
      Clock.set(Clock.minutes() + d);
      toast((info.row ? '' : 'Logged: ' + (info.card.decision.label || info.card.title) + '. ') + 'Clock advanced ' + Cal.durStr(d), 'success');
      refreshLogThen(function() { if (root.sccFgRedrawScenarioCardsBlock) root.sccFgRedrawScenarioCardsBlock(domId, idx); });
    }).catch(function() { toast('Could not log this'); });
  };
  // Undo only the time (the decision, if logged, stays logged).
  root.sccCalCardUndo = function(domId, idx) {
    if (locked()) return;
    var info = cardInfo(domId, idx);
    if (!info.card) return;
    if (!info.card.decision) {
      var st = CARD[ckey(domId, idx)];
      if (st && st.prev != null && st.prev !== Clock.minutes()) Clock.set(st.prev);
      delete CARD[ckey(domId, idx)];
      redrawCard(domId, idx);
      return;
    }
    var m = info.row ? root.sccCalMarkerMinutes(info.row.content) : 0;
    if (!m) return;
    fetch(root.SCC_URL + '/rest/v1/session_note_entries?id=eq.' + info.row.id, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ content: '' }) }).then(function(r) {
      if (!r.ok) { toast('Could not undo'); return; }
      Clock.set(Clock.minutes() - m);
      refreshLogThen(function() { if (root.sccFgRedrawScenarioCardsBlock) root.sccFgRedrawScenarioCardsBlock(domId, idx); });
    }).catch(function() { toast('Could not undo'); });
  };
  // Used by the decision row (dm.html sccFgToggleLoggedEntry): logging a
  // timed decision advances the clock in the same step; un-logging takes the
  // recorded minutes back off. Content first (no side effects), then apply
  // only once the log write succeeded.
  root.sccCalDecisionContent = function(domId, idx) {
    var info = cardInfo(domId, idx);
    return (info.d > 0 && !locked()) ? root.sccCalTimeMarker(info.d) : '';
  };
  root.sccCalApplyDecisionTime = function(logging, content) {
    if (locked()) return;
    var m = root.sccCalMarkerMinutes(content);
    if (!m) return;
    Clock.ensure();
    Clock.set(Clock.minutes() + (logging ? m : -m));
  };
  // One change to a card, saved on top of the stored guide, never the whole copy
  // this page loaded earlier. See sccFgSaveChange in dm.html.
  function saveCard(domId, idx, card, change, okMsg, failMsg, then) {
    var num = root.sccFgActiveSessionNum();
    root.sccFgSaveChange(num, card, change).then(function(r) {
      if (!r.ok) toast(failMsg || 'Could not save');
      else if (okMsg) toast(okMsg, 'success');
      root.sccFgRedrawScenarioCardsBlock(domId, idx);
      if (r.ok && then) then();
    }).catch(function() { toast(failMsg || 'Could not save'); });
  }
  // ═══ 3. Calendar panel (quick-actions drawer popup pane) ═══════════
  // One DM-only marker, from the approved board and the calendar concept's
  // own `current.note` (the courier arrives Thunderday, Julisun 15).
  var DM_NOTES = { '6-15': 'Grusk courier collects at the Sunken Ferry' };
  var PS = { vm: 6, sm: 6, sd: 9, rg: 'caparia' };
  var ARROW_L = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>';
  var ARROW_R = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';

  function panelHtml() {
    var today = Cal.parts(Clock.minutes());
    var RG = Cal.regions[PS.rg];
    var starts = Cal.monthStarts();
    var first = Cal.weekdayOfDay(starts[PS.vm]);
    var heads = Cal.weekdays.map(function(w) { return '<div class="cp-head-cell" title="' + esc(w.name) + '">' + esc(w.name.slice(0, 2)) + '</div>'; }).join('');
    var cells = '';
    for (var i = 0; i < first; i++) cells += '<button type="button" class="cp-cell cp-cell--empty" tabindex="-1" aria-hidden="true"></button>';
    for (var d = 1; d <= Cal.months[PS.vm].days; d++) {
      var isToday = PS.vm === today.monthIdx && d === today.dom;
      var isSel = PS.vm === PS.sm && d === PS.sd;
      var hol = Cal.holidays[PS.vm] && Cal.holidays[PS.vm].day === d;
      var ev = DM_NOTES[PS.vm + '-' + d];
      cells += '<button type="button" class="cp-cell' + (isToday ? ' cp-cell--today' : '') + (isSel ? ' cp-cell--sel' : '') + (ev ? ' cp-cell--event' : hol ? ' cp-cell--holiday' : '')
        + '" data-cp="day" data-d="' + d + '" aria-label="' + esc(Cal.weekdays[Cal.weekdayOfDay(starts[PS.vm] + d - 1)].name + ', ' + Cal.months[PS.vm].name + ' ' + d) + '">' + d + '</button>';
    }
    var sel = RG.m[PS.sm];
    var selWd = Cal.weekdays[Cal.weekdayOfDay(starts[PS.sm] + PS.sd - 1)].name;
    var selIsToday = PS.sm === today.monthIdx && PS.sd === today.dom;
    var selEv = DM_NOTES[PS.sm + '-' + PS.sd];
    var selHol = Cal.holidays[PS.sm] && Cal.holidays[PS.sm].day === PS.sd ? Cal.holidays[PS.sm].gridLabel : '';
    var seasonVar = Cal.seasonVar(sel[0]);
    var region = Clock.region();
    var regions = Cal.regionOrder.map(function(k) {
      return '<button type="button" class="cp-region' + (k === PS.rg ? ' cp-region--on' : '') + '" data-cp="region" data-r="' + k + '" aria-label="Show ' + Cal.regions[k].name + '"><img src="' + Cal.regions[k].img + '" alt=""><span>' + Cal.regions[k].name + '</span></button>';
    }).join('');
    var year = Cal.months.map(function(m, i) {
      var r = RG.m[i];
      return '<button type="button" class="cp-year-row' + (i === PS.vm ? ' cp-year-row--on' : '') + '" data-cp="month" data-m="' + i + '"><img src="' + Cal.iconUrl(r[3]) + '" alt="" width="20" height="20"><span class="m">' + esc(m.name) + '</span><span class="s">' + esc(r[0]) + '</span>'
        + '<span class="h" style="color:' + Cal.tempColor(r[1]) + '">' + r[1] + '°</span><span class="sl">/</span><span class="l" style="color:' + Cal.tempColor(r[2]) + '">' + r[2] + '°</span></button>';
    }).join('');
    return '<div class="cp-root">'
      + '<div class="cp-head"><div><div class="cp-sub">' + today.year + ' AA · After the Accord</div></div><button type="button" class="cp-today-btn" data-cp="today">Today</button></div>'
      + '<div class="cp-regions">' + regions + '</div>'
      + '<div class="cp-here">' + (PS.rg === region ? 'The party is in ' + RG.name + '. Tap another region to compare.' : 'Comparing ' + RG.name + '. The party is still in ' + esc(Cal.regions[region] ? Cal.regions[region].name : region) + '.') + '</div>'
      + '<div class="cp-sel"><div class="cp-sel-bar" style="background:' + seasonVar + '"></div><div class="cp-sel-body">'
      + '<div class="cp-sel-top"><div class="cp-date-tile"><div class="cp-date-mon">' + esc(Cal.months[PS.sm].name.slice(0, 3).toUpperCase()) + '</div><div class="cp-date-day">' + PS.sd + '</div></div>'
      + '<div class="cp-sel-title"><div class="cp-sel-wd">' + esc(selWd) + (selIsToday ? '<span class="cp-today-tag">TODAY</span>' : '') + '</div><div class="cp-sel-full">' + esc(Cal.months[PS.sm].name) + ' ' + PS.sd + ', ' + today.year + ' AA</div></div></div>'
      + '<div class="cp-wx"><img src="' + Cal.iconUrl(sel[3]) + '" alt="" width="40" height="40"><div class="cp-wx-mid"><div class="cp-wx-name">' + esc(Cal.iconLabels[sel[3]] || sel[3]) + '</div><div class="cp-wx-in">in ' + RG.name + '</div></div>'
      + '<div class="cp-deg"><b style="color:' + Cal.tempColor(sel[1]) + '">' + sel[1] + '°</b><i>HIGH</i></div><div class="cp-deg-sep"></div><div class="cp-deg"><b style="color:' + Cal.tempColor(sel[2]) + '">' + sel[2] + '°</b><i>LOW</i></div></div>'
      + '<div class="cp-tags"><span class="cp-season-tag" style="background:' + seasonVar + '">' + esc(sel[0]) + '</span><span class="cp-region-tag">' + RG.name + '</span></div>'
      + '<div class="cp-feel" style="border-left-color:' + seasonVar + '">' + esc(sel[4]) + '</div>'
      + ((selEv || selHol) ? '<div class="cp-note ' + (selEv ? 'cp-note--event' : 'cp-note--holiday') + '"><span class="cp-note-dot"></span>' + esc(selEv || selHol) + '</div>' : '')
      + '</div></div>'
      + '<div class="cp-nav"><button type="button" class="cp-nav-btn" data-cp="prev" aria-label="Previous month">' + ARROW_L + '</button><div class="cp-nav-mid"><div class="cp-nav-name">' + esc(Cal.months[PS.vm].name) + '</div><div class="cp-nav-like">like ' + esc(Cal.months[PS.vm].like) + ' · ' + esc(RG.m[PS.vm][0]) + '</div></div><button type="button" class="cp-nav-btn" data-cp="next" aria-label="Next month">' + ARROW_R + '</button></div>'
      + '<div class="cp-grid">' + heads + cells + '</div>'
      + '<div class="cp-legend"><span><i class="cp-lg-ring"></i>Today</span><span><i class="cp-lg-dot cp-lg-dot--event"></i>Something happens (DM only)</span><span><i class="cp-lg-dot cp-lg-dot--holiday"></i>Holiday</span></div>'
      + '<div class="cp-rule"></div><div class="cp-year-title">THE YEAR IN ' + RG.name.toUpperCase() + '</div><div class="cp-year">' + year + '</div></div>';
  }

  function drawPanel() {
    var pane = document.getElementById('scc-live-popup-pane-calendar');
    if (!pane) return;
    pane.innerHTML = panelHtml();
  }
  function gotoToday() {
    var t = Cal.parts(Clock.minutes());
    PS.vm = t.monthIdx; PS.sm = t.monthIdx; PS.sd = t.dom; PS.rg = Clock.region();
  }
  root.sccCalOpenPanel = function() {
    gotoToday();
    drawPanel();
    Clock.ensure().then(function() { gotoToday(); drawPanel(); });
  };
  Clock.subscribe(function() {
    var pane = document.getElementById('scc-live-popup-pane-calendar');
    if (pane && pane.classList.contains('active')) drawPanel();
  });
  document.addEventListener('click', function(e) {
    var el = e.target.closest ? e.target.closest('[data-cp]') : null;
    if (!el || !document.getElementById('scc-live-popup-pane-calendar').contains(el)) return;
    var a = el.getAttribute('data-cp');
    if (a === 'region') PS.rg = el.getAttribute('data-r');
    else if (a === 'day') { PS.sm = PS.vm; PS.sd = Number(el.getAttribute('data-d')); }
    else if (a === 'month') PS.vm = Number(el.getAttribute('data-m'));
    else if (a === 'prev') PS.vm = (PS.vm + 11) % 12;
    else if (a === 'next') PS.vm = (PS.vm + 1) % 12;
    else if (a === 'today') gotoToday();
    drawPanel();
  });

  // Build the bar as soon as the page is ready; data loads when the Field
  // Guide opens (Clock.ensure is also called from sccFgInitDocument).
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildBar); else buildBar();
})(window);
