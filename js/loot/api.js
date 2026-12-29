/* The shared loot list (table battle_loot). Every change is one database function that locks the
   list first, so two people tapping at once take turns. Used by the DM screen and the player sheet. */
(function () {
  'use strict';
  var URL_ = 'https://ebppsgaftzyvftemfeom.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  function head(extra) { var h = { apikey: KEY, Authorization: 'Bearer ' + KEY }; for (var k in extra) h[k] = extra[k]; return h; }
  function fail(r, j) { var e = new Error((j && j.message) || ('http ' + r.status)); e.status = r.status; e.code = j && j.code; return e; }
  function send(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (err) { j = null; }
        if (!r.ok) throw fail(r, j);
        return j;
      });
    });
  }
  function rpc(name, args) {
    return send(URL_ + '/rest/v1/rpc/' + name, { method: 'POST', headers: head({ 'Content-Type': 'application/json' }), body: JSON.stringify(args) })
      .then(function (row) { if (Array.isArray(row)) row = row[0]; return row && row.id ? row : null; });
  }
  function select(query) { return send(URL_ + '/rest/v1/' + query, { headers: head() }); }
  window.LootApi = {
    select: select,
    photoUrl: function (path) { return URL_ + '/storage/v1/object/public/character-photos/' + path; },
    open: function (encounter, session, name, items, coinEach, players) { return rpc('loot_open', { p_encounter: encounter, p_session: session, p_name: name, p_items: items, p_coin: coinEach, p_players: players }); },
    claim: function (id, character, item, delta) { return rpc('loot_claim', { p_loot: id, p_char: character, p_item: item, p_delta: delta }); },
    share: function (id, item) { return rpc('loot_share', { p_loot: id, p_item: item }); },
    ready: function (id, character, done) { return rpc('loot_ready', { p_loot: id, p_char: character, p_done: done }); },
    cancel: function (id) { return rpc('loot_cancel', { p_loot: id }); },
    finalize: function (id, where) { return rpc('loot_finalize', { p_loot: id, p_where: where }); },
    leave: function (id, where) { return rpc('loot_leave', { p_loot: id, p_where: where }); },
    get: function (id) { return select('battle_loot?select=*&id=eq.' + encodeURIComponent(id)).then(function (r) { return r[0] || null; }); },
    openFor: function (character) { return select('battle_loot?select=*&status=eq.open&players=cs.' + encodeURIComponent('{"' + character + '"}') + '&order=created_at.desc&limit=1').then(function (r) { return r[0] || null; }); }
  };
})();
