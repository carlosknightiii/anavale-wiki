/* Interrogation / persuasion container (box.category === 'interrogation').
   Approved mockup 2026-12-30; checklist in docs/design/interrogation-container.md.

   Block shape:
   { type:'box', category:'interrogation', id (required), label, npc (speaker
     entity {type,id}), need_label, done_label, success_label, group (state
     key shared by every copy of the same interrogation),
     opening:{label,stage,say}, tiers:[{label,short,stage,say}, ...] (one per
     proof needed; the last one is the confession), banners:{crack,break},
     proofs:[{id,label,image:{type,id},ruling,answer:{stage,say},
       check:{title,skill,dc,for,pass,fail}, fail:{stage,say}}],
     questions:[{id,label,image,stage,say}], after_questions:[same] }

   State: a proof with a check is the guide's own 'Check Status' row (the DC
   card's dropdown); a proof without one is the same kind of row written by
   the "Counts as proof" button. Everything else (tab, open row, asked
   questions) is screen-only. */
var SCC_INT = { blocks: {}, state: {} };

var SCC_INT_ICONS = {
  proof: '<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4"></path>',
  ask: '<path d="M4 5h16v11H9l-5 4z"></path>'
};

function sccIntState(dom) {
  return SCC_INT.state[dom] || (SCC_INT.state[dom] = { tab: 'proof', sel: null, asked: {}, fresh: 0, back: false, winQ: null, timers: [] });
}

// The opening line is read once: after any pick it stays hidden (also after a
// reload, and in every copy) until Reset.
function sccIntSeenKey(b) { return 'scc-int-seen-' + (SCC_SESSION ? SCC_SESSION.session_number : '') + '-' + (b.group || b.id); }
function sccIntSeen(b) { try { return !!localStorage.getItem(sccIntSeenKey(b)); } catch (e) { return false; } }
function sccIntSetSeen(b, on) {
  try { if (on) localStorage.setItem(sccIntSeenKey(b), '1'); else localStorage.removeItem(sccIntSeenKey(b)); } catch (e) {}
}

function sccIntProofKey(b, p) {
  if (p.check) return sccFgCheckStatusKey(p.check.title, p.check.skill, String(p.check.dc));
  return sccFgCheckStatusKey('proof', (b.group || b.id) + '|' + p.id, '');
}
function sccIntResult(b, p) {
  var st = sccFgReadStatus('check', sccIntProofKey(b, p), null);
  return st === 'passed' || st === 'failed' ? st : null;
}
function sccIntNeed(b) { return (b.tiers || []).length || 3; }
function sccIntCount(b) {
  return (b.proofs || []).filter(function(p) { return sccIntResult(b, p) === 'passed'; }).length;
}

function sccIntImage(ref) {
  var def = ref && SCC_FG_LINK_TYPES[ref.type];
  var e = def ? def.arr().find(function(x) { return x.id === ref.id; }) : null;
  return e && e.image ? anvThumb(e.image) : '';
}
function sccIntThumb(ref, label) {
  var src = sccIntImage(ref);
  return src ? '<img class="scc-int-img" loading="lazy" decoding="async" src="' + sccEsc(src) + '" alt="">'
    : '<span class="scc-int-img scc-int-img--none">' + sccEsc(String(label || '?').charAt(0)) + '</span>';
}

function sccIntSay(b, line) {
  if (!line || !line.say) return '';
  return sccFgRenderSpokenDialogue({
    type: 'box', category: 'spoken_dialogue', label: line.label || '', speaker: b.npc,
    html: (line.stage ? '<p class="scc-fg-stage-direction">' + line.stage + '</p>' : '') + '<p><em>' + line.say + '</em></p>'
  });
}

function sccIntCheckHtml(p) {
  var c = p.check;
  return sccFgLinkify('<p>\uD83C\uDFB2 <em>' + c.title + '</em> <strong>' + c.skill + ' DC ' + c.dc + '</strong> [for:' + (c['for'] || 'all') + '] </p>'
    + '<p><strong>Pass:</strong> ' + c.pass + '</p><p><strong>Fail:</strong> ' + c.fail + '</p>');
}

