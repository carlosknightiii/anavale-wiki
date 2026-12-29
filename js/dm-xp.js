/* DM Tools: XP, tracked in parallel to milestone levels (requests d7595cb0).
   The DM decides levels; XP never levels anyone up. Every award is a row in
   xp_awards (one per hero, grouped by batch_id). A database trigger keeps
   character_sheet.xp equal to the sum, so this file never writes a total.
   character_sheet.level_ready_for is the DM's own "you may level up" switch. */

var DMXP_LEVELS = [0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
var DMXP_SHARE = 'split';   // 'split' = divide by the heroes picked, 'full' = everyone gets the whole amount
var DMXP = { pcs: [], sheets: {}, awards: [], beats: [], loaded: false, busy: false, showAll: false };
var DMXP_COMBAT = null;     // the fight just ended: { name, foes: [{ name, xp, on }], done }

function dmxpNum(n) { return Number(n || 0).toLocaleString('en-US'); }
function dmxpFirst(name) { return String(name || '').split(' ')[0]; }
function dmxpEach(total, count) { return DMXP_SHARE === 'full' || count < 2 ? total : Math.round(total / count); }

function dmxpLoad() {
  return Promise.all([
    sccFetch('player_characters', '&pc=eq.true&order=created_at.asc'),
    sccFetch('character_sheet', ''),
    // Newest 500; totals come from character_sheet.xp, never from this list.
    sccFetch('xp_awards', '&order=created_at.desc'),
    sccFetch('quests', ''),
    sccFetch('quest_progress', '&status=eq.completed')
  ]).then(function(r) {
    if (!r.every(Array.isArray)) throw new Error('XP data did not load');
    DMXP.pcs = r[0];
    DMXP.sheets = {};
    r[1].forEach(function(s) { DMXP.sheets[s.character_id] = s; });
    DMXP.awards = r[2];
    var questById = {};
    r[3].forEach(function(q) { questById[q.id] = q; });
    DMXP.beats = r[4].map(function(p) {
      var q = questById[p.quest_id];
      var b = q && (q.beats || []).find(function(x) { return x.order === p.beat_order; });
      return b && b.xp ? { questId: q.id, quest: q.name, order: b.order, title: b.title || ('Beat ' + b.order), xp: b.xp, session: p.completed_in_session } : null;
    }).filter(Boolean).sort(function(a, b) { return (a.session || 0) - (b.session || 0) || a.quest.localeCompare(b.quest) || a.order - b.order; });
    DMXP.loaded = true;
  });
}

function dmxpBeatAwarded(questId, order) {
  return DMXP.awards.some(function(a) { return a.quest_id === questId && a.beat_order === order; });
}

// The one write path. ids = heroes who receive it. Resolves true on success.
function dmxpGive(total, ids, reason, extra) {
  total = parseInt(total, 10);
  if (!total || !ids.length || DMXP.busy) return Promise.resolve(false);
  var each = dmxpEach(total, ids.length);
  if (!each) { showDMToast('That is less than 1 XP each', 'error'); return Promise.resolve(false); }
  DMXP.busy = true;
  var batch = crypto.randomUUID();
  var session = typeof SCC_SESSION !== 'undefined' && SCC_SESSION ? SCC_SESSION.session_number : null;
  var rows = ids.map(function(id) {
    return Object.assign({ batch_id: batch, character_id: id, amount: each, reason: reason, source: 'manual', quest_id: null, beat_order: null, session_number: session }, extra || {});
  });
  return sccPost('xp_awards', rows).then(function(r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return dmxpLoad().catch(function() {}).then(function() {
      showDMToast(dmxpNum(each) + ' XP each: ' + reason, 'success');
      return true;
    });
  }).catch(function() {
    showDMToast('XP was not awarded, nothing changed', 'error');
    return false;
  }).then(function(ok) { DMXP.busy = false; dmxpRender(); return ok; });
}

// A finished fight: the enemies' XP, always split equally between the players who fought.
function dmxpAwardFight(foes, ids) {
  var counts = {}, total = 0;
  foes.forEach(function(c) {
    var cr = (window.CREATURES || []).find(function(x) { return x.id === c.id; });
    total += cr && cr.xp_value != null ? cr.xp_value : (SCC_CR_XP[parseFloat(c.cr)] || 0);
    counts[c.name] = (counts[c.name] || 0) + 1;
  });
  var names = Object.keys(counts).map(function(n) { return counts[n] > 1 ? counts[n] + ' ' + n : n; }).join(', ');
  var keep = DMXP_SHARE;
  DMXP_SHARE = 'split';
  var given = dmxpGive(total, ids, 'Fight: ' + names, { source: 'combat' });
  DMXP_SHARE = keep;
  return given;
}

// ── Players tab: Party XP card ───────────────────────────────────
function dmxpRefresh() {
  return dmxpLoad().then(dmxpRender).catch(function() {
    var el = document.getElementById('dmxp-card');
    if (el) el.innerHTML = '<p class="dmxp-note">Party XP did not load. Click Refresh to try again.</p>';
  });
}

function dmxpShareSelect(onchange) {
  return '<select class="scc-pd-select" aria-label="How XP is shared" onchange="DMXP_SHARE=this.value;' + onchange + '">'
    + '<option value="split"' + (DMXP_SHARE === 'split' ? ' selected' : '') + '>Split between them</option>'
    + '<option value="full"' + (DMXP_SHARE === 'full' ? ' selected' : '') + '>Full amount each</option></select>';
}

function dmxpHeroHtml(pc) {
  var sh = DMXP.sheets[pc.id] || {}, lv = pc.level || 1, next = DMXP_LEVELS[lv], floor = DMXP_LEVELS[lv - 1];
  var xp = sh.xp, pct = xp == null ? 0 : next ? Math.max(0, Math.min(100, Math.round((xp - floor) / (next - floor) * 100))) : 100;
  return '<div class="dmxp-hero"><div class="dmxp-hero-top"><b>' + sccEsc(pc.name) + '</b><span>Level ' + lv + '</span></div>'
    + '<div class="dmxp-track"><i style="width:' + pct + '%"></i></div>'
    + '<div class="dmxp-hero-top"><span>' + (xp == null ? 'No XP yet' : dmxpNum(xp) + (next ? ' / ' + dmxpNum(next) : '') + ' XP') + '</span>'
    + ((sh.level_ready_for || 0) > lv ? '<span class="dmxp-ready">Can level up now</span>' : '') + '</div></div>';
}

function dmxpRender() {
  var el = document.getElementById('dmxp-card');
  if (!el || !DMXP.loaded) return;
  // Keep a half-typed award when something else redraws the card.
  var keep = {};
  ['dmxp-amount', 'dmxp-reason', 'dmxp-who'].forEach(function(id) { var x = document.getElementById(id); if (x) keep[id] = x.value; });

  var able = DMXP.pcs.filter(function(p) { return (p.level || 1) < 20; });
  var ready = able.length && able.every(function(p) { return ((DMXP.sheets[p.id] || {}).level_ready_for || 0) > (p.level || 1); });
  var levels = able.map(function(p) { return (p.level || 1) + 1; });
  var same = levels.every(function(l) { return l === levels[0]; });
  var open = DMXP.beats.filter(function(b) { return !dmxpBeatAwarded(b.questId, b.order); });

  var batches = [], byId = {};
  DMXP.awards.forEach(function(a) {
    if (!byId[a.batch_id]) { byId[a.batch_id] = { id: a.batch_id, reason: a.reason, session: a.session_number, rows: [] }; batches.push(byId[a.batch_id]); }
    byId[a.batch_id].rows.push(a);
  });
  var shown = DMXP.showAll ? batches : batches.slice(0, 5);

  el.innerHTML = '<div class="dmxp-head"><div><h3 class="scc-pd-panel-title">Party XP</h3>'
      + '<p class="dmxp-note">XP is only a record. Nobody levels up until you say so.</p></div>'
      + (able.length ? '<button type="button" class="scc-btn-primary" onclick="dmxpSetReady(' + (ready ? 'false' : 'true') + ')">'
        + (ready ? 'Take back level up' : 'Let the party reach ' + (same ? 'level ' + levels[0] : 'their next level')) + '</button>' : '')
    + '</div>'
    + '<div class="dmxp-heroes">' + DMXP.pcs.map(dmxpHeroHtml).join('') + '</div>'
    + '<div class="dmxp-form">'
      + '<label class="scc-pd-field"><span class="scc-pd-field-label">XP</span><input id="dmxp-amount" class="scc-pd-input dmxp-amount" type="number" step="1"></label>'
      + '<label class="scc-pd-field"><span class="scc-pd-field-label">Who</span><select id="dmxp-who" class="scc-pd-select"><option value="">Whole party</option>'
        + DMXP.pcs.map(function(p) { return '<option value="' + sccEsc(p.id) + '">' + sccEsc(dmxpFirst(p.name)) + '</option>'; }).join('') + '</select></label>'
      + '<label class="scc-pd-field"><span class="scc-pd-field-label">Sharing</span>' + dmxpShareSelect('dmxpRender()') + '</label>'
      + '<label class="scc-pd-field scc-pd-field--grow"><span class="scc-pd-field-label">What for</span><input id="dmxp-reason" class="scc-pd-input" type="text" maxlength="120" placeholder="Clever plan at the bridge"></label>'
      + '<button type="button" class="scc-btn-primary dmxp-go" onclick="dmxpGiveForm()">Give XP</button>'
    + '</div>'
    + (open.length ? '<h4 class="dmxp-sub">Finished quest beats with no XP given yet</h4>' + open.map(function(b) {
        return '<div class="dmxp-row"><span><b>' + sccEsc(b.title) + '</b> <small>' + sccEsc(b.quest) + (b.session ? ', Session ' + b.session : '') + '</small></span>'
          + '<button type="button" class="scc-gold-btn-sm" onclick="dmxpGiveBeat(\'' + escQ(b.questId) + '\',' + b.order + ')">Give ' + dmxpNum(dmxpEach(b.xp, DMXP.pcs.length)) + ' XP each</button></div>';
      }).join('') : '')
    + (batches.length ? '<h4 class="dmxp-sub">XP given</h4>' + shown.map(function(b) {
        var amounts = b.rows.map(function(r) { return r.amount; }), equal = amounts.every(function(a) { return a === amounts[0]; });
        var everyone = b.rows.length === DMXP.pcs.length;
        var who = b.rows.map(function(r) { var p = DMXP.pcs.find(function(x) { return x.id === r.character_id; }); return dmxpFirst(p ? p.name : r.character_id) + (equal ? '' : ' ' + dmxpNum(r.amount)); }).join(', ');
        return '<div class="dmxp-row"><span><b>' + sccEsc(b.reason) + '</b> <small>' + (b.session ? 'Session ' + b.session + ', ' : '')
          + (equal ? dmxpNum(amounts[0]) + ' XP ' + (everyone ? 'each' : 'to ' + sccEsc(who)) : sccEsc(who)) + '</small></span>'
          + '<button type="button" class="scc-btn-sm scc-btn-danger" onclick="dmxpUndo(\'' + escQ(b.id) + '\')">Remove</button></div>';
      }).join('') + (batches.length > 5 ? '<button type="button" class="scc-pd-link-gold" onclick="DMXP.showAll=!DMXP.showAll;dmxpRender()">' + (DMXP.showAll ? 'Show fewer' : 'Show all ' + batches.length) + '</button>' : '') : '');

  Object.keys(keep).forEach(function(id) { var x = document.getElementById(id); if (x && keep[id]) x.value = keep[id]; });
}

function dmxpGiveForm() {
  var amount = document.getElementById('dmxp-amount'), reason = document.getElementById('dmxp-reason'), who = document.getElementById('dmxp-who').value;
  if (!parseInt(amount.value, 10)) { showDMToast('Enter how much XP to give', 'error'); amount.focus(); return; }
  var ids = who ? [who] : DMXP.pcs.map(function(p) { return p.id; });
  dmxpGive(amount.value, ids, reason.value.trim() || 'DM award').then(function(ok) {
    if (!ok) return;
    document.getElementById('dmxp-amount').value = '';
    document.getElementById('dmxp-reason').value = '';
  });
}

function dmxpUndo(batchId) {
  if (DMXP.busy) return;
  DMXP.busy = true;
  fetch(SCC_URL + '/rest/v1/xp_awards?batch_id=eq.' + encodeURIComponent(batchId), {
    method: 'DELETE', headers: { 'apikey': SCC_ANON, 'Authorization': 'Bearer ' + SCC_ANON }
  }).then(function(r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    showDMToast('XP removed', 'success');
    return dmxpRefresh();
  }).catch(function() { showDMToast('XP was not removed', 'error'); }).then(function() { DMXP.busy = false; });
}

function dmxpSetReady(on) {
  var able = DMXP.pcs.filter(function(p) { return (p.level || 1) < 20; });
  Promise.all(able.map(function(p) {
    return sccPatch('character_sheet', '?character_id=eq.' + encodeURIComponent(p.id), { level_ready_for: on ? (p.level || 1) + 1 : null });
  })).then(function(rs) {
    var ok = rs.every(function(r) { return r.ok; });
    showDMToast(ok ? (on ? 'Their sheets now say Level up ready' : 'Level up taken back') : 'Some sheets did not update, try again', ok ? 'success' : 'error');
  }).catch(function() { showDMToast('Level up did not save', 'error'); }).then(dmxpRefresh);
}

// ── Quest beats (Quests tab, Field Guide and session trackers) ───
// Draws nothing until the award list has loaded, so it can never offer XP twice.
function dmxpBeatBtnHtml(questId, beat) {
  if (beat.st !== 'completed' || !beat.xp) return '';
  if (!DMXP.loaded) { dmxpLoadForQuest(questId); return ''; }
  if (dmxpBeatAwarded(questId, beat.order)) return '<span class="dmxp-given">&#10003; XP given</span>';
  return '<button class="qd-btn qd-btn--primary" onclick="dmxpGiveBeat(\'' + escQ(questId) + '\',' + beat.order + ')">Give ' + dmxpNum(dmxpEach(beat.xp, DMXP.pcs.length)) + ' XP each</button>';
}
var DMXP_WAITING = null; // quests drawn before the award list arrived, redrawn once it has
function dmxpLoadForQuest(questId) {
  if (DMXP_WAITING) { DMXP_WAITING[questId] = true; return; }
  DMXP_WAITING = {};
  DMXP_WAITING[questId] = true;
  dmxpLoad().then(function() { Object.keys(DMXP_WAITING).forEach(qdRefreshAfterBeat); })
    .catch(function() { DMXP_WAITING = null; });
}
function dmxpGiveBeat(questId, order) {
  var q = (window.QUESTS || []).find(function(x) { return x.id === questId; });
  var b = q && (q.beats || []).find(function(x) { return x.order === order; });
  if (!b || dmxpBeatAwarded(questId, order)) return;
  var stamp = (SCC_PROGRESS_SESSION[questId] || {})[order] || (DMXP.beats.find(function(x) { return x.questId === questId && x.order === order; }) || {}).session;
  var extra = { source: 'beat', quest_id: questId, beat_order: order };
  if (stamp) extra.session_number = stamp;
  dmxpGive(b.xp, DMXP.pcs.map(function(p) { return p.id; }), q.name + ': ' + (b.title || 'Beat ' + order), extra)
    .then(function() { qdRefreshAfterBeat(questId); });
}

// ── End Combat summary ───────────────────────────────────────────
// Called with the initiative list just before the fight is cleared.
function dmxpStageCombat(list) {
  var foes = list.filter(function(c) { return !c.isPC; }).map(function(c) {
    var cr = (window.CREATURES || []).find(function(x) { return x.id === c.id; });
    var xp = cr && cr.xp_value != null ? cr.xp_value : (SCC_CR_XP[parseFloat(c.cr)] || 0);
    return { name: c.name, xp: xp, on: true };
  });
  DMXP_COMBAT = { foes: foes, done: false };
  if (!DMXP.loaded) dmxpLoad().then(dmxpRenderCombat).catch(function() {});
  return '<div id="dmxp-combat">' + dmxpCombatHtml() + '</div>';
}
function dmxpCombatTotal() { return DMXP_COMBAT.foes.reduce(function(s, f) { return s + (f.on ? f.xp : 0); }, 0); }
function dmxpCombatHtml() {
  if (!DMXP_COMBAT || !DMXP_COMBAT.foes.length) return '';
  var total = dmxpCombatTotal();
  var html = '<div class="dmxp-combat"><h4 class="dmxp-sub">XP for this fight</h4>';
  if (DMXP_COMBAT.done) return html + '<span class="dmxp-given">&#10003; XP given</span></div>';
  if (!DMXP.loaded) return html + '<p class="dmxp-note">Loading the party&#8230;</p></div>';
  return html + '<p class="dmxp-note">Untick allies and anyone who should not count.</p>'
    + DMXP_COMBAT.foes.map(function(f, i) {
        return '<label class="dmxp-foe"><input type="checkbox"' + (f.on ? ' checked' : '') + ' onchange="DMXP_COMBAT.foes[' + i + '].on=this.checked;dmxpRenderCombat()"> <span>' + sccEsc(f.name) + '</span><b>' + dmxpNum(f.xp) + '</b></label>';
      }).join('')
    + '<div class="dmxp-combat-go">' + dmxpShareSelect('dmxpRenderCombat()')
    + '<button class="scc-btn-primary"' + (total ? '' : ' disabled') + ' onclick="dmxpGiveCombat()">Give ' + dmxpNum(dmxpEach(total, DMXP.pcs.length)) + ' XP each</button></div></div>';
}
function dmxpRenderCombat() {
  var el = document.getElementById('dmxp-combat');
  if (el) el.innerHTML = dmxpCombatHtml();
}
function dmxpGiveCombat() {
  var fight = DMXP_COMBAT, counts = {};
  fight.foes.forEach(function(f) { if (f.on) counts[f.name] = (counts[f.name] || 0) + 1; });
  var names = Object.keys(counts).map(function(n) { return counts[n] > 1 ? counts[n] + ' ' + n : n; }).join(', ');
  dmxpGive(dmxpCombatTotal(), DMXP.pcs.map(function(p) { return p.id; }), 'Fight: ' + names, { source: 'combat' })
    .then(function(ok) { if (ok) { fight.done = true; dmxpRenderCombat(); } });
}
