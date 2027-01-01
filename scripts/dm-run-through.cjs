#!/usr/bin/env node
// DM run-through: the mechanical half of docs/dm-run-through.md.
//   node scripts/dm-run-through.cjs --session 5 --from halvard-start [--words "River Ghost,stub"] [--out dir]
// Opens the guide like a DM would, on a laptop and a phone, with every write
// blocked and every picture replaced. Exit code 1 means something is broken.
// A clean run is not a pass: the played half (asking questions, going off the
// path) still has to be done by hand from the screenshots and the live page.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');

let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { ({ chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'))); }

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const root = path.resolve(__dirname, '..');
const session = Number(arg('session'));
const from = arg('from');
const out = path.resolve(arg('out', path.join(require('os').tmpdir(), 'dm-run-through')));
if (!session || !from) { console.error('Usage: --session N --from <h2 or block id>'); process.exit(2); }

const claude = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
const URL_ = claude.match(/https:\/\/[a-z]+\.supabase\.co/)[0];
const KEY = claude.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)[0];
const rest = async q => (await fetch(`${URL_}/rest/v1/${q}`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })).json();

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

const walk = (b, fn) => {
  fn(b);
  (b.cards || []).forEach(c => { fn(c); (c.blocks || []).forEach(x => walk(x, fn)); });
  (b.questions || []).forEach(q => { fn(q); (q.blocks || []).forEach(x => walk(x, fn)); });
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const blocks = (await rest(`field_guide_sessions?session_number=eq.${session}&select=blocks`))[0].blocks;
  const ids = new Set();
  blocks.forEach(b => walk(b, x => x.id && ids.add(x.id)));
  const start = blocks.findIndex(b => b.id === from);
  if (start < 0) { console.error(`No top-level block "${from}" in session ${session}`); process.exit(2); }
  // The part under test: from --from to the next h2 of a different act.
  let end = start + 1;
  while (end < blocks.length && !(blocks[end].type === 'h2' && blocks[end].rail_act !== blocks[start].rail_act)) end++;
  const part = blocks.slice(start, end);
  const sections = part.filter(b => b.type === 'h2' || b.type === 'h3').filter(b => b.id);

  const problems = [];
  const names = [];
  part.forEach(b => walk(b, x => {
    if (x.title) names.push(x.title);
    if (x.category === 'question_panel') names.push(x.label.replace(/^If Asked,\s*/, ''));
    for (const m of JSON.stringify([x.html || '']).matchAll(/\[\[block:([\w.-]+)/g)) if (!ids.has(m[1])) problems.push(`Jump link to missing "${m[1]}" (${x.label || x.id || x.type})`);
    for (const m of String(x.html || '').matchAll(/\[\[[^\]]*<[^\]]*\]\]/g)) problems.push(`Broken link "${m[0]}" (${x.label || x.id || x.type})`);
    (x.links || []).forEach(l => { if (!ids.has(l.to)) problems.push(`Jump button to missing "${l.to}"`); });
    if (x.category === 'question_panel' && !(x.questions || []).length) problems.push(`Empty question list "${x.label}"`);
    (x.loot_table || []).forEach(l => { if (l.item_id && !l.for) console.log(`  Check: loot "${l.item_name}" has no named owner. Fine only if the text names none.`); });
  }));

  // What the party has already done, so the run is played from their real position.
  const done = await rest(`session_note_entries?session_number=lt.${session}&title=like.Check*&select=session_number,content&order=session_number.desc&limit=60`);
  console.log('\nChecks already rolled in earlier sessions (read before playing):');
  done.forEach(d => console.log(`  S${d.session_number} ${d.content.replace('\n', ': ')}`));

  const server = http.createServer((q, r) => {
    const file = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(r);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/dm.html?tab=session&go=`;
  const browser = await chromium.launch();

  for (const [device, viewport] of [['laptop', { width: 1440, height: 860 }], ['phone', { width: 393, height: 852 }]]) {
    const page = await (await browser.newContext({ viewport })).newPage();
    await page.route('**/storage/v1/object/public/**', r => r.fulfill({ contentType: 'image/png', body: PIXEL }));
    await page.route('**/rest/v1/**', r => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 200, json: [] }));
    page.on('pageerror', e => problems.push(`${device}: page error ${e.message}`));
    const settle = () => page.waitForTimeout(1200);

    for (const s of sections) {
      await page.goto(base + s.id); await page.waitForTimeout(7000);
      await page.screenshot({ path: path.join(out, `${device}-${s.id}.png`) });
      const state = await page.evaluate(() => ({
        raw: (document.getElementById('scc-fg-doc').innerText.match(/\[\[|\]\]|<\/?(p|em|strong)>/g) || []).length,
        side: document.documentElement.scrollWidth - innerWidth
      }));
      if (state.raw) problems.push(`${device} ${s.id}: ${state.raw} pieces of raw markup on screen`);
      if (state.side > 0) problems.push(`${device} ${s.id}: page scrolls sideways by ${state.side}px`);
    }

    // Every jump button in the part has to put its target on screen.
    await page.goto(base + from); await page.waitForTimeout(7000);
    const targets = [...new Set(part.flatMap(b => (b.links || []).map(l => l.to)))];
    for (const to of targets) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const seen = await page.evaluate(async id => {
        sccFgJumpToBlock(id, null);
        await new Promise(ok => setTimeout(ok, 900));
        const found = sccFgFindGoTarget(SCC_FG_DOC_CACHE[sccFgActiveSessionNum()].blocks, id, []);
        const el = document.querySelector('[data-fg-block-id="' + CSS.escape(id) + '"]')
          || document.querySelector('[data-question-id="' + CSS.escape(id) + '"]')
          || (found && document.getElementById(found.domId || found.panelDomId));
        if (!el) return false;
        const box = el.getBoundingClientRect();
        return box.height > 0 && box.top < innerHeight && box.bottom > 0;
      }, to);
      if (!seen) problems.push(`${device}: jumping to "${to}" does not show it`);
      await settle();
    }

    // Can the DM find each thing by typing its name?
    if (device === 'laptop') {
      await page.goto(base + from); await page.waitForTimeout(7000);
      const words = [...names, ...(arg('words', '') || '').split(',').filter(Boolean)];
      for (const word of [...new Set(words)]) {
        const hits = await page.evaluate(w => sccFgBoardSearch(w).length, word);
        if (!hits) problems.push(`Search finds nothing for "${word}"`);
      }
    }
  }
  await browser.close();
  server.close();
  console.log(`\nScreenshots: ${out}`);
  console.log(problems.length ? `\n${problems.length} problem(s):\n  ` + [...new Set(problems)].join('\n  ') : '\nNo mechanical problems. Now play it: docs/dm-run-through.md, part 2.');
  process.exit(problems.length ? 1 : 0);
})();