function sccFgRenderInterrogationBlock(b) {
  if (!b.id) return '';
  var dom = 'scc-int-' + b.id;
  SCC_INT.blocks[dom] = b;
  var s = sccIntState(dom);
  var tabBtn = function(tab, label) {
    return '<button type="button" class="scc-int-tab" data-tab="' + tab + '" onclick="sccIntTab(this)">'
      + '<svg aria-hidden="true" viewBox="0 0 24 24">' + SCC_INT_ICONS[tab] + '</svg><span>' + label + '</span></button>';
  };
  var html = '<div class="scc-int" id="' + sccEsc(dom) + '" data-int="' + sccEsc(dom) + '">'
    + '<div class="scc-int-head">' + sccIntThumb(b.npc, b.label) + '<div class="scc-int-title">' + sccEsc(b.label || 'Accusation') + '</div>'
      + (SCC_VIEWING_HISTORY ? '' : '<button type="button" class="scc-int-btn scc-int-reset" onclick="sccIntReset(this)">Reset</button>')
      + '<button type="button" class="scc-int-btn scc-int-close" onclick="sccIntClose(this)">Close</button></div>'
    + '<div class="scc-int-main">'
      + '<div class="scc-int-collapse scc-int-open"><div>' + sccIntSay(b, b.opening) + '</div></div>'
      + '<div class="scc-int-collapse scc-int-prompt"><div>What do the players do?</div></div>'
      + '<div class="scc-int-tabs"><span class="scc-int-pill" aria-hidden="true"></span>' + tabBtn('proof', 'Show proof') + tabBtn('ask', 'Ask a question') + '</div>'
      + '<div class="scc-int-list"></div>'
      + '<div class="scc-int-progress"><div class="scc-int-count"></div>'
        + '<div class="scc-int-bar"><span class="scc-int-fill"></span></div>'
        + '<div class="scc-int-tiers">' + (b.tiers || []).map(function(t) { return '<span>' + sccEsc(t.short || t.label) + '</span>'; }).join('') + '</div></div>'
      + '<div class="scc-int-resp"><div class="scc-int-slot" data-slot="check"></div><div class="scc-int-slot" data-slot="say"></div>'
        + '<div class="scc-int-slot" data-slot="dm"></div><div class="scc-int-slot" data-slot="act"></div></div>'
    + '</div>'
    + '<div class="scc-int-win" hidden></div>'
  + '</div>';
  // Paint the current state into the string's own DOM, so a redraw of the
  // surrounding card restores exactly what was on screen.
  var box = document.createElement('div');
  box.innerHTML = html;
  sccIntPaint(box.firstChild, false);
  return box.innerHTML;
}

/* ---------- painting ---------- */

function sccIntSlot(root, name, key, html, animate) {
  var el = root.querySelector('[data-slot="' + name + '"]');
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = html;
  el.classList.remove('scc-int-rise');
  if (animate && html) { void el.offsetWidth; el.classList.add('scc-int-rise'); }
}

