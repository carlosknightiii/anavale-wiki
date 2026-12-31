/* The DM's trading counter: the wide shop view inside the DM Tools quick lookup panel.
   Columns: the shop's shelves, the selected item (haggle, buy, weight), and the players
   with the chosen player's pack (sell). Every buy and sell is one database function
   (shop_trade_*), so coins, pack, stock and the shop's money change together or not at all. */
(function () {
  'use strict';
  var S = window.AnvShop, esc = S.esc;
  var BUYER = {}, SEL = {}; // per shop, kept while DM Tools is open
  var cur = null;           // the one mounted counter
  var tipper = null;

  function key(c) { return c.collection + ':' + c.id; }
  function toast(m, t) { if (window.showDMToast) window.showDMToast(m, t); }
  function locked() {
    if (window.SCC_VIEWING_HISTORY) { toast('This session is locked for audit, the shop is read-only here', 'error'); return true; }
    return false;
  }
  var ERRORS = {
    not_enough_gold: 'they cannot afford this', not_enough_stock: 'the shop does not have that many', no_price: 'this item has no price',
    bad_price: 'the price is not valid', bad_quantity: 'the quantity is not valid', stock_not_found: 'this item is no longer in the shop',
    no_character: 'that character was not found', no_sheet: 'that character has no sheet', item_not_found: 'that item is no longer in their pack',
    wrong_character: 'that item belongs to someone else', equipped: 'it is equipped: unequip it on the sheet first', shop_short: 'the shop does not have enough money'
  };
  function why(e) { return ERRORS[e.code] || 'the connection failed or something went wrong'; }

  // ── Data ──
  function load(c) {
    var q = 'entity_collection=eq.' + c.collection + '&entity_id=eq.' + encodeURIComponent(c.id);
    return Promise.all([
      S.select('vendor_stock?select=*&' + q + '&order=sort_order.asc'),
      S.select('shop_purse?select=money_cp&' + q),
      S.select('player_characters?select=id,name,ability_scores&pc=eq.true&order=name.asc'),
      S.select('shop_show?select=*&id=eq.1')
    ]).then(function (r) {
      var stock = r[0], pcs = r[2], ids = pcs.map(function (p) { return p.id; });
      var out = { stock: stock, purse: r[1][0] ? Number(r[1][0].money_cp) : 0, pcs: pcs, show: r[3][0] || {} };
      return Promise.all([
        ids.length ? S.select('character_sheet?select=character_id,gold_cp&character_id=' + S.inList(ids)) : [],
        ids.length ? S.select('inventory?select=id,character_id,item_id,custom_name,quantity,equipped_slot,weight_lb&character_id=' + S.inList(ids) + '&order=sort_order.asc') : [],
        ids.length ? S.select('character_photo?select=character_id,storage_path&character_id=' + S.inList(ids)) : []
      ]).then(function (x) {
        out.gold = {}; x[0].forEach(function (s) { out.gold[s.character_id] = s.gold_cp || 0; });
        out.inv = {}; x[1].forEach(function (i) { (out.inv[i.character_id] = out.inv[i.character_id] || []).push(i); });
        out.photo = {}; x[2].forEach(function (p) { if (p.storage_path) out.photo[p.character_id] = S.photoUrl(p.storage_path); });
        var need = {};
        stock.forEach(function (s) { need[s.item_id] = 1; });
        x[1].forEach(function (i) { if (i.item_id) need[i.item_id] = 1; });
        var missing = Object.keys(need).filter(function (id) { return !c.items[id]; });
        return (missing.length ? S.select('items?select=' + S.ITEM_COLS + '&id=' + S.inList(missing)) : Promise.resolve([])).then(function (items) {
          items.forEach(function (i) { c.items[i.id] = i; });
          return out;
        });
      });
    });
  }
  function refresh(c, force) {
    var seq = ++c.seq;
    return load(c).then(function (d) {
      if (cur !== c || seq !== c.seq) return;
      var sig = JSON.stringify(d);
      if (!force && sig === c.sig) return;
      c.sig = sig; c.d = d;
      // keep DM Tools' own copy of this shop's stock in step
      if (Array.isArray(window.VENDOR_STOCK)) {
        window.VENDOR_STOCK = window.VENDOR_STOCK.filter(function (s) { return !(s.entity_collection === c.collection && s.entity_id === c.id); }).concat(d.stock);
      }
      paint(c);
    });
  }

  // ── Helpers ──
  function rows(c) {
    return c.d.stock.map(function (s) {
      var i = c.items[s.item_id] || { name: s.item_id };
      return { id: s.id, stock: s, item: i, name: i.name, image: i.image, group: S.group(i.category), cp: S.listCp(s, i), q: s.quantity };
    });
  }
  function selected(c) {
    var all = rows(c);
    return all.filter(function (r) { return r.id === SEL[key(c)]; })[0] || S.filterSort(all, c.st)[0] || all[0] || null;
  }
  function buyer(c) { return c.d.pcs.filter(function (p) { return p.id === BUYER[key(c)]; })[0] || null; }
  function first(pc) { return String(pc.name).split(' ')[0]; }
  function isMount(r) { return !!(r && r.item.mount_creature_id); }
  function unit(c, r) { return c.hag ? S.join(c.hag) : r.cp; }
  function sellDefault(item) { return item && item.cost_gp != null ? Math.floor(Math.round(item.cost_gp * 100) / 2) : 0; }
  function invName(c, r) { return r.custom_name || (c.items[r.item_id] || {}).name || r.item_id || 'Item'; }

  // ── Shell (built once, so search boxes keep their focus) ──
  var ICON_SHOW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3"/><path d="M8 21h8M12 17v4M17 8l5-5M17 3h5v5"/></svg>';
  var ICON_EDIT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>';
  function shell(c) {
    var m = c.meta;
    c.root.innerHTML =
      '<div class="shp-head">'
        + (m.image ? '<img class="shp-head-img" src="' + esc(S.thumb(m.image)) + '" alt="">' : '')
        + '<div class="shp-head-names"><div class="shp-head-name">' + esc(m.name) + '</div><div class="shp-head-place">' + esc(m.place) + '</div></div>'
        + '<div class="shp-head-actions"><div class="shp-show"></div><button type="button" class="shp-x" data-act="close" aria-label="Close">&#10005;</button><div class="shp-pop" hidden></div></div>'
      + '</div>'
      + '<div class="shp-cols">'
        + '<section class="shp-col shp-col-shop" aria-label="Shop">'
          + '<div class="shp-col-head"><h3>Shop</h3><span class="shp-purse"></span><button type="button" class="shp-gold shp-edit" data-act="edit"></button></div>'
          + '<div class="shp-purse-edit" hidden></div>'
          + '<div class="shp-econ" hidden></div>'
          + '<div class="shp-controls"><input type="search" class="shp-input shp-q" placeholder="Search this shop" aria-label="Search this shop">'
            + '<select class="shp-input shp-sort" aria-label="Sort by">' + S.SORTS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>'
          + '<div class="shp-pills"></div>'
          + '<div class="shp-wood shp-scroll"><div class="shp-list"></div><div class="shp-add"></div></div>'
        + '</section>'
        + '<section class="shp-col shp-col-sel" aria-label="Selected item"><div class="shp-col-head"><h3>Selected item</h3></div><div class="shp-table shp-scroll"></div></section>'
        + '<section class="shp-col shp-col-players" aria-label="Players">'
          + '<div class="shp-col-head"><h3>Players</h3><img class="shp-pack-art" src="' + S.ROOT + 'img/shop/pack.webp" alt=""></div>'
          + '<div class="shp-leather"><div class="shp-who"></div><b class="shp-pack-title"></b>'
            + '<input type="search" class="shp-input shp-pq" aria-label="Search the pack">'
            + '<div class="shp-pack shp-scroll"></div></div>'
        + '</section>'
      + '</div>';
  }

  // ── Painters ──
  function paint(c) {
    paintHead(c); paintShop(c); paintSelected(c); paintPlayers(c);
  }
  function paintHead(c) {
    var sh = c.d.show, on = sh.entity_collection === c.collection && sh.entity_id === c.id && (sh.players || []).length;
    c.root.querySelector('.shp-show').innerHTML = (on ? '<span class="shp-showing">&#9679; Showing to ' + sh.players.length + ' <button type="button" class="shp-red" data-act="unshow">Close theirs</button></span>' : '')
      + '<button type="button" class="shp-gold shp-show-btn" data-act="show">' + ICON_SHOW + (on ? 'Show again' : 'Show to players') + '</button>';
  }
  function moneyInputs(a, act, label) {
    return ['gp', 'sp', 'cp'].map(function (n, i) {
      return '<label class="shp-coin-in' + (i === 0 ? ' wide' : '') + '">' + S.coinSvg(i, 16) + '<input type="number" min="0" inputmode="numeric" data-in="' + act + '" data-i="' + i + '" value="' + (a[i] == null ? '' : a[i]) + '" aria-label="' + label + ' ' + n + '"></label>';
    }).join('');
  }
  function paintShop(c) {
    var all = rows(c), sel = selected(c), list = S.filterSort(all, c.st);
    var purse = c.root.querySelector('.shp-purse');
    purse.innerHTML = c.edit ? '' : 'Shop has' + S.coins(c.d.purse, 14, true);
    c.root.querySelector('.shp-edit').innerHTML = ICON_EDIT + (c.edit ? 'Done editing' : 'Edit shop');
    var econ = c.root.querySelector('.shp-econ');
    econ.hidden = !c.edit || !c.meta.economy;
    econ.textContent = c.meta.economy || '';
    var pe = c.root.querySelector('.shp-purse-edit');
    pe.hidden = !c.edit;
    if (!pe.contains(document.activeElement)) pe.innerHTML = c.edit ? '<span>Shop has</span>' + moneyInputs(S.split(c.d.purse), 'purse', 'Shop money') : '';
    c.root.querySelector('.shp-pills').innerHTML = S.pillsHtml(all, c.st.cat);
    c.root.querySelector('.shp-list').innerHTML = list.length ? S.shelvesHtml(list, sel && sel.id)
      : '<div class="shp-empty">' + (all.length ? 'Nothing matches. <button type="button" class="shp-link" data-act="clearq">Clear search</button>' : 'Nothing in stock yet. Press Edit shop to add items.') + '</div>';
    var add = c.root.querySelector('.shp-add');
    if (!c.edit) add.innerHTML = '';
    else if (!add.querySelector('.shp-add-btn')) add.innerHTML = '<button type="button" class="shp-gold shp-add-btn" data-act="addopen">+ Add item to stock</button><div class="shp-add-find" hidden><input type="search" class="shp-input shp-add-q" placeholder="Search all items" aria-label="Item to add to stock"><div class="shp-add-results"></div></div>';
  }
  function paintSelected(c) {
    var box = c.root.querySelector('.shp-table');
    var r = selected(c), pc = buyer(c);
    if (!r) { box.innerHTML = '<div class="shp-empty">No item selected.</div>'; return; }
    if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') { paintDeal(c); return; }
    var st = S.stockState(r.q), i = r.item;
    box.innerHTML =
      '<div class="shp-big"><div class="shp-big-pic">' + (i.image ? '<img decoding="async" src="' + esc(i.image) + '" alt="">' : '<span class="shp-nopic">' + esc(r.name.charAt(0)) + '</span>') + '<span class="shp-badge shp-stock-' + st.cls + '">' + st.text + '</span></div>'
        + '<div class="shp-info"><div class="shp-info-meta"><span>' + esc(r.group) + '</span><span>' + esc(S.weightText(i.weight_lb)) + '</span></div><div class="shp-info-name">' + esc(r.name) + '</div>' + (i.summary ? '<div class="shp-info-text">' + esc(i.summary) + '</div>' : '') + '</div></div>'
      + (c.edit ? '<div class="shp-editrow"><span>Shop price</span><span class="shp-inputs">' + moneyInputs(r.cp == null ? ['', '', ''] : S.split(r.cp), 'price', 'Shop price') + '</span>'
          + '<label class="shp-stock-in">Stock <input type="number" min="0" data-in="stock" value="' + (r.q == null ? '' : r.q) + '" placeholder="&#8734;" aria-label="How many in stock, blank for unlimited"></label>'
          + '<button type="button" class="shp-red" data-act="remove">Remove</button></div>' : '')
      + '<div class="shp-card shp-haggle">'
        + '<div class="shp-haggle-head"><h4>Haggle</h4>'
          + '<span class="shp-scale" aria-hidden="true"><i class="shp-scale-post"></i><i class="shp-scale-foot"></i><i class="shp-scale-beam"></i><i class="shp-scale-knob"></i>'
            + '<span class="shp-scale-pan l"><i class="shp-scale-chain"></i><i class="shp-scale-load">' + S.coinSvg(0, 20) + '</i><i class="shp-scale-bowl"></i></span>'
            + '<span class="shp-scale-pan r"><i class="shp-scale-chain"></i><i class="shp-scale-load">' + (i.image ? '<img src="' + esc(S.thumb(i.image)) + '" alt="">' : '') + '</i><i class="shp-scale-bowl"></i></span></span>'
          + '<span class="shp-orig"><span>Original Price</span>' + (r.cp == null ? 'None' : S.coins(r.cp, 15, true)) + '</span></div>'
        + '<div class="shp-haggle-row">' + moneyInputs(c.hag || (r.cp == null ? ['', '', ''] : S.split(r.cp)), 'hag', 'Price each in') + '<b class="shp-pct" aria-label="Percent from original price"></b></div>'
      + '</div>'
      + '<div class="shp-qtyrow">'
        + (isMount(r) ? '<span class="shp-note">One animal per sale' + (pc ? '. Joins ' + esc(first(pc)) + '&#8217;s companions.' : '') + '</span>'
          : '<span class="shp-stepper"><button type="button" class="shp-gold" data-act="less" aria-label="One fewer">&#8722;</button><b class="shp-n"></b><button type="button" class="shp-gold" data-act="more" aria-label="One more">+</button></span>')
        + '<span class="shp-total">Total<span></span></span></div>'
      + '<button type="button" class="shp-gold shp-buy" data-act="buy"></button>'
      + '<div class="shp-card shp-weight"></div>';
    paintDeal(c);
  }
  // The picture is square and as wide as the column; on a short screen it shrinks
  // just enough that the weight box stays in view.
  function fit(c) {
    var box = c.root.querySelector('.shp-table'), big = box && box.querySelector('.shp-big');
    if (!big) return;
    big.style.width = '';
    for (var i = 0; i < 3; i++) {
      var over = box.scrollHeight - box.clientHeight;
      if (over <= 0) break;
      big.style.width = Math.max(170, big.offsetWidth - over) + 'px';
    }
  }
  // Everything that changes while typing a price or stepping the quantity.
  function paintDeal(c) {
    var box = c.root.querySelector('.shp-table'), r = selected(c), pc = buyer(c);
    if (!r || !box.querySelector('.shp-buy')) return;
    var u = unit(c, r);
    if (r.q != null) c.n = Math.max(1, Math.min(c.n, Math.max(1, r.q)));
    var n = isMount(r) ? 1 : c.n, total = u == null ? null : u * n;
    var pct = (r.cp && u != null) ? Math.round((u / r.cp - 1) * 100) : 0;
    var p = box.querySelector('.shp-pct');
    p.textContent = !r.cp || u == null ? '' : pct > 999 ? '>999%' : pct === 0 ? '0%' : (pct < 0 ? '\u2212' : '+') + Math.abs(pct) + '%';
    p.className = 'shp-pct' + (pct < 0 ? ' down' : pct > 0 ? ' up' : '');
    var tilt = Math.max(-13, Math.min(13, -pct * 0.5)), dy = Math.sin(tilt * Math.PI / 180) * 44;
    box.querySelector('.shp-scale').style.setProperty('--tilt', tilt + 'deg');
    box.querySelector('.shp-scale').style.setProperty('--ly', Math.round(-dy) + 'px');
    box.querySelector('.shp-scale').style.setProperty('--ry', Math.round(dy) + 'px');
    var nEl = box.querySelector('.shp-n'); if (nEl) nEl.textContent = n;
    box.querySelector('.shp-total span').innerHTML = total == null ? '' : S.coins(total, 16, true);
    var btn = box.querySelector('.shp-buy'), label, off = true;
    if (r.q === 0) label = 'Sold out';
    else if (!pc) label = 'Pick who is buying';
    else if (u == null) label = 'Type a price first';
    else if (total > (c.d.gold[pc.id] || 0)) label = first(pc) + ' cannot afford this';
    else { label = first(pc) + ' buys'; off = false; }
    if (c.busy) { label = 'Working\u2026'; off = true; }
    btn.textContent = label; btn.disabled = off;
    var w = box.querySelector('.shp-weight');
    w.hidden = !pc;
    if (!pc) { fit(c); return; }
    var now = S.carried(c.d.inv[pc.id], c.items), add = isMount(r) ? 0 : Math.round((r.item.weight_lb || 0) * n * 100) / 100;
    var after = Math.round((now + add) * 10) / 10, cap = S.capacity(pc), over = after > cap, span = Math.max(cap, after) || 1;
    w.classList.toggle('over', over);
    w.innerHTML = '<div class="shp-weight-head">' + (over
        ? '<span role="alert"><img src="' + S.ROOT + 'img/shop/pack.webp" alt="">&#9888; Over carry limit by ' + (Math.round((after - cap) * 10) / 10) + ' lb</span>'
        : '<span><img src="' + S.ROOT + 'img/shop/pack.webp" alt="">Weight After Purchase</span><span><b>' + after + '</b> / ' + cap + ' lb</span>') + '</div>'
      + '<div class="shp-bar" role="img" aria-label="Weight now ' + now + ' lb, adding ' + add + ' lb, limit ' + cap + ' lb"><i class="shp-bar-now"></i><i class="shp-bar-add"></i></div>'
      + '<div class="shp-legend"><span><i class="shp-bar-now"></i>Currently ' + now + ' lb</span><span><i class="shp-bar-add"></i>Added ' + add + ' lb</span></div>';
    w.querySelector('.shp-bar .shp-bar-now').style.width = (now / span * 100) + '%';
    w.querySelector('.shp-bar .shp-bar-add').style.width = (add / span * 100) + '%';
    fit(c);
  }
  function paintPlayers(c) {
    var pc = buyer(c);
    c.root.querySelector('.shp-who').innerHTML = c.d.pcs.map(function (p) {
      var w = S.carried(c.d.inv[p.id], c.items), cap = S.capacity(p), on = pc && pc.id === p.id;
      return '<button type="button" class="shp-pc' + (on ? ' sel' : pc ? ' dim' : '') + (w > cap ? ' over' : '') + '" data-act="buyer" data-id="' + esc(p.id) + '" aria-pressed="' + !!on + '">'
        + (c.d.photo[p.id] ? '<img src="' + esc(c.d.photo[p.id]) + '" alt="">' : '<span class="shp-nopic">' + esc(p.name.charAt(0)) + '</span>')
        + '<span class="shp-pc-info"><b>' + esc(first(p)) + '</b>' + S.coins(c.d.gold[p.id] || 0, 15)
        + '<span class="shp-pc-weight">' + w + ' / ' + cap + ' lb</span><span class="shp-mini-bar"><i data-w="' + Math.min(100, w / cap * 100) + '"></i></span></span></button>';
    }).join('');
    c.root.querySelectorAll('.shp-mini-bar i').forEach(function (i) { i.style.width = i.getAttribute('data-w') + '%'; });
    var title = c.root.querySelector('.shp-pack-title'), q = c.root.querySelector('.shp-pq'), box = c.root.querySelector('.shp-pack');
    title.textContent = pc ? first(pc) + '\u2019s pack' : 'Pick who is buying or selling';
    q.hidden = !pc;
    if (!pc) { box.innerHTML = ''; return; }
    q.placeholder = 'Search ' + first(pc) + '\u2019s pack';
    if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    var find = (c.st.pq || '').toLowerCase();
    var list = (c.d.inv[pc.id] || []).filter(function (r) { return !r.equipped_slot && (r.quantity || 0) > 0 && invName(c, r).toLowerCase().indexOf(find) >= 0; });
    box.innerHTML = list.length ? list.map(function (r) {
      var item = c.items[r.item_id], name = invName(c, r), price = sellDefault(item), open = c.sell && c.sell.id === r.id;
      var short = open ? false : price > c.d.purse;
      var row = '<div class="shp-packrow" data-tip-key="inv:' + esc(r.id) + '">'
        + '<span class="shp-packpic">' + (item && item.image ? '<img loading="lazy" decoding="async" src="' + esc(S.thumb(item.image)) + '" alt="">' : '<span class="shp-nopic">' + esc(name.charAt(0)) + '</span>')
          + (r.quantity > 1 ? '<span class="shp-qty-badge" aria-label="Has ' + r.quantity + '">&#215;' + r.quantity + '</span>' : '') + '</span>'
        + '<span class="shp-packname"><b>' + esc(name) + '</b>' + S.coins(price, 14) + '</span>'
        + (short ? '<button type="button" class="shp-short" disabled aria-label="The shop cannot pay for ' + esc(name) + '">Shop short</button>'
          : '<button type="button" class="shp-gold" data-act="sellopen" data-id="' + esc(r.id) + '" aria-expanded="' + !!open + '">Sell</button>')
        + '</div>';
      if (!open) return row;
      var s = c.sell, total = S.join(s.price) * s.n, cant = total > c.d.purse;
      return row + '<div class="shp-sellbox"><div class="shp-sellline">'
          + '<span class="shp-stepper"><button type="button" class="shp-gold" data-act="sless" aria-label="One fewer">&#8722;</button><b>' + s.n + '</b><button type="button" class="shp-gold" data-act="smore" aria-label="One more">+</button></span><span>of ' + r.quantity + ', price each</span></div>'
        + '<div class="shp-inputs">' + moneyInputs(s.price, 'sell', 'Sell price each') + '</div>'
        + '<div class="shp-sellline"><button type="button" class="shp-gold shp-sellgo" data-act="sell"' + (cant || c.busy ? ' disabled' : '') + '>' + (c.busy ? 'Working\u2026' : cant ? 'Shop short' : 'Sell for ' + S.coinText(total)) + '</button><button type="button" class="shp-link" data-act="sellclose">Cancel</button></div></div>';
    }).join('') : '<div class="shp-empty">' + (find ? 'Nothing matches. <button type="button" class="shp-link" data-act="clearpq">Clear search</button>' : 'Nothing unequipped to sell.') + '</div>';
  }

  // ── Trades ──
  function after(c, pc, d) {
    if (window.sccSyncGoldCaches) window.sccSyncGoldCaches(pc.id, d.gold_cp);
    if (window.sccShopRefreshPlayerCaches) window.sccShopRefreshPlayerCaches(pc.id);
  }
  function trade(c, fn, args, done) {
    if (c.busy) return;
    c.busy = true; paintDeal(c); paintPlayers(c);
    S.rpc(fn, args).then(function (d) {
      c.busy = false; done(d);
      return refresh(c, true);
    }, function (e) {
      c.busy = false;
      toast('Nothing changed: ' + why(e), 'error');
      return refresh(c, true);
    }).catch(function (e) { c.busy = false; console.error('shop', e); });
  }
  function buy(c) {
    var r = selected(c), pc = buyer(c);
    if (locked() || !r || !pc) return;
    var u = unit(c, r), n = isMount(r) ? 1 : c.n;
    if (u == null || r.q === 0) return;
    var haggled = r.cp != null && u !== r.cp, session = window.SCC_SESSION ? window.SCC_SESSION.session_number : null;
    var note = 'Bought at ' + c.meta.seller + (haggled ? ' for ' + S.coinText(u) + (n > 1 ? ' each' : '') + ' after haggling' : '') + (session != null ? ' (Session ' + session + ')' : '');
    var fn = isMount(r) ? 'shop_trade_buy_mount' : 'shop_trade_buy';
    var args = isMount(r) ? { p_stock_id: r.id, p_character: pc.id, p_unit_cp: u, p_note: note, p_session: session }
      : { p_stock_id: r.id, p_character: pc.id, p_qty: n, p_unit_cp: u, p_note: note };
    trade(c, fn, args, function (d) {
      toast(first(pc) + ' bought ' + (n > 1 ? n + ' \u00d7 ' : '') + r.name + ' for ' + S.coinText(d.total_cp) + (isMount(r) ? ' (now a companion)' : '') + '. Gold left: ' + S.coinText(d.gold_cp), 'success');
      c.n = 1; c.hag = null;
      after(c, pc, d);
      if (isMount(r)) {
        if (d.entry_id) S.select('world_characters?select=*&id=eq.' + encodeURIComponent(d.entry_id)).then(function (x) { if (x[0]) { if (Array.isArray(window.CHARACTERS)) window.CHARACTERS.push(x[0]); else window.CHARACTERS = [x[0]]; } });
        if (window.sccFgRefreshAttachmentsCache) window.sccFgRefreshAttachmentsCache();
      }
    });
  }
  function sell(c) {
    var pc = buyer(c), s = c.sell;
    if (locked() || !pc || !s) return;
    var r = (c.d.inv[pc.id] || []).filter(function (x) { return x.id === s.id; })[0];
    if (!r) return;
    var name = invName(c, r), n = s.n, price = S.join(s.price);
    trade(c, 'shop_trade_sell', { p_inv_id: r.id, p_character: pc.id, p_qty: n, p_unit_cp: price, p_entity_collection: c.collection, p_entity_id: c.id }, function (d) {
      toast(first(pc) + ' sold ' + (n > 1 ? n + ' \u00d7 ' : '') + name + ' for ' + S.coinText(d.total_cp) + '. Gold now: ' + S.coinText(d.gold_cp), 'success');
      c.sell = null;
      after(c, pc, d);
    });
  }

  // ── Editing the shop ──
  function save(c, promise, okText) {
    promise.then(function () { if (okText) toast(okText, 'success'); }, function () { toast('Save failed', 'error'); }).then(function () { return refresh(c, true); });
  }
  function stockWrite(c, id, patch) { save(c, S.write('PATCH', 'vendor_stock?id=eq.' + encodeURIComponent(id), patch)); }
  function changed(c, el) {
    var kind = el.getAttribute('data-in');
    if (!kind) return;
    var wrap = el.closest('.shp-purse-edit, .shp-editrow');
    var coinsNow = function () { var a = [0, 0, 0]; wrap.querySelectorAll('[data-in="' + kind + '"]').forEach(function (i) { a[+i.getAttribute('data-i')] = Math.max(0, parseInt(i.value, 10) || 0); }); return a; };
    if (kind === 'purse') {
      if (locked()) return;
      save(c, S.write('POST', 'shop_purse?on_conflict=entity_collection,entity_id', { entity_collection: c.collection, entity_id: c.id, money_cp: S.join(coinsNow()) }, 'resolution=merge-duplicates,return=representation'));
    } else if (kind === 'price' || kind === 'stock') {
      var r = selected(c);
      if (locked() || !r) return;
      if (kind === 'stock') { stockWrite(c, r.id, { quantity: el.value === '' ? null : Math.max(0, parseInt(el.value, 10) || 0) }); return; }
      var cp = S.join(coinsNow()), cat = r.item.cost_gp != null ? Math.round(r.item.cost_gp * 100) : null;
      if (cp !== r.cp) { c.hag = null; stockWrite(c, r.id, { price_gp_override: cat != null && cp === cat ? null : cp / 100 }); }
    }
  }
  function typed(c, el) {
    var kind = el.getAttribute('data-in');
    if (el.classList.contains('shp-q')) { c.st.q = el.value; paintShop(c); paintSelected(c); }
    else if (el.classList.contains('shp-pq')) { c.st.pq = el.value; paintPlayers(c); }
    else if (el.classList.contains('shp-add-q')) addResults(c, el.value);
    else if (kind === 'hag') {
      var a = [0, 0, 0];
      el.closest('.shp-haggle-row').querySelectorAll('input').forEach(function (i) { a[+i.getAttribute('data-i')] = Math.min(99999, Math.max(0, parseInt(i.value, 10) || 0)); });
      c.hag = a; paintDeal(c);
    } else if (kind === 'sell') {
      c.sell.price[+el.getAttribute('data-i')] = Math.min(99999, Math.max(0, parseInt(el.value, 10) || 0));
      var btn = c.root.querySelector('.shp-sellgo'), total = S.join(c.sell.price) * c.sell.n, cant = total > c.d.purse;
      btn.disabled = cant || c.busy; btn.textContent = cant ? 'Shop short' : 'Sell for ' + S.coinText(total);
    }
  }
  function addResults(c, q) {
    var out = c.root.querySelector('.shp-add-results');
    var all = c.allItems || [];
    q = String(q || '').toLowerCase();
    var have = {}; c.d.stock.forEach(function (s) { have[s.item_id] = 1; });
    var hits = all.filter(function (i) { return !have[i.id] && i.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 40);
    out.innerHTML = hits.length ? hits.map(function (i) { return '<button type="button" data-act="additem" data-id="' + esc(i.id) + '"><span>' + esc(i.name) + '</span><span class="shp-muted">' + esc(S.group(i.category)) + '</span></button>'; }).join('') : '<div class="shp-empty">No item matches.</div>';
  }

  // ── Show to players ──
  function popover(c) {
    var pop = c.root.querySelector('.shp-pop');
    if (!pop.hidden) { pop.hidden = true; return; }
    pop.innerHTML = '<b>Show this shop on</b><p>It opens on their open sheet in a few seconds. They can browse, not buy.</p>'
      + c.d.pcs.map(function (p) { return '<label><input type="checkbox" value="' + esc(p.id) + '" checked>' + (c.d.photo[p.id] ? '<img src="' + esc(c.d.photo[p.id]) + '" alt="">' : '') + esc(first(p)) + '</label>'; }).join('')
      + '<button type="button" class="shp-gold" data-act="shownow">Show now</button>';
    pop.hidden = false;
  }
  function uuid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); }); }
  function showTo(c, players) {
    var body = players.length ? { show_id: uuid(), entity_collection: c.collection, entity_id: c.id, players: players, updated_at: new Date().toISOString() }
      : { show_id: null, entity_collection: null, entity_id: null, players: [], updated_at: new Date().toISOString() };
    save(c, S.write('PATCH', 'shop_show?id=eq.1', body), players.length ? 'Shop sent to ' + players.length + (players.length === 1 ? ' sheet' : ' sheets') : 'Closed the shop on their sheets');
  }

  // ── Events ──
  function click(c, e) {
    var b = e.target.closest('[data-act]');
    var pop = c.root.querySelector('.shp-pop');
    if (!pop.hidden && !e.target.closest('.shp-pop') && !(b && b.getAttribute('data-act') === 'show')) pop.hidden = true;
    if (!b || b.disabled || !c.d) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    if (document.activeElement && document.activeElement.tagName === 'INPUT' && c.root.contains(document.activeElement)) document.activeElement.blur();
    if (act === 'close') { if (window.sccCloseLookup) window.sccCloseLookup(); }
    else if (act === 'cat') { c.st.cat = b.getAttribute('data-cat'); paintShop(c); paintSelected(c); }
    else if (act === 'clearq') { c.st.q = ''; c.st.cat = 'All'; c.root.querySelector('.shp-q').value = ''; paintShop(c); paintSelected(c); }
    else if (act === 'clearpq') { c.st.pq = ''; c.root.querySelector('.shp-pq').value = ''; paintPlayers(c); }
    else if (act === 'pick') { if (SEL[key(c)] !== id) { c.hag = null; c.n = 1; } SEL[key(c)] = id; paintShop(c); paintSelected(c); }
    else if (act === 'buyer') { BUYER[key(c)] = id; c.sell = null; c.st.pq = ''; c.root.querySelector('.shp-pq').value = ''; paintPlayers(c); paintSelected(c); }
    else if (act === 'less') { c.n = Math.max(1, c.n - 1); paintDeal(c); }
    else if (act === 'more') { var r = selected(c); c.n = r.q == null ? Math.min(999, c.n + 1) : Math.max(1, Math.min(r.q, c.n + 1)); paintDeal(c); }
    else if (act === 'buy') buy(c);
    else if (act === 'sellopen') {
      if (c.sell && c.sell.id === id) c.sell = null;
      else {
        var row = (c.d.inv[buyer(c).id] || []).filter(function (x) { return x.id === id; })[0];
        c.sell = { id: id, n: 1, price: S.split(sellDefault(c.items[row.item_id])) };
      }
      paintPlayers(c);
      // Bring the price box into view inside the pack only (never scroll the whole panel).
      var sb = c.root.querySelector('.shp-sellbox'), pack = c.root.querySelector('.shp-pack');
      if (sb) pack.scrollTop += Math.max(0, sb.getBoundingClientRect().bottom - pack.getBoundingClientRect().bottom);
    }
    else if (act === 'sellclose') { c.sell = null; paintPlayers(c); }
    else if (act === 'sless') { c.sell.n = Math.max(1, c.sell.n - 1); paintPlayers(c); }
    else if (act === 'smore') { var rr = (c.d.inv[buyer(c).id] || []).filter(function (x) { return x.id === c.sell.id; })[0]; c.sell.n = Math.min(rr.quantity || 1, c.sell.n + 1); paintPlayers(c); }
    else if (act === 'sell') sell(c);
    else if (act === 'edit') { c.edit = !c.edit; paintShop(c); paintSelected(c); }
    else if (act === 'remove') { var x = selected(c); if (!locked() && x) { delete SEL[key(c)]; save(c, S.write('DELETE', 'vendor_stock?id=eq.' + encodeURIComponent(x.id)), 'Removed from shop stock'); } }
    else if (act === 'addopen') {
      var find = c.root.querySelector('.shp-add-find');
      find.hidden = !find.hidden;
      if (find.hidden) return;
      find.querySelector('input').focus();
      (c.allItems ? Promise.resolve() : S.select('items?select=id,name,category&order=name.asc').then(function (all) { c.allItems = all; })).then(function () { addResults(c, find.querySelector('input').value); });
    }
    else if (act === 'additem') {
      if (locked()) return;
      c.root.querySelector('.shp-add-find').hidden = true;
      c.root.querySelector('.shp-add-q').value = '';
      save(c, S.write('POST', 'vendor_stock', { entity_collection: c.collection, entity_id: c.id, item_id: id, sort_order: c.d.stock.length }).then(function (made) { if (made && made[0]) { SEL[key(c)] = made[0].id; c.hag = null; c.n = 1; c.st.q = ''; c.st.cat = 'All'; c.root.querySelector('.shp-q').value = ''; } }), 'Added to shop stock');
    }
    else if (act === 'show') popover(c);
    else if (act === 'shownow') { if (locked()) return; var ids = Array.prototype.map.call(pop.querySelectorAll('input:checked'), function (i) { return i.value; }); pop.hidden = true; if (ids.length) showTo(c, ids); }
    else if (act === 'unshow') showTo(c, []);
  }

  function info(k) {
    var c = cur;
    if (!c || !c.d) return null;
    var p = k.split(':'), kind = p[0], id = k.slice(kind.length + 1);
    if (kind === 'stock') {
      var r = rows(c).filter(function (x) { return x.id === id; })[0];
      return r && { name: r.name, summary: r.item.summary, type: r.group, weight: S.weightText(r.item.weight_lb), priceLabel: 'Price', cp: r.cp, countLabel: 'Stock', count: S.stockState(r.q).long };
    }
    var pc = buyer(c), row = pc && (c.d.inv[pc.id] || []).filter(function (x) { return x.id === id; })[0];
    if (!row) return null;
    var item = c.items[row.item_id] || {};
    return { name: invName(c, row), summary: item.summary, type: S.group(item.category), weight: S.weightText(row.item_id ? item.weight_lb : row.weight_lb), priceLabel: 'Sells for', cp: sellDefault(item), countLabel: 'Has', count: String(row.quantity) };
  }

  function unmount() {
    if (!cur) return;
    clearInterval(cur.timer);
    if (tipper) tipper.hide();
    cur.root.remove();
    cur = null;
  }
  // meta: { name, place, image, seller }
  function mount(parent, collection, id, meta) {
    unmount();
    var root = document.createElement('div');
    root.className = 'shp shp-dm';
    parent.insertBefore(root, parent.firstChild);
    var c = cur = { root: root, collection: collection, id: id, meta: meta, items: {}, st: { q: '', cat: 'All', sort: S.SORTS[0], pq: '' }, n: 1, hag: null, sell: null, edit: false, busy: false, seq: 0, sig: '', d: null };
    shell(c);
    if (!tipper) tipper = S.tooltip(document.getElementById('scc-lookup-panel') || document.body, info);
    root.addEventListener('click', function (e) { click(c, e); });
    root.addEventListener('input', function (e) { if (c.d) typed(c, e.target); });
    root.addEventListener('change', function (e) {
      if (!c.d) return;
      if (e.target.classList.contains('shp-sort')) { c.st.sort = e.target.value; paintShop(c); paintSelected(c); }
      else changed(c, e.target);
    });
    refresh(c, true).catch(function (e) { console.error('shop', e); if (cur === c) root.querySelector('.shp-list').innerHTML = '<div class="shp-empty">Could not load the shop. Close and open it again.</div>'; });
    // Gold, packs and stock can change elsewhere (loot, another screen): look again every few seconds.
    c.timer = setInterval(function () {
      if (!root.isConnected) { clearInterval(c.timer); return; }
      var a = document.activeElement;
      if (document.hidden || c.busy || (a && root.contains(a) && a.tagName === 'INPUT' && a.getAttribute('data-in'))) return;
      refresh(c).catch(function () {});
    }, 5000);
  }

  window.ShopDM = { mount: mount, unmount: unmount };
})();
