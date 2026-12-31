/* Shop pieces shared by the DM's trading counter (js/shop/dm.js) and the players' shop
   pop-up on the character sheet (js/shop/player.js): data calls, money, weight, the wooden
   shelves and the hover card. Styles are in css/shop.css. */
(function () {
  'use strict';
  var URL_ = 'https://ebppsgaftzyvftemfeom.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  var SRC = document.currentScript ? document.currentScript.src : '';
  var ROOT = SRC.replace(/js\/shop\/core\.js.*$/, '');

  function head(extra) { var h = { apikey: KEY, Authorization: 'Bearer ' + KEY }; for (var k in extra) h[k] = extra[k]; return h; }
  function send(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (!r.ok) { var err = new Error((j && j.message) || ('http ' + r.status)); err.code = (j && j.message) || 'failed'; throw err; }
        return j;
      });
    });
  }
  function select(q) { return send(URL_ + '/rest/v1/' + q, { headers: head(), cache: 'no-store' }); }
  function write(method, q, body, prefer) {
    return send(URL_ + '/rest/v1/' + q, { method: method, headers: head({ 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' }), body: body == null ? undefined : JSON.stringify(body) });
  }
  function rpc(name, args) { return write('POST', 'rpc/' + name, args); }
  function inList(ids) { return 'in.(' + ids.map(function (i) { return '"' + encodeURIComponent(i) + '"'; }).join(',') + ')'; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function thumb(u) { return u ? (window.anvThumb ? window.anvThumb(u) : u) : ''; }

  // ── Money (integer copper) ──
  function split(cp) { cp = Math.max(0, Math.round(cp || 0)); return [Math.floor(cp / 100), Math.floor(cp % 100 / 10), cp % 10]; }
  function join(a) { return (a[0] || 0) * 100 + (a[1] || 0) * 10 + (a[2] || 0); }
  var COIN_NAMES = ['gp', 'sp', 'cp'];
  function coinSvg(i, size) {
    return '<svg class="shp-coin shp-coin-' + COIN_NAMES[i] + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" role="img" aria-label="' + COIN_NAMES[i] + '"><circle class="shp-coin-face" cx="12" cy="12" r="11"/><circle class="shp-coin-ring" cx="12" cy="12" r="7.5"/><path class="shp-coin-star" d="M12 7.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z"/></svg>';
  }
  // all: show gold, silver and copper even when zero.
  function coins(cp, size, all) {
    var a = split(cp), out = '';
    a.forEach(function (n, i) {
      if (all || n) out += '<span class="shp-c shp-c-' + COIN_NAMES[i] + '">' + coinSvg(i, size || 15) + n.toLocaleString('en-US') + '</span>';
    });
    if (!out) out = '<span class="shp-c shp-c-gp">' + coinSvg(0, size || 15) + '0</span>';
    return '<span class="shp-coins">' + out + '</span>';
  }
  function coinText(cp) { var a = split(cp), p = []; a.forEach(function (n, i) { if (n) p.push(n + ' ' + COIN_NAMES[i]); }); return p.join(' ') || '0 gp'; }

  // ── Items ──
  function listCp(stock, item) {
    var p = stock.price_gp_override != null ? stock.price_gp_override : (item && item.cost_gp != null ? item.cost_gp : null);
    return p == null ? null : Math.round(p * 100);
  }
  var GROUPS = ['Food & drink', 'Supplies', 'Gear', 'Weapons & armor', 'Mounts', 'Lodging'];
  function group(cat) {
    cat = String(cat || '').toLowerCase();
    if (cat === 'food' || cat === 'drink') return GROUPS[0];
    if (cat === 'consumable') return GROUPS[1];
    if (cat === 'weapon' || cat === 'armor' || cat === 'shield') return GROUPS[3];
    if (cat === 'mount') return GROUPS[4];
    if (cat === 'lodging') return GROUPS[5];
    return GROUPS[2];
  }
  function weightText(w) { return w == null || w === '' ? '\u2013' : (Math.round(w * 100) / 100) + ' lb'; }
  // Same formula as the sheet and the Players page: catalog weight (or the row's own) times quantity.
  function carried(rows, itemsById) {
    var t = (rows || []).reduce(function (sum, r) {
      var w = r.item_id ? ((itemsById[r.item_id] || {}).weight_lb || 0) : (parseFloat(r.weight_lb) || 0);
      return sum + w * (parseInt(r.quantity, 10) || 0);
    }, 0);
    return Math.round(t * 10) / 10;
  }
  function capacity(pc) { return (parseInt(pc && pc.ability_scores && pc.ability_scores.str, 10) || 10) * 15; }
  function stockState(q) {
    if (q == null) return { text: 'In stock', cls: 'ok', long: 'Unlimited' };
    if (q <= 0) return { text: 'Sold out', cls: 'out', long: 'Sold out' };
    return { text: q + ' left', cls: q <= 1 ? 'low' : 'ok', long: q + ' left' };
  }

  // ── Search, sort, filter ──
  var SORTS = ['Name A to Z', 'Price: low to high', 'Price: high to low', 'In stock first'];
  // rows: { id, name, group, cp, q }
  function filterSort(rows, st) {
    var q = (st.q || '').toLowerCase();
    var list = rows.filter(function (r) { return (st.cat === 'All' || r.group === st.cat) && r.name.toLowerCase().indexOf(q) >= 0; });
    var by = function (a, b) { return a.name.localeCompare(b.name); };
    var cmp = {
      'Price: low to high': function (a, b) { return (a.cp == null ? 1e12 : a.cp) - (b.cp == null ? 1e12 : b.cp) || by(a, b); },
      'Price: high to low': function (a, b) { return (b.cp == null ? -1 : b.cp) - (a.cp == null ? -1 : a.cp) || by(a, b); },
      'In stock first': function (a, b) { return (a.q === 0) - (b.q === 0) || by(a, b); }
    }[st.sort] || by;
    return list.sort(cmp);
  }
  function pillsHtml(rows, cat) {
    var names = ['All'].concat(GROUPS.filter(function (g) { return rows.some(function (r) { return r.group === g; }); }));
    return names.map(function (n) {
      var num = n === 'All' ? rows.length : rows.filter(function (r) { return r.group === n; }).length;
      return '<button type="button" class="shp-pill' + (cat === n ? ' on' : '') + '" data-act="cat" data-cat="' + esc(n) + '" aria-pressed="' + (cat === n) + '">' + esc(n) + ' <span>' + num + '</span></button>';
    }).join('');
  }
  function shelvesHtml(list, selected) {
    return '<div class="shp-shelves">' + list.map(function (r) {
      var s = stockState(r.q), sel = selected === r.id;
      return '<button type="button" class="shp-item' + (sel ? ' sel' : '') + (r.q === 0 ? ' out' : '') + '" data-act="pick" data-id="' + esc(r.id) + '" data-tip-key="stock:' + esc(r.id) + '" aria-pressed="' + sel + '">'
        + (sel ? '<span class="shp-check" aria-label="Selected">&#10003;</span>' : '')
        + '<span class="shp-pic">' + (r.image ? '<img loading="lazy" decoding="async" src="' + esc(thumb(r.image)) + '" alt="">' : '<span class="shp-nopic">' + esc(r.name.charAt(0)) + '</span>')
          + '<span class="shp-badge shp-stock-' + s.cls + '">' + s.text + '</span></span>'
        + '<span class="shp-plank" aria-hidden="true"></span>'
        + '<b class="shp-item-name">' + esc(r.name) + '</b>'
        + '<span class="shp-item-price">' + (r.cp == null ? '<span class="shp-muted">No price</span>' : coins(r.cp, 13)) + '</span>'
      + '</button>';
    }).join('') + '</div>';
  }

  // ── Hover card (mouse and keyboard only) ──
  function tooltip(root, info) {
    var box = null, timer = null, anchor = null;
    function hide() { clearTimeout(timer); anchor = null; if (box) { box.remove(); box = null; } }
    function show(el) {
      var d = info(el.getAttribute('data-tip-key'));
      if (!d || !el.isConnected) return;
      if (box) box.remove();
      box = document.createElement('div');
      box.className = 'shp-tip';
      box.setAttribute('role', 'tooltip');
      var row = function (k, v) { return '<div class="shp-tip-row"><span>' + k + '</span><b>' + v + '</b></div>'; };
      box.innerHTML = '<b class="shp-tip-name">' + esc(d.name) + '</b>' + (d.summary ? '<div class="shp-tip-text">' + esc(d.summary) + '</div>' : '')
        + row('Type', esc(d.type)) + row('Weight', esc(d.weight)) + row(d.priceLabel, d.cp == null ? '\u2013' : coins(d.cp, 14)) + row(d.countLabel, esc(d.count));
      document.body.appendChild(box);
      var r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
      var x = r.right + 8;
      if (x + w > window.innerWidth - 6) x = r.left - w - 8;
      box.style.left = Math.max(6, x) + 'px';
      box.style.top = Math.max(6, Math.min(r.top, window.innerHeight - h - 6)) + 'px';
    }
    function arm(e) {
      if (e.pointerType === 'touch') return;
      var el = e.target.closest && e.target.closest('[data-tip-key]');
      if (el === anchor) return;
      hide();
      if (!el) return;
      anchor = el;
      timer = setTimeout(function () { show(el); }, 600);
    }
    var fine = window.matchMedia('(hover: hover)');
    root.addEventListener('pointerover', function (e) { if (fine.matches) arm(e); });
    root.addEventListener('pointerleave', hide);
    root.addEventListener('focusin', function (e) { if (fine.matches && e.target.matches(':focus-visible')) arm(e); });
    root.addEventListener('focusout', hide);
    root.addEventListener('pointerdown', hide);
    root.addEventListener('scroll', hide, true);
    return { hide: hide };
  }

  window.AnvShop = {
    ROOT: ROOT, select: select, write: write, rpc: rpc, inList: inList, esc: esc, thumb: thumb,
    split: split, join: join, coins: coins, coinSvg: coinSvg, coinText: coinText, listCp: listCp,
    group: group, weightText: weightText, carried: carried, capacity: capacity, stockState: stockState,
    SORTS: SORTS, filterSort: filterSort, pillsHtml: pillsHtml, shelvesHtml: shelvesHtml, tooltip: tooltip,
    photoUrl: function (path) { return URL_ + '/storage/v1/object/public/character-photos/' + path; },
    ITEM_COLS: 'id,name,summary,image,category,weight_lb,cost_gp,mount_creature_id'
  };
})();