function sccIntPaint(root, animate) {
  var dom = root.getAttribute('data-int'), b = SCC_INT.blocks[dom];
  if (!b) return;
  var s = sccIntState(dom), need = sccIntNeed(b), passed = sccIntCount(b);
  var n = Math.min(passed, need), done = n === need;
  if (!done) { s.back = false; s.winQ = null; }
  s.painted = n; // what is on screen, so a change can be told from a repaint
  var asks = done && b.after_questions && b.after_questions.length ? b.after_questions : (b.questions || []);
  var openShown = !s.sel && n === 0 && !sccIntSeen(b);

  root.classList.toggle('is-open', !!s.open);
  root.classList.toggle('is-picked', !openShown);
  root.querySelector('.scc-int-open').classList.toggle('is-gone', !openShown);
  root.querySelector('.scc-int-prompt').classList.toggle('is-gone', !openShown);

  var tabs = root.querySelectorAll('.scc-int-tab');
  Array.prototype.forEach.call(tabs, function(t) { t.classList.toggle('is-on', t.getAttribute('data-tab') === s.tab); });
  root.querySelector('.scc-int-pill').classList.toggle('is-right', s.tab === 'ask');
  tabs[1].querySelector('span').textContent = done ? (b.ask_now_label || 'Ask her now') : 'Ask a question';

  // Rows are rebuilt only when the set changes, so fades and the slide on a
  // tab change stay smooth.
  var list = root.querySelector('.scc-int-list');
  var listKey = s.tab + (s.tab === 'ask' && done ? '-after' : '');
  var items = s.tab === 'proof' ? (b.proofs || []) : asks;
  if (list.dataset.key !== listKey) {
    var slide = !!list.dataset.key && animate;
    list.dataset.key = listKey;
    list.innerHTML = items.map(function(it) {
      var tag = '';
      if (s.tab === 'proof') {
        var c = it.check;
        tag = c ? '<span class="scc-int-tag scc-int-tag--' + sccEsc(sccFgCheckAbility(c.skill, false)) + ' scc-int-tag--' + sccEsc(c.skill.toLowerCase().replace(/[^a-z]+/g, '-')) + '">' + sccEsc(c.skill) + ' DC ' + sccEsc(String(c.dc)) + '</span>'
          : '<span class="scc-int-tag">No roll</span>';
      }
      return '<button type="button" class="scc-int-row" data-id="' + sccEsc(it.id) + '" onclick="sccIntPick(this)">'
        + '<span class="scc-int-thumb">' + sccIntThumb(it.image, it.label) + '<span class="scc-int-mark" aria-hidden="true"></span></span>'
        + '<span class="scc-int-label">' + sccEsc(it.label) + '</span>' + tag + '</button>';
    }).join('');
    list.classList.remove('from-left', 'from-right');
    if (slide) { void list.offsetWidth; list.classList.add(s.tab === 'proof' ? 'from-left' : 'from-right'); }
  }
  Array.prototype.forEach.call(list.children, function(row) {
    var id = row.getAttribute('data-id');
    var p = s.tab === 'proof' ? (b.proofs || []).find(function(x) { return x.id === id; }) : null;
    var res = p ? sccIntResult(b, p) : null;
    var sel = s.sel === id;
    row.classList.toggle('is-sel', sel);
    row.classList.toggle('is-passed', res === 'passed');
    row.classList.toggle('is-failed', res === 'failed');
    row.classList.toggle('is-used', p ? !!res : (!!s.asked[id] && !sel));
    row.setAttribute('aria-pressed', sel ? 'true' : 'false');
    row.querySelector('.scc-int-mark').textContent = res === 'passed' ? '\u2713' : (res === 'failed' ? '\u2717' : '');
  });

  root.querySelector('.scc-int-count').textContent = done ? (b.done_label || 'She has told everything')
    : n + ' of ' + need + ' ' + (b.need_label || 'proofs to break her');
  root.querySelector('.scc-int-fill').style.transform = 'scaleX(' + Math.min(1, n / need) + ')';
  Array.prototype.forEach.call(root.querySelectorAll('.scc-int-tiers span'), function(t, i) { t.classList.toggle('is-on', n > i); });

  // Response area.
  var proof = s.sel && s.tab === 'proof' ? (b.proofs || []).find(function(x) { return x.id === s.sel; }) : null;
  var question = s.sel && s.tab === 'ask' ? asks.find(function(x) { return x.id === s.sel; }) : null;
  var check = '', say = '', dm = '', act = '', checkKey = '', sayKey = '', dmKey = '', actKey = '';
  var crackHtml = function() {
    if (!s.fresh) return '';
    var t = b.tiers[s.fresh - 1], last = s.fresh === need;
    var banner = (b.banners && b.banners[last ? 'break' : 'crack']) || (last ? 'She breaks. Read this next.' : 'She cracks. Read this next.');
    return '<div class="scc-int-banner" role="status">' + sccEsc(banner) + '</div>' + sccIntSay(b, t);
  };
  if (proof) {
    var res = proof.check ? sccIntResult(b, proof) : 'passed';
    if (proof.check) { check = sccIntCheckHtml(proof); checkKey = proof.id; }
    if (res) {
      var line = res === 'failed' ? proof.fail : proof.answer;
      say = sccIntSay(b, line && { stage: line.stage, say: line.say }) + (res === 'passed' && proof.check ? crackHtml() : '');
      sayKey = proof.id + ':' + res + ':' + (res === 'passed' && proof.check ? s.fresh : 0);
    }
    if (proof.ruling) { dm = sccFgRenderBlockRaw({ type: 'box', category: 'dm_only', label: 'How It Counts', html: '<p>' + proof.ruling + '</p>' }); dmKey = proof.id; }
    if (!proof.check && !SCC_VIEWING_HISTORY) {
      var has = sccIntResult(b, proof) === 'passed';
      act = '<button type="button" class="scc-int-btn scc-int-count-btn" onclick="sccIntCountProof(this)">' + (has ? 'Undo this proof' : 'Counts as proof') + '</button>';
      actKey = proof.id + ':' + has;
    }
  } else if (question) {
    say = sccIntSay(b, { stage: question.stage, say: question.say });
    sayKey = 'q:' + question.id;
  } else if (!openShown && (s.tab !== 'ask' || s.fresh)) {
    say = s.fresh ? crackHtml() : (n ? sccIntSay(b, b.tiers[n - 1]) : '');
    sayKey = 'tier:' + n + ':' + s.fresh;
  }
  // The check card is painted once per proof; its own dropdown restyles it.
  sccIntSlot(root, 'check', checkKey, check, animate);
  sccIntSlot(root, 'say', sayKey, say, animate);
  sccIntSlot(root, 'dm', dmKey, dm, animate);
  sccIntSlot(root, 'act', actKey, act, false);
  var card = root.querySelector('[data-slot="check"] .scc-fg-check');
  if (card && proof) {
    var st = sccFgReadStatus('check', sccIntProofKey(b, proof), null);
    ['passed', 'failed', 'skipped'].forEach(function(k) { card.classList.toggle('scc-fg-check--' + k, st === k); });
    var sel = card.querySelector('select.scc-fg-check-status');
    if (sel) { sel.value = st; sel.dataset.prev = st; }
  }

  // Success screen.
  var win = root.querySelector('.scc-int-win'), main = root.querySelector('.scc-int-main');
  var showWin = done && !s.back && !s.winPending;
  if (showWin) {
    if (win.hidden || !win.innerHTML) sccIntPaintWin(root, b, s);
    sccIntPaintAnswer(root, b, s, animate);
  }
  win.hidden = !showWin;
  main.hidden = showWin;
  if (!s.winPending) main.classList.remove('is-leaving');
}

