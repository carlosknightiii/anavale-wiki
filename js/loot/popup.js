/* The player's "Battle spoils" pop-up on the character sheet. It appears when the DM's fight ends,
   shows what everyone has taken as they take it, and closes when the DM finishes. */
(function () {
  'use strict';
  if (!window.LootApi || !window.DC) return;
  var me = null, row = null, faces = {}, host = null, mountEl = null, tpl = null, css = '';
  var mini = false, tip = null, tipUp = false, doc = null, doneOpen = false, tipTimer = null, queue = Promise.resolve(), stopped = false, busy = false;

  function ch() { return window.R6D && window.R6D.ch; }
  function left(id) {
    var it = row.items.filter(function (x) { return x.id === id; })[0];
    var got = row.claims[id] || {};
    return it.qty - Object.keys(got).reduce(function (n, k) { return n + got[k]; }, 0);
  }
  function coinText(cp) {
    return [[Math.floor(cp / 100), 'gp'], [Math.floor(cp % 100 / 10), 'sp'], [cp % 10, 'cp']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1]; }).join(', ');
  }
  function say(text) {
    var el = document.createElement('div');
    el.setAttribute('role', 'alert');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:9500;max-width:90vw;padding:10px 16px;border-radius:12px;background:#d62b2b;color:#fff;font:700 14px Roboto,sans-serif';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4000);
  }
  function apply(next) {
    if (!row || !next || next.id !== row.id) return;
    row = next;
    if (row.status !== 'open') finish();
    else paint();
  }
  // One change at a time, in the order tapped.
  function act(run) {
    queue = queue.then(function () { busy = true; return run().then(apply); }).catch(function (e) {
      console.error('loot', e);
      say('That did not save. Tap it again.');
    }).then(function () { busy = false; });
  }

  function vals() {
    if (!row) return { sending: false, miniOn: false, docOpen: false, doneOpen: doneOpen, doneOk: ok };
    var pv = me.id, n = row.players.length;
    var pool = row.items.map(function (i) {
      var got = row.claims[i.id] || {}, free = left(i.id), mine = got[pv] || 0, q = i.qty, each = Math.floor(free / n);
      var takers = Object.keys(got).filter(function (p) { return p !== pv && got[p]; }).map(function (p) {
        var f = faces[p] || { name: 'Someone', img: '' };
        return { img: f.img, label: f.name + (q > 1 ? ' took ' + got[p] : ' took it') };
      });
      var add = function (d) { act(function () { return window.LootApi.claim(row.id, pv, i.id, d); }); };
      return {
        n: i.name, img: i.img || '', info: i.note || '', more: i.text ? 'Press Read for the full text.' : (i.more || ''), isDoc: !!i.text,
        status: q > 1 ? (free ? free + ' of ' + q + ' still free' : 'None left') : '', showStatus: q > 1, statusC: free ? '#4ade80' : '#9aa5c2', takers: takers,
        bd: mine ? '#4ade80' : '#1a2236', single: q === 1 && (mine > 0 || free > 0), multi: q > 1 && (free > 0 || mine > 0), big: q > 5 && free > 0,
        allText: takers.length ? 'Take ' + free : 'Take All', allLabel: 'Take all that is left, ' + i.name, all: function () { add(free); },
        tword: mine ? '\u2713 Yours' : 'Take', tbg: mine ? '#10261a' : '#f0b429', tfg: mine ? '#4ade80' : '#0a0a0f', tbd: mine ? '#4ade80' : '#f0b429',
        toggleLabel: (mine ? 'Put back ' : 'Take ') + i.name, toggle: function () { add(mine ? -mine : 1); },
        count: String(mine), countC: mine ? '#4ade80' : '#9aa5c2', moreOp: free > 0 ? 1 : 0.35, lessOp: mine ? 1 : 0.35, takeLabel: 'One more ' + i.name, lessLabel: 'Put back one ' + i.name,
        take: function () { if (free > 0) add(1); }, less: function () { if (mine) add(-1); },
        canShare: n > 1 && each > 0, shareLabel: 'Share ' + i.name + ' equally', share: function () { act(function () { return window.LootApi.share(row.id, i.id); }); },
        openDoc: function () { clearTimeout(tipTimer); doc = i.id; tip = null; paint(); }, readLabel: 'Read ' + i.name,
        tip: tip === i.id, tipPos: tipUp ? 'bottom:100%' : 'top:100%',
        tap: function () { tip = tip === i.id ? null : i.id; paint(); },
        enter: function (e) {
          var b = e.currentTarget, sc = b.closest('.loot-scroll').getBoundingClientRect(), up = b.getBoundingClientRect().top - sc.top > sc.height / 2;
          clearTimeout(tipTimer);
          tipTimer = setTimeout(function () { tip = i.id; tipUp = up; paint(); }, 600);
        },
        leave: function () { clearTimeout(tipTimer); if (tip !== null) { tip = null; paint(); } }
      };
    });
    var open = row.items.filter(function (i) { return left(i.id) > 0; }).length;
    var ready = !!row.ready[me.id];
    var reading = doc && row.items.filter(function (i) { return i.id === doc; })[0];
    return {
      sending: !mini, miniOn: mini, mini: function () { mini = true; tip = null; paint(); }, maxi: function () { mini = false; paint(); },
      pool: pool, poolCount: row.items.length, lootFree: open, pvName: me.short, pvSplit: row.coin_each_cp > 0, coinParts: coinText(row.coin_each_cp).split(', ').filter(Boolean).map(function (t) { return { n: t, c: { gp: '#f0b429', sp: '#cfd6e4', cp: '#d08a53' }[t.split(' ')[1]] }; }),
      scrollMore: function (e) { var s = e.currentTarget.previousElementSibling; s.scrollBy({ top: 360, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
      notReady: !ready, isReady: ready, toggleReady: function () { act(function () { return window.LootApi.ready(row.id, me.id, !ready); }); },
      docOpen: !!reading, docName: reading ? reading.name : '', docText: reading ? reading.text : '', closeDoc: function () { doc = null; paint(); },
      doneOpen: false, doneOk: ok
    };
  }
  function ok() { doneOpen = false; paint(); }

  function paint() {
    if (!tpl) return;
    if (!mountEl) {
      mountEl = document.createElement('div');
      mountEl.id = 'anv-loot';
      var style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
      document.body.appendChild(mountEl);
      var inner = document.createElement('div');
      mountEl.appendChild(inner);
      window.__lootVals = vals;
      host = new window.DC.Host(inner, { tpl: tpl, script: 'var Component=function(){this.state={};this.renderVals=function(){return window.__lootVals()}};' }, {}, {});
    } else host.schedule();
  }

  function finish() {
    var was = row;
    row = null; doc = null; tip = null; mini = false;
    if (was.status === 'final') {
      doneOpen = true;
      if (window.R6refresh) window.R6refresh().catch(function (e) { console.error(e); });
    }
    paint();
  }

  function loadFaces(players) {
    var list = players.map(encodeURIComponent).join(',');
    return Promise.all([
      window.LootApi.select('player_characters?select=id,name&id=in.(' + list + ')'),
      window.LootApi.select('character_photo?select=*&character_id=in.(' + list + ')')
    ]).then(function (r) {
      r[0].forEach(function (p) { faces[p.id] = { name: String(p.name).split(' ')[0], img: '' }; });
      r[1].forEach(function (p) { if (faces[p.character_id] && p.storage_path) faces[p.character_id].img = window.LootApi.photoUrl(p.storage_path); });
    });
  }

  function loadTemplate() {
    if (tpl) return Promise.resolve();
    return fetch(window.R6ROOT + 'js/loot/popup.tpl.html?v=4').then(function (r) { if (!r.ok) throw new Error('template'); return r.text(); }).then(function (html) {
      var parsed = new DOMParser().parseFromString(html, 'text/html');
      var xdc = parsed.querySelector('x-dc'), helmet = xdc.querySelector('helmet');
      css = helmet.querySelector('style').textContent;
      helmet.remove();
      // Picture addresses in the template are relative to the site root; the sheet lives one folder down.
      xdc.querySelectorAll('img[src^="img/"]').forEach(function (img) { img.setAttribute('src', window.R6ROOT + img.getAttribute('src')); });
      tpl = xdc;
    });
  }

  function poll() {
    if (stopped) return;
    var wait = row ? 2000 : 6000;
    var again = function () { setTimeout(poll, wait); };
    if (!ch() || document.hidden || busy) { setTimeout(poll, ch() ? wait : 500); return; }
    if (!me) me = { id: ch().id, short: String(ch().name).split(' ')[0] };
    var job = row
      ? window.LootApi.get(row.id).then(function (r) { if (r && !busy) apply(r); })
      : window.LootApi.openFor(me.id).then(function (r) {
          if (!r) return;
          return Promise.all([loadTemplate(), loadFaces(r.players)]).then(function () { row = r; doneOpen = false; mini = false; paint(); });
        });
    job.then(again, function (e) {
      // No loot table yet: stop asking.
      if (e && (e.status === 404 || e.code === 'PGRST205' || e.code === '42P01')) { stopped = true; return; }
      console.error('loot', e);
      again();
    });
  }
  document.addEventListener('click', function (e) { if (tip !== null && !e.target.closest('#anv-loot button')) { tip = null; paint(); } });
  setTimeout(poll, 1500);
})();
