/* The players' shop pop-up on the character sheet. The DM presses "Show to players"
   (table shop_show) and it appears on the open sheet. Browse only: nothing here writes. */
(function () {
  'use strict';
  var S = window.AnvShop;
  if (!S) return;
  var esc = S.esc;
  var show = null;   // the row of shop_show that applies to this sheet
  var data = null;   // { place, keeper, town, stock, items, gold, inv }
  var root = null, tipper = null, st = { q: '', cat: 'All', sort: S.SORTS[0] };
  var mini = false, confirming = false, picked = null, sig = '', loading = false;

  function ch() { return window.R6D && window.R6D.ch; }
  function storeKey() { return 'anvshop:' + ch().id; }
  function saved() { try { return JSON.parse(localStorage.getItem(storeKey())) || {}; } catch (e) { return {}; } }
  function remember(o) { try { localStorage.setItem(storeKey(), JSON.stringify(o)); } catch (e) { /* private mode */ } }

  function css() {
    if (document.getElementById('anv-shop-css')) return Promise.resolve();
    var files = ['css/tokens.css?v=20261231sh', 'css/shop.css?v=20261231pc'];
    return Promise.all(files.map(function (f, i) {
      return new Promise(function (done) {
        var l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = S.ROOT + f;
        if (i === 1) l.id = 'anv-shop-css';
        l.onload = l.onerror = done;
        document.head.appendChild(l);
      });
    }));
  }

  function load() {
    var col = show.entity_collection, id = show.entity_id, me = ch().id;
    var table = col === 'organizations' ? 'organizations' : 'pois';
    return Promise.all([
      S.select('vendor_stock?select=id,item_id,quantity,price_gp_override,sort_order&entity_collection=eq.' + col + '&entity_id=eq.' + encodeURIComponent(id) + '&order=sort_order.asc'),
      data ? Promise.resolve([data.place]) : S.select(table + '?select=id,name,image,tags&id=eq.' + encodeURIComponent(id)),
      S.select('character_sheet?select=gold_cp&character_id=eq.' + encodeURIComponent(me)),
      S.select('inventory?select=item_id,quantity,weight_lb&character_id=eq.' + encodeURIComponent(me))
    ]).then(function (r) {
      var d = { stock: r[0], place: r[1][0] || { id: id, name: 'The shop', tags: [] }, gold: r[2][0] ? r[2][0].gold_cp || 0 : 0, inv: r[3], items: data ? data.items : {}, keeper: data && data.keeper, town: data && data.town };
      var need = {};
      d.stock.forEach(function (s) { need[s.item_id] = 1; });
      d.inv.forEach(function (i) { if (i.item_id) need[i.item_id] = 1; });
      var missing = Object.keys(need).filter(function (k) { return !d.items[k]; });
      var jobs = [missing.length ? S.select('items?select=' + S.ITEM_COLS + '&id=' + S.inList(missing)).then(function (x) { x.forEach(function (i) { d.items[i.id] = i; }); }) : null];
      var tags = d.place.tags || [];
      if (!data && tags.length) {
        jobs.push(S.select('world_characters?select=id,name,image&player_facing=eq.true&id=' + S.inList(tags)).then(function (x) { d.keeper = x[0]; }));
        jobs.push(S.select('cities?select=id,name&player_facing=eq.true&id=' + S.inList(tags)).then(function (x) { d.town = x[0]; }));
      }
      return Promise.all(jobs).then(function () { return d; });
    });
  }

  function rows() {
    return data.stock.map(function (s) {
      var i = data.items[s.item_id] || { name: s.item_id };
      return { id: s.id, item: i, name: i.name, image: i.image, group: S.group(i.category), cp: S.listCp(s, i), q: s.quantity };
    });
  }
  function info(k) {
    var id = k.slice(k.indexOf(':') + 1);
    var r = data && rows().filter(function (x) { return x.id === id; })[0];
    return r && { name: r.name, summary: r.item.summary, type: r.group, weight: S.weightText(r.item.weight_lb), priceLabel: 'Price', cp: r.cp, countLabel: 'Stock', count: S.stockState(r.q).long };
  }

  function close() {
    if (tipper) tipper.hide();
    if (root) { root.remove(); root = null; }
    data = null; picked = null; confirming = false; mini = false; sig = '';
    st = { q: '', cat: 'All', sort: S.SORTS[0] };
  }

  function shell() {
    root = document.createElement('div');
    root.id = 'anv-shop';
    root.className = 'shp shp-pl';
    root.innerHTML = '<div class="shp-back"><div class="shp-window" role="dialog" aria-modal="true" aria-label="Shop">'
        + '<div class="shp-banner"></div>'
        + '<div class="shp-window-body">'
          + '<div class="shp-controls"><input type="search" class="shp-input shp-q" placeholder="Search this shop" aria-label="Search this shop">'
            + '<select class="shp-input shp-sort" aria-label="Sort by">' + S.SORTS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>'
          + '<div class="shp-pills"></div>'
          + '<div class="shp-wood shp-scroll"><div class="shp-list"></div></div>'
          + '<div class="shp-detail-slot"></div>'
        + '</div>'
        + '<div class="shp-foot"></div>'
      + '</div></div>'
      + '<button type="button" class="shp-fab" data-act="restore" hidden></button>'
      + '<div class="shp-confirm" hidden><div role="alertdialog" aria-modal="true" aria-label="Close the shop?"><h3>Close the shop?</h3><p>You will not see it again until your DM shows it to you.</p>'
        + '<div class="shp-row"><button type="button" class="shp-gold" data-act="keep">Keep looking</button><button type="button" class="shp-gold" data-act="closefor">Close shop</button></div></div></div>';
    document.body.appendChild(root);
    tipper = S.tooltip(root, info);
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'min' || a === 'restore') { mini = a === 'min'; remember({ id: show.show_id, mini: mini }); paintFrame(); }
      else if (a === 'close') { confirming = true; paintFrame(); root.querySelector('[data-act=keep]').focus(); }
      else if (a === 'keep') { confirming = false; paintFrame(); }
      else if (a === 'closefor') { remember({ id: show.show_id, closed: true }); close(); }
      else if (a === 'cat') { st.cat = b.getAttribute('data-cat'); paint(); }
      else if (a === 'clearq') { st.q = ''; st.cat = 'All'; root.querySelector('.shp-q').value = ''; paint(); }
      else if (a === 'pick') {
        // Phones have no hover, so a tap opens the details.
        if (!window.matchMedia('(hover: hover)').matches || window.innerWidth <= 600) { picked = b.getAttribute('data-id'); paint(); }
      }
      else if (a === 'shut') { picked = null; paint(); }
    });
    root.addEventListener('input', function (e) { if (e.target.classList.contains('shp-q')) { st.q = e.target.value; paint(); } });
    root.addEventListener('change', function (e) { if (e.target.classList.contains('shp-sort')) { st.sort = e.target.value; paint(); } });
  }

  function paintFrame() {
    root.querySelector('.shp-back').hidden = mini;
    root.querySelector('.shp-fab').hidden = !mini;
    root.querySelector('.shp-confirm').hidden = !confirming;
    if (tipper) tipper.hide();
  }
  function paint() {
    var all = rows(), list = S.filterSort(all, st);
    var p = data.place, k = data.keeper;
    var sub = [k && k.name, data.town && data.town.name].filter(Boolean).join(' \u00b7 ');
    var banner = root.querySelector('.shp-banner');
    if (banner.getAttribute('data-for') !== p.id) {
      banner.setAttribute('data-for', p.id);
      banner.innerHTML = (p.image ? '<img src="' + esc(p.image) + '" alt="">' : '')
        + '<div class="shp-banner-shade">' + (k && k.image ? '<div class="shp-keeper" role="img" aria-label="' + esc(k.name) + ', shopkeeper"></div>' : '')
          + '<div class="shp-banner-names"><div class="shp-banner-name">' + esc(p.name) + '</div><div class="shp-banner-sub">' + esc(sub) + '</div></div></div>'
        + '<div class="shp-banner-btns"><button type="button" class="shp-gold" data-act="min">&#8211; Minimize</button><button type="button" class="shp-gold" data-act="close">&#10005; Close</button></div>';
      var face = banner.querySelector('.shp-keeper');
      if (face) face.style.backgroundImage = 'url("' + S.thumb(k.image).replace(/"/g, '%22') + '")';
      root.querySelector('.shp-fab').innerHTML = (p.image ? '<img src="' + esc(S.thumb(p.image)) + '" alt="">' : '') + '<b>Shop</b>';
    }
    root.querySelector('.shp-pills').innerHTML = S.pillsHtml(all, st.cat);
    var wood = root.querySelector('.shp-wood'), top = wood.scrollTop;
    root.querySelector('.shp-list').innerHTML = list.length ? S.shelvesHtml(list, picked)
      : '<div class="shp-empty">' + (all.length ? 'Nothing matches. <button type="button" class="shp-link" data-act="clearq">Clear search</button>' : 'The shelves are empty.') + '</div>';
    wood.scrollTop = top;
    var slot = root.querySelector('.shp-detail-slot'), r = picked && all.filter(function (x) { return x.id === picked; })[0];
    slot.innerHTML = r ? '<div class="shp-detail">' + (r.image ? '<img src="' + esc(S.thumb(r.image)) + '" alt="">' : '')
        + '<div class="shp-detail-info"><b>' + esc(r.name) + '</b><span>' + esc(r.item.summary || '') + '</span><span class="shp-muted">' + esc(S.weightText(r.item.weight_lb)) + ' &#183; ' + S.stockState(r.q).text + '</span>' + (r.cp == null ? '' : S.coins(r.cp, 20)) + '</div>'
        + '<button type="button" class="shp-x" data-act="shut" aria-label="Close details">&#10005;</button></div>' : '';

    var me = ch(), weight = S.carried(data.inv, data.items), cap = S.capacity(me), name = String(me.name).split(' ')[0];
    var photo = window.R6D.photoUrl;
    var foot = root.querySelector('.shp-foot');
    foot.innerHTML = '<span>Just looking. Tell your DM what you want.</span>'
      + '<div class="shp-me' + (weight > cap ? ' over' : '') + '">' + (photo ? '<img src="' + esc(window.anvThumb ? anvThumb(photo) : photo) + '" alt="">' : '<span class="shp-nopic">' + esc(name.charAt(0)) + '</span>')
        + '<div class="shp-me-info"><div class="shp-me-line"><b>' + esc(name) + '</b>' + S.coins(data.gold, 16) + '</div>'
        + '<span class="shp-me-weight">Weight ' + weight + ' / ' + cap + ' lb</span>'
        + '<span class="shp-mini-bar" role="img" aria-label="Carrying ' + weight + ' of ' + cap + ' lb"><i></i></span></div></div>';
    foot.querySelector('.shp-mini-bar i').style.width = Math.min(100, weight / cap * 100) + '%';
    paintFrame();
  }

  function check() {
    if (loading || document.hidden || !ch()) return Promise.resolve();
    loading = true;
    return S.select('shop_show?select=show_id,entity_collection,entity_id,players&id=eq.1').then(function (r) {
      var row = r[0], mine = row && row.show_id && (row.players || []).indexOf(ch().id) >= 0;
      var mem = mine ? saved() : {};
      if (!mine || (mem.id === row.show_id && mem.closed)) { close(); show = null; return; }
      if (!show || show.show_id !== row.show_id) { close(); show = row; mini = mem.id === row.show_id && !!mem.mini; }
      return Promise.all([css(), load()]).then(function (x) {
        var next = x[1], s = JSON.stringify([next.stock, next.gold, next.inv]);
        if (root && s === sig) { data = next; return; }
        data = next; sig = s;
        if (!root) shell();
        paint();
      });
    }).then(function () { loading = false; }, function (e) { loading = false; console.error('shop', e); });
  }

  function loop() {
    check().then(function () { setTimeout(loop, ch() ? 4000 : 500); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  setTimeout(loop, 1500);
})();