function sccIntPaintWin(root, b, s) {
  var win = root.querySelector('.scc-int-win');
  win.innerHTML = '<div class="scc-int-success" role="status"><span aria-hidden="true">&#10003;</span><div>' + sccEsc(b.success_label || 'Accusation Successful') + '</div></div>'
    + '<div class="scc-int-after"><div class="scc-int-after-label">' + sccEsc(b.ask_now_label || 'Ask her now') + '</div>'
      + (b.after_questions || []).map(function(q) {
          return '<button type="button" class="scc-int-row" data-id="' + sccEsc(q.id) + '" onclick="sccIntWinPick(this)">'
            + '<span class="scc-int-thumb">' + sccIntThumb(q.image, q.label) + '</span><span class="scc-int-label">' + sccEsc(q.label) + '</span></button>';
        }).join('') + '</div>'
    + '<div class="scc-int-answer"></div>'
    + '<button type="button" class="scc-int-btn scc-int-back" onclick="sccIntBack(this)">Back to proofs</button>';
  delete win.querySelector('.scc-int-answer').dataset.key;
}

function sccIntPaintAnswer(root, b, s, animate) {
  var q = (b.after_questions || []).find(function(x) { return x.id === s.winQ; });
  var box = root.querySelector('.scc-int-answer');
  var key = q ? q.id : 'confession';
  Array.prototype.forEach.call(root.querySelectorAll('.scc-int-after .scc-int-row'), function(row) {
    var id = row.getAttribute('data-id'), sel = id === s.winQ;
    row.classList.toggle('is-sel', sel);
    row.classList.toggle('is-used', !!s.asked[id] && !sel);
    row.setAttribute('aria-pressed', sel ? 'true' : 'false');
  });
  if (box.dataset.key === key) return;
  var first = !box.dataset.key;
  box.dataset.key = key;
  box.innerHTML = sccIntSay(b, q ? { stage: q.stage, say: q.say } : b.tiers[b.tiers.length - 1]);
  box.classList.remove('scc-int-rise', 'scc-int-rise--late');
  if (animate) { void box.offsetWidth; box.classList.add('scc-int-rise'); if (first) box.classList.add('scc-int-rise--late'); }
}

