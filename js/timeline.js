// DM Timeline page (timeline.html): the approved "magnifier over era art" design.
// Data: world_concepts 'anavale-calendar', types.dm_history (eras and events).
// Pictures come from each entry's own image column, names from regions,
// nations and religions.
(function () {
  'use strict';
  var SB = 'https://ebppsgaftzyvftemfeom.supabase.co/rest/v1/';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  var ASIDE = { religions: ['brightcreed', 'stillkeep', 'veilborn'], regions: ['caparia', 'nombi', 'sohot', 'jugabi'] };

  var SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var ICON = {
    war: SVG('<path d="M4 4l11 11M20 4L9 15M12.5 17.5l5-5M6.5 12.5l5 5M15 15l5 5M9 15l-5 5"/>'),
    peace: SVG('<path d="M4 21C9 17 14 11 20 3"/><g class="solid"><ellipse cx="6.5" cy="13.5" rx="4" ry="1.9" transform="rotate(62 6.5 13.5)"/><ellipse cx="11" cy="8" rx="4" ry="1.9" transform="rotate(62 11 8)"/><ellipse cx="13" cy="18" rx="4" ry="1.9" transform="rotate(-8 13 18)"/><ellipse cx="17.5" cy="12" rx="4" ry="1.9" transform="rotate(-8 17.5 12)"/><ellipse cx="17" cy="4.5" rx="3.4" ry="1.7" transform="rotate(-50 17 4.5)"/></g>'),
    gods: SVG('<g class="solid"><circle cx="12" cy="4.6" r="3"/><circle cx="19.2" cy="9.8" r="3"/><circle cx="16.4" cy="18.2" r="3"/><circle cx="7.6" cy="18.2" r="3"/><circle cx="4.8" cy="9.8" r="3"/></g>'),
    brightcreed: SVG('<circle cx="12" cy="5" r="3"/><path d="M5 13c2 0 3 1 4 2h5c2 0 2 2 0 2h-3M5 13v8M5 20c6 2 9 1 15-5-1-2-3-1-5 1"/>'),
    stillkeep: SVG('<path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1zM12 6v14M5 12h14"/>'),
    veilborn: SVG('<path d="M3 10c5 7 13 7 18 0M6 13.5l-2 3M12 15.5V19M18 13.5l2 3"/>'),
    found: SVG('<path d="M5 22V3M5 4h13l-3 4.5 3 4.5H5"/>'),
    ruins: SVG('<path d="M3 21h18M5 21V8l3-3 1 4 2-2v14M15 21v-9l2 2 2-3v10"/>'),
    death: SVG('<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM10 20v-2M14 20v-2"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/>'),
    disaster: SVG('<path d="M7 15a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1 3.5 3.5 0 0 1-.5 7M13 11l-3.5 6h5L11 22"/>'),
    trade: SVG('<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v8c0 1.7 2.7 3 6 3M3 11c0 1.7 2.7 3 6 3"/><circle cx="16" cy="15" r="5"/>'),
    study: SVG('<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>')
  };
  var NAMES = { war: 'War or battle', peace: 'Peace', gods: 'The gods, all faiths', brightcreed: 'Brightcreed', stillkeep: 'Stillkeep', veilborn: 'Veilborn', found: 'Founding', ruins: 'Collapse or fallen realm', death: 'Death or famine', disaster: 'Flood or disaster', trade: 'Trade and money', study: 'Discovery or omen' };

  var events = [], eras = [], ents = {}, pics = {};
  var off = new Set(), sel = 0, openDD = null, ddTop = 0;

  function $(s, r) { return (r || document).querySelector(s); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function phone() { return innerWidth <= 760; }
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function icon(e) { return ICON[e.category] ? '<i class="ic c-' + e.category + '">' + ICON[e.category] + '</i>' : ''; }
  function cls(e) { return (e.dm_only ? ' dm' : '') + (e.proposed ? ' new' : ''); }
  function eraOf(e) { for (var i = eras.length - 1; i > 0; i--) if (e.year >= eras[i].from) return i; return 0; }
  /* year over era, two short lines, so neighbouring dates never run together; events with no year get a dash */
  function stack(e) {
    var m = String(e.label).replace('About ', 'c. ').replace(' years ago', ' yrs ago').match(/^(.*?\d\+?)\s*(BA|AA|yrs ago)/);
    return m ? (m[2] === 'AA' ? esc(m[1]) : esc(m[1]) + '<br>' + m[2]) : '&#8212;';
  }
  function picture(e, size) {
    var url = pics[e.picture];
    if (!url) return '';
    var small = (size === 'mid' ? window.anvMid : window.anvThumb)(url);
    return '<img src="' + esc(small) + '" data-full="' + esc(url) + '" alt="">';
  }
  document.addEventListener('error', function (ev) {
    var img = ev.target;
    if (img.tagName === 'IMG' && img.dataset.full && img.getAttribute('src') !== img.dataset.full) img.src = img.dataset.full;
  }, true);

  /* ── filters ─────────────────────────────────────────────── */
  function groups() {
    var nations = Object.keys(ents).filter(function (k) { return ents[k].kind === 'nations'; });
    return [['Regions', ASIDE.regions], ['Nations', nations], ['Religions', ASIDE.religions]];
  }
  function tagged(e) { return [e.regions || [], e.nations || [], e.religions || []]; }
  function shown() {
    return events.filter(function (e) {
      return !tagged(e).some(function (list) { return list.length && list.every(function (x) { return off.has(x); }); });
    });
  }
  function count(id) { return events.filter(function (e) { return tagged(e).some(function (l) { return l.indexOf(id) >= 0; }); }).length; }
  function name(id) { return ents[id] ? ents[id].name : id; }
  function filters() {
    var box = $('#tl-filters');
    box.innerHTML = '';
    groups().forEach(function (g) {
      var label = g[0], ids = g[1].filter(function (i) { return ents[i]; });
      var on = ids.filter(function (i) { return !off.has(i); }).length, d = h('div', 'dd');
      var b = h('button', 'ddb' + (on < ids.length ? ' act' : ''), label + ' <b>' + (on === ids.length ? 'All' : on + ' of ' + ids.length) + '</b> <span aria-hidden="true">&#9662;</span>');
      b.type = 'button';
      b.setAttribute('aria-expanded', openDD === label);
      b.onclick = function () { openDD = openDD === label ? null : label; ddTop = 0; filters(); };
      d.append(b);
      if (openDD === label) {
        var p = h('div', 'pop'), top = h('div', 'top');
        [['Select all', function (x) { off.delete(x); }], ['Clear', function (x) { off.add(x); }]].forEach(function (a) {
          var q = h('button', null, a[0]); q.type = 'button';
          q.onclick = function () { ids.forEach(a[1]); apply(); };
          top.append(q);
        });
        p.append(top);
        var row = function (id) {
          var l = h('label'), c = h('input'); c.type = 'checkbox'; c.checked = !off.has(id);
          c.onchange = function () { if (c.checked) off.delete(id); else off.add(id); apply(); };
          l.append(c, document.createTextNode(name(id)), h('i', null, count(id)));
          p.append(l);
        };
        if (label === 'Nations') ASIDE.regions.forEach(function (r) {
          p.append(h('h5', null, esc(name(r))));
          ids.filter(function (i) { return ents[i].region === r; }).forEach(row);
        }); else ids.forEach(row);
        p.onscroll = function () { ddTop = p.scrollTop; };
        requestAnimationFrame(function () { p.scrollTop = ddTop; });
        d.append(p);
      }
      box.append(d);
    });
    if (off.size) {
      Array.from(off).slice(0, 6).forEach(function (id) {
        var t = h('button', 'tag', esc(name(id)) + ' hidden &#10005;'); t.type = 'button'; t.title = 'Show ' + name(id) + ' again';
        t.onclick = function () { off.delete(id); apply(); };
        box.append(t);
      });
      if (off.size > 6) box.append(h('span', 'more', '+' + (off.size - 6) + ' more hidden'));
      var r = h('button', 'link', 'Reset filters'); r.type = 'button';
      r.onclick = function () { off.clear(); apply(); };
      box.append(r);
    }
  }
  function closeDD() { if (openDD) { openDD = null; document.querySelectorAll('.pop').forEach(function (p) { p.remove(); }); } }
  addEventListener('click', function (e) { if (!e.target.closest('.dd') && e.target.isConnected) closeDD(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDD(); });
  function apply() { sel = 0; filters(); draw(); }

  /* ── legend ──────────────────────────────────────────────── */
  function legend() {
    var used = {};
    events.forEach(function (e) { used[e.category] = true; });
    $('#tl-key > div').innerHTML = '<div class="legend"><span><i></i>Event</span><span><i class="r"></i>DM only</span><span><i class="p">!</i>Proposed, not canon yet</span></div><div class="cats">'
      + Object.keys(NAMES).filter(function (k) { return used[k]; }).map(function (k) { return '<span>' + icon({ category: k }) + NAMES[k] + '</span>'; }).join('') + '</div>';
  }

  /* ── cards ───────────────────────────────────────────────── */
  function link(e) {
    if (e.dm_entry) return '<a class="wl hid" target="_blank" rel="noopener" href="dm.html?tab=manage&amp;edit=' + esc(e.dm_entry) + '">Hidden from players: open in DM Tools &#8599;</a>';
    if (e.wiki) return '<a class="wl" target="_blank" rel="noopener" href="index.html#lore/' + esc(e.wiki) + '">Wiki page &#8599;</a>';
    return '<span class="wl none">No wiki page yet</span>';
  }
  function card(e) {
    var c = h('div', 'card' + (e.dm_only ? ' dm' : ''), picture(e, 'mid') + '<span class="tx"><span class="yr">' + esc(e.label) + '</span>'
      + (e.dm_only ? '<span class="badge dm">DM only</span>' : '') + (e.proposed ? '<span class="badge">proposed</span>' : '')
      + '<h3>' + icon(e) + esc(e.title) + '</h3><p>' + esc(e.text) + '</p>' + link(e) + '</span>');
    c.tabIndex = 0;
    c.setAttribute('role', 'button');
    c.onkeydown = function (k) { if (k.target === c && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); c.click(); } };
    var a = c.querySelector('a.wl');
    if (a) a.onclick = a.onpointerdown = function (v) { v.stopPropagation(); };
    return c;
  }

  /* ── the line, the magnifier and the card strip ──────────── */
  var raf = 0;
  function stage(box, L) {
    var n = L.length;
    sel = clamp(sel, 0, n - 1);
    var cy = phone() ? 136 : 160;
    var host = h('div', 'track'), t = h('div', 'tin');
    host.append(t);
    box.append(host);

    /* widest spacing at which every angled label still ends inside the edge */
    var avail = host.clientWidth, padL = 22, fsG = (avail - padL) / n < 42 ? 11 : 12, cx = document.createElement('canvas').getContext('2d');
    cx.font = '700 ' + fsG + 'px Roboto, system-ui, sans-serif';
    var need = L.map(function (e) { return 8 + (cx.measureText(e.title).width + 28) * .62; });
    var fill = Math.min.apply(null, [(avail - padL - 12) / n].concat(need.map(function (w, j) { return (avail - padL - 10 - w) / (j + .5); })));
    var slot = Math.max(phone() ? 46 : 34, fill);
    var padR = phone() || fill < 34 ? Math.max.apply(null, need.map(function (w, j) { return w - slot * (n - j - .5); }).concat(12)) : Math.max(12, avail - padL - slot * n);
    var W = Math.max(avail, padL + padR + slot * n), base = padL, span = slot * n;
    function x(j) { return padL + slot * (j + .5); }
    t.style.width = W + 'px';
    t.style.height = cy + 212 + 'px';
    t.style.setProperty('--fs', (slot < 42 ? 11 : 12) + 'px');
    t.style.setProperty('--dw', Math.max(40, slot - 4) + 'px');

    var bands = [];
    eras.forEach(function (era, k) {
      var ix = L.map(function (e, j) { return eraOf(e) === k ? j : -1; }).filter(function (j) { return j >= 0; });
      if (!ix.length) return;
      var all = events.filter(function (e) { return eraOf(e) === k; });
      var w0 = Math.max(1, ix.length * slot - 2);
      var d = h('div', 'band', '<div class="bi">' + picture(all[Math.min(1, all.length - 1)], 'mid') + '</div><b></b><small>' + esc(era.range) + '</small>');
      d.style.height = cy + 58 + 'px';
      d.style.width = w0 + 'px';
      d.querySelector('small').style.width = Math.max(48, w0 - 12) + 'px';
      var img = d.querySelector('img');
      if (img) img.style.width = w0 * 2 + 'px';
      t.append(d);
      bands.push({ era: era, k: k, ix: ix, w0: w0, el: d, inner: d.querySelector('.bi'), b: d.querySelector('b'), small: d.querySelector('small') });
    });
    var ax = h('div', 'ax');
    ax.style.cssText = 'left:' + x(0) + 'px;width:' + slot * (n - 1) + 'px;top:' + (cy - 1) + 'px';
    t.append(ax);

    var ps = [], bubs = [], labs = [], dts = [];
    L.forEach(function (e, j) {
      var p = h('div', 'bp'), b = h('button', 'bub' + cls(e), picture(e));
      p.style.top = cy - 60 + 'px';
      b.type = 'button';
      b.setAttribute('aria-label', e.label + ': ' + e.title + (e.dm_only ? ', DM only' : '') + (e.proposed ? ', proposed' : ''));
      p.append(b);
      var l = h('div', 'lb' + (e.dm_only ? ' dm' : ''), '<b>' + icon(e) + esc(e.title) + '</b>');
      l.style.top = cy + 56 + 'px';
      var d = h('div', 'dt' + (e.dm_only ? ' dm' : ''), '<b>' + stack(e) + '</b>');
      b.onclick = l.onclick = function () { focus(j); };
      t.append(p, l, d);
      ps.push(p); bubs.push(b); labs.push(l); dts.push(d);
    });

    var holder = h('div', 'win'), cards = h('div', 'cards'), strip = h('div', 'strip');
    var N = Math.min(n, phone() ? 1 : Math.max(3, Math.floor((box.clientWidth - 108) / 230)));
    function arrow(text, label, d) {
      var b = h('button', 'ib', text); b.type = 'button';
      b.setAttribute('aria-label', label);
      b.onclick = function () { focus(sel + d); };
      return b;
    }
    var prev = arrow('&#8249;', 'Earlier', -1), next = arrow('&#8250;', 'Later', 1);
    cards.append(strip);
    holder.append(prev, cards, next);
    box.append(holder);
    /* every card is built once and the strip glides, so nothing pops in */
    var cw = (cards.clientWidth - 20 - 10 * (N - 1)) / N;
    var all = L.map(function (e, k) {
      var c = card(e);
      c.style.flex = '0 0 ' + cw + 'px';
      c.onclick = function () { focus(k); };
      strip.append(c);
      return c;
    });
    /* a focused link inside a clipped strip must not scroll it sideways */
    cards.onscroll = function () { cards.scrollLeft = 0; };

    var f = sel, target = sel, t0 = 0, last = -1;
    function lay() {
      var wt = L.map(function (e, k) { return 1 + 2 * Math.exp(-Math.pow((k - f) / 1.1, 2)); });
      var sum = wt.reduce(function (a, b) { return a + b; }, 0), p = base;
      var edge = wt.map(function (v) { var a = p; p += v / sum * span; return [a, p]; });
      edge.forEach(function (ed, k) {
        var size = clamp((ed[1] - ed[0]) * .92, 22, 104), c = (ed[0] + ed[1]) / 2;
        labs[k].classList.toggle('foc', k === Math.round(f));
        ps[k].style.transform = 'translate(' + (c - 60) + 'px,0) scale(' + size / 120 + ')';
        ps[k].style.zIndex = k === sel ? 200 : Math.round(size);
        bubs[k].style.setProperty('--bw', (k === sel ? 5 : 2) * 120 / size + 'px');
        bubs[k].style.setProperty('--k', size / 120);
        labs[k].style.transform = 'translate(' + (c + 8) + 'px,0) rotate(52deg)';
        dts[k].style.transform = 'translate(' + c + 'px,' + (cy - size / 2 - 7) + 'px) translate(-50%,-100%)';
      });
      /* era art stretches with transform only; its contents are counter-scaled */
      bands.forEach(function (bd) {
        var a = edge[bd.ix[0]][0], b = edge[bd.ix[bd.ix.length - 1]][1], w = Math.max(1, b - a - 2), s = w / bd.w0;
        bd.el.style.transform = 'translateX(' + (a + 1) + 'px) scaleX(' + s + ')';
        bd.inner.style.transform = bd.b.style.transform = bd.small.style.transform = 'scaleX(' + 1 / s + ')';
        var label = w > bd.era.name.length * 8 + 16 ? bd.era.name : (bd.era.short || bd.era.name);
        if (bd.b.textContent !== label) bd.b.textContent = label;
        bd.small.hidden = w < 60;
      });
    }
    /* the magnifier eases toward the pointer each frame instead of jumping from event to event */
    function tick(now) {
      var dt = Math.min(40, now - (t0 || now - 16));
      t0 = now;
      f += (target - f) * (1 - Math.exp(-dt / 110));
      if (calm.matches || Math.abs(target - f) < .002) f = target;
      lay();
      raf = f !== target && t.isConnected ? requestAnimationFrame(tick) : 0;
    }
    function focus(j, exact) {
      target = clamp(exact == null ? j : exact, 0, n - 1);
      sel = clamp(Math.round(target), 0, n - 1);
      if (!raf) { t0 = 0; raf = requestAnimationFrame(tick); }
      select(exact == null);
    }
    function select(follow) {
      var era = eraOf(L[sel]);
      L.forEach(function (e, k) {
        var dim = eraOf(e) !== era;
        [bubs[k], labs[k], dts[k]].forEach(function (el) { el.classList.toggle('dim', dim); el.classList.toggle('on', k === sel); });
        bubs[k].setAttribute('aria-current', k === sel ? 'true' : 'false');
      });
      bands.forEach(function (bd) { bd.el.classList.toggle('dim', bd.k !== era); });
      if (follow && host.scrollWidth > host.clientWidth && (x(sel) < host.scrollLeft + 30 || x(sel) > host.scrollLeft + host.clientWidth - 60))
        host.scrollTo({ left: x(sel) - host.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
      if (last !== sel) {
        last = sel;
        var s = clamp(sel - Math.floor(N / 2), 0, n - N);
        strip.style.transform = 'translateX(' + -s * (cw + 10) + 'px)';
        all.forEach(function (c, k) {
          c.classList.toggle('on', k === sel);
          c.classList.toggle('dim', eraOf(L[k]) !== era);
          c.inert = k < s || k >= s + N;
        });
        prev.disabled = sel === 0;
        next.disabled = sel === n - 1;
      }
    }
    t.onpointermove = function (ev) {
      if (ev.pointerType !== 'mouse') return;
      var r = t.getBoundingClientRect();
      if (ev.clientY - r.top < cy + 74) focus(0, clamp((ev.clientX - r.left - base) / span * n - .5, 0, n - 1));
    };
    t.onpointerleave = function () { focus(sel); };
    lay();
    select(false);
    if (x(sel) > host.clientWidth) host.scrollLeft = x(sel) - host.clientWidth / 2;
  }

  /* ── phone: one vertical line, oldest at the top, nothing scrolls sideways ── */
  function list(box, L) {
    var wrap = h('div', 'vl');
    eras.forEach(function (era, k) {
      var mine = L.filter(function (e) { return eraOf(e) === k; });
      if (!mine.length) return;
      var all = events.filter(function (e) { return eraOf(e) === k; });
      var sec = h('section', 'vl-era');
      sec.append(h('header', 'vl-head', picture(all[Math.min(1, all.length - 1)], 'mid') + '<h2>' + esc(era.name) + '</h2><small>' + esc(era.range) + '</small>'));
      var ol = h('ol');
      mine.forEach(function (e) {
        var li = h('li', 'vl-ev' + cls(e), '<span class="vl-pic">' + picture(e) + '</span><div class="vl-tx"><span class="yr">' + esc(e.label) + '</span>'
          + (e.dm_only ? '<span class="badge vdm">DM only</span>' : '') + (e.proposed ? '<span class="badge">proposed</span>' : '')
          + '<h3>' + icon(e) + '<span>' + esc(e.title) + '</span></h3><p>' + esc(e.text) + '</p>' + link(e) + '</div>');
        ol.append(li);
      });
      sec.append(ol);
      wrap.append(sec);
    });
    box.append(wrap);
  }

  function draw() {
    var box = $('#tl-stage'), L = shown(), y = scrollY;
    cancelAnimationFrame(raf); raf = 0;
    box.innerHTML = '';
    $('#tl-count').textContent = L.length + ' of ' + events.length + ' events, oldest on the left.';
    if (!L.length) { box.append(h('p', 'note', 'No events match these filters.')); return; }
    (phone() ? list : stage)(box, L);
    scrollTo(0, y);
  }

  /* ── data ────────────────────────────────────────────────── */
  function get(q) {
    return fetch(SB + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } }).then(function (r) {
      if (!r.ok) throw new Error(q.split('?')[0] + ' ' + r.status);
      return r.json();
    });
  }
  function load() {
    return Promise.all([
      get('world_concepts?id=eq.anavale-calendar&select=types'),
      get('regions?select=id,name,image'),
      get('nations?select=id,name,image,region&order=region,name'),
      get('religions?select=id,name,image')
    ]).then(function (res) {
      var history = res[0][0] && res[0][0].types && res[0][0].types.dm_history;
      if (!history) throw new Error('no dm_history');
      events = history.events.slice().sort(function (a, b) { return a.year - b.year; });
      eras = history.eras;
      [['regions', res[1]], ['nations', res[2]], ['religions', res[3]]].forEach(function (pair) {
        pair[1].forEach(function (r) {
          ents[r.id] = { name: r.name, kind: pair[0], region: r.region };
          pics[pair[0] + ':' + r.id] = r.image;
        });
      });
      /* pictures from other tables: one filtered read each */
      var want = {};
      events.forEach(function (e) {
        if (e.picture && !(e.picture in pics)) { var p = e.picture.split(':'); (want[p[0]] || (want[p[0]] = new Set())).add(p[1]); }
      });
      return Promise.all(Object.keys(want).map(function (table) {
        return get(table + '?select=id,image&id=in.(' + Array.from(want[table]).map(encodeURIComponent).join(',') + ')').then(function (rows) {
          rows.forEach(function (r) { pics[table + ':' + r.id] = r.image; });
        });
      }));
    });
  }
  function start() {
    document.getElementById('tl-app').hidden = false;
    load().then(function () {
      filters(); legend(); draw();
      if (document.fonts) document.fonts.ready.then(draw);
      var lw = innerWidth, timer;
      addEventListener('resize', function () {
        if (innerWidth === lw) return;
        lw = innerWidth;
        clearTimeout(timer);
        timer = setTimeout(draw, 150);
      });
    }).catch(function (err) {
      console.error(err);
      $('#tl-stage').innerHTML = '<p class="note">Could not load the timeline. Check your connection and reload.</p>';
    });
  }

  /* ── gate ────────────────────────────────────────────────── */
  function boot() {
    var host = location.hostname;
    if (host !== 'carlosknightiii.github.io') {
      var banner = document.getElementById('tl-env-banner');
      banner.textContent = '\u26A0 LOCAL DEV BUILD \u2014 NOT LIVE \u2014 ' + (location.host || 'local file');
      banner.hidden = false;
    }
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') { try { sessionStorage.setItem('dm_auth', '1'); } catch (e) {} }
    try { if (localStorage.getItem('dm_auth') === '1') sessionStorage.setItem('dm_auth', '1'); } catch (e) {}
    var authed = false;
    try { authed = sessionStorage.getItem('dm_auth') === '1'; } catch (e) {}
    if (authed) return start();
    var gate = document.getElementById('tl-gate');
    gate.hidden = false;
    document.getElementById('tl-gate-input').focus();
    document.getElementById('tl-gate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('tl-gate-input');
      if (input.value === 'anavale-dm') {
        try { sessionStorage.setItem('dm_auth', '1'); localStorage.setItem('dm_auth', '1'); } catch (err) {}
        gate.hidden = true;
        start();
      } else {
        document.getElementById('tl-gate-error').hidden = false;
        input.value = '';
      }
    });
  }
  /* this page moves its own pieces each frame, so motion.js must not glide them */
  document.body.setAttribute('data-anv-still', '');
  boot();
})();
