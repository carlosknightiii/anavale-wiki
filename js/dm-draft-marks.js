// ══ DRAFT MARKS — js/dm-draft-marks.js ═══════════════════════════════
// Puts a big red DRAFT label on anything in DM Tools the DM has not approved.
// The list is live: canon_decisions rows of kind 'draft' name the phrases to
// mark (draft_marks), so approving a row removes its label. Text that calls
// itself a draft is marked too.
(function() {
  'use strict';
  var marks = [];
  var SELF = /\(draft\b|\bfirst draft numbers\b|\bdraft letter\b|(^|[.!?] )draft:/i;
  var HOLDERS = '.scc-fg-box, .scc-notes-text';
  var waiting = false;

  function norm(s) { return String(s).replace(/[\u2018\u2019]/g, "'").toLowerCase(); }

  function label(holder, what) {
    var kids = holder.querySelectorAll(':scope > .dm-draft');
    for (var i = 0; i < kids.length; i++) if (kids[i].getAttribute('data-what') === what) return;
    var el = document.createElement('div');
    el.className = 'dm-draft';
    el.setAttribute('data-what', what);
    var big = document.createElement('strong');
    big.textContent = 'DRAFT';
    var small = document.createElement('span');
    small.textContent = what ? 'Not approved: ' + what : 'Not approved';
    el.appendChild(big);
    el.appendChild(small);
    holder.insertBefore(el, holder.firstChild);
  }

  // Reads text node by text node, so a mark is found whatever kind of block
  // holds it: a box, a check, a table cell or a DM note.
  function scan() {
    waiting = false;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var found = [], node;
    while ((node = walker.nextNode())) {
      var el = node.parentElement;
      if (!el || el.closest('.dm-draft, script, style, textarea')) continue;
      var text = norm(node.nodeValue), hit = false;
      for (var m = 0; m < marks.length; m++) {
        if (text.indexOf(marks[m].phrase) !== -1) { found.push([el, marks[m].topic]); hit = true; }
      }
      if (!hit && SELF.test(node.nodeValue)) found.push([el, '']);
    }
    found.forEach(function(f) {
      var holder = f[0].closest(HOLDERS) || f[0].closest('p, li, td, div') || f[0];
      label(holder, f[1]);
    });
  }

  function later() {
    if (waiting) return;
    waiting = true;
    setTimeout(scan, 150);
  }

  fetch(SCC_URL + '/rest/v1/canon_decisions?select=topic,draft_marks&kind=eq.draft&status=eq.active', { headers: { apikey: SCC_ANON, Authorization: 'Bearer ' + SCC_ANON } })
    .then(function(r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(rows) {
      rows.forEach(function(row) {
        (row.draft_marks || []).forEach(function(p) { marks.push({ topic: row.topic, phrase: norm(p) }); });
      });
    })
    .catch(function(e) { console.error('Draft marks did not load', e); })
    .then(function() {
      new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
      later();
    });
})();