/* ---------- actions ---------- */

function sccIntRoot(el) { return el.closest('.scc-int'); }
function sccIntStopWin(s) { s.timers.forEach(clearTimeout); s.timers = []; s.winPending = false; }

// Called after any proof changes. `active` is the container the DM touched;
// only that one animates. Every other copy just repaints.
function sccIntRefreshAll(active) {
  Array.prototype.forEach.call(document.querySelectorAll('.scc-int'), function(root) {
    var dom = root.getAttribute('data-int'), b = SCC_INT.blocks[dom];
    if (!b) return;
    var s = sccIntState(dom), need = sccIntNeed(b);
    var now = Math.min(sccIntCount(b), need), before = s.painted != null ? s.painted : now;
    if (now !== before) {
      sccIntStopWin(s);
      s.fresh = now > before ? now : 0;
    }
    if (root === active && now === need && before < need) {
      s.winPending = true;
      var main = root.querySelector('.scc-int-main');
      s.timers = [
        setTimeout(function() { main.classList.add('is-leaving'); }, 900),
        setTimeout(function() {
          s.winPending = false; s.winQ = null; s.back = false;
          var live = document.getElementById(dom);
          if (live) sccIntPaint(live, true);
        }, 1500)
      ];
    }
    sccIntPaint(root, root === active);
  });
}

function sccIntTab(btn) {
  var root = sccIntRoot(btn), s = sccIntState(root.getAttribute('data-int')), tab = btn.getAttribute('data-tab');
  if (s.tab === tab) return;
  s.tab = tab; s.sel = null; s.fresh = 0; s.open = true;
  sccIntPaint(root, true);
}

function sccIntPick(row) {
  var root = sccIntRoot(row), s = sccIntState(root.getAttribute('data-int')), id = row.getAttribute('data-id');
  s.sel = id; s.fresh = 0; s.open = true;
  sccIntSetSeen(SCC_INT.blocks[root.getAttribute('data-int')], true);
  if (s.tab === 'ask') s.asked[id] = true;
  sccIntPaint(root, true);
}

// The panel fills the screen while it is in use; Close drops back to the
// same spot in the guide with everything kept.
function sccIntClose(btn) {
  var root = sccIntRoot(btn);
  sccIntState(root.getAttribute('data-int')).open = false;
  sccIntPaint(root, false);
  root.scrollIntoView({ block: 'start' });
}

function sccIntWinPick(row) {
  var root = sccIntRoot(row), s = sccIntState(root.getAttribute('data-int')), id = row.getAttribute('data-id');
  s.winQ = s.winQ === id ? null : id;
  s.asked[id] = true;
  if (!s.open) { s.open = true; root.classList.add('is-open'); }
  sccIntPaintAnswer(root, SCC_INT.blocks[root.getAttribute('data-int')], s, true);
}

function sccIntBack(btn) {
  var root = sccIntRoot(btn), s = sccIntState(root.getAttribute('data-int'));
  s.back = true; s.sel = null; s.fresh = 0; s.tab = 'proof'; s.open = true;
  sccIntPaint(root, true);
}

// Replaces the status rows for `keys`; `status` null leaves them cleared.
function sccIntWrite(keys, status, label) {
  var num = SCC_SESSION ? SCC_SESSION.session_number : null;
  if (SCC_VIEWING_HISTORY) { showDMToast('This session is locked for audit \u2014 can\'t change that here', 'error'); return Promise.resolve(false); }
  if (!num) { showDMToast('Save session setup first', 'error'); return Promise.resolve(false); }
  var hdr = { 'apikey': SCC_ANON, 'Authorization': 'Bearer ' + SCC_ANON };
  var reload = function() {
    return sccFetch('session_note_entries', '&session_number=eq.' + num + '&category=eq.quest&order=created_at.desc').then(function(rows) {
      if (Array.isArray(rows)) SCC_FG_COMBAT_OUTCOME_LOG_CACHE[num] = rows;
    });
  };
  var old = (SCC_FG_COMBAT_OUTCOME_LOG_CACHE[num] || []).filter(function(n) { return keys.indexOf(n.title) !== -1; });
  return Promise.all(old.map(function(n) {
    return fetch(SCC_URL + '/rest/v1/session_note_entries?id=eq.' + n.id, { method: 'DELETE', headers: hdr });
  })).then(function(rs) {
    if (rs.some(function(r) { return !r.ok; })) throw new Error('delete');
    if (!status) return null;
    return fetch(SCC_URL + '/rest/v1/session_note_entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SCC_ANON, 'Authorization': 'Bearer ' + SCC_ANON, 'Prefer': 'return=minimal' },
      body: JSON.stringify({ session_number: num, category: 'quest', title: keys[0], content: status + '\n' + label })
    }).then(function(r) { if (!r.ok) throw new Error('insert'); });
  }).then(reload).then(function() { return true; }).catch(function() {
    showDMToast('Could not save that', 'error');
    return reload().then(function() { return false; });
  });
}

function sccIntCountProof(btn) {
  var root = sccIntRoot(btn), dom = root.getAttribute('data-int'), b = SCC_INT.blocks[dom], s = sccIntState(dom);
  var p = (b.proofs || []).find(function(x) { return x.id === s.sel; });
  if (!p) return;
  var had = sccIntResult(b, p) === 'passed';
  btn.disabled = true;
  sccIntWrite([sccIntProofKey(b, p)], had ? null : 'passed', (b.label || '') + ': ' + p.label).then(function(ok) {
    btn.disabled = false;
    if (!ok) return;
    s.sel = null;
    sccIntRefreshAll(root);
  });
}

// Two taps: it clears every proof marked for this interrogation.
function sccIntReset(btn) {
  if (btn.dataset.armed !== '1') {
    btn.dataset.armed = '1'; btn.textContent = 'Tap again';
    setTimeout(function() { btn.dataset.armed = ''; btn.textContent = 'Reset'; }, 3000);
    return;
  }
  btn.dataset.armed = ''; btn.textContent = 'Reset';
  var root = sccIntRoot(btn), dom = root.getAttribute('data-int'), b = SCC_INT.blocks[dom], s = sccIntState(dom);
  sccIntWrite((b.proofs || []).map(function(p) { return sccIntProofKey(b, p); }), null).then(function(ok) {
    if (!ok) return;
    sccIntStopWin(s);
    sccIntSetSeen(b, false);
    s.tab = 'proof'; s.sel = null; s.asked = {}; s.fresh = 0; s.back = false; s.winQ = null;
    sccIntRefreshAll(root);
  });
}

