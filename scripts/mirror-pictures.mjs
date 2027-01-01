// Copies every database picture from Supabase storage into media/ (served by
// GitHub Pages, which costs no Supabase egress), then points the database at the
// copy. Supabase keeps every original.
// To undo a link: swap SITE + 'media/' back to PUBLIC in the address.
//   node scripts/mirror-pictures.mjs copy     download what is new or changed
//   node scripts/mirror-pictures.mjs switch   repoint rows whose copy is live
//   node scripts/mirror-pictures.mjs check    every link has its copy, and it matches
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SB = 'https://ebppsgaftzyvftemfeom.supabase.co';
const SITE = 'https://carlosknightiii.github.io/anavale-wiki/';
// For a trial run: read the copies from another server and change nothing
const LIVE = process.env.MIRROR_TRIAL || SITE;
const PUBLIC = SB + '/storage/v1/object/public/';
const KEY = fs.readFileSync('CLAUDE.md', 'utf8').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)[0];
const HEAD = { apikey: KEY, Authorization: 'Bearer ' + KEY };

// [table, column, whether this job rewrites the link]. The others are copied but
// not rewritten: the site key cannot write spells or religions, and rewriting a
// large JSON document could overwrite an edit made at the same moment.
const COLUMNS = [
  ['cities', 'image', true], ['creatures', 'image', true], ['items', 'image', true],
  ['nations', 'image', true], ['organizations', 'image', true], ['pois', 'image', true],
  ['regions', 'image', true], ['world_characters', 'image', true],
  ['character_attachments', 'image_url', true], ['battle_map_assets', 'image_url', true],
  ['spells', 'image', false], ['party_location', 'image', false], ['religions', 'image', false],
  ['cities', 'extra_data', false], ['field_guide_sessions', 'blocks', false]
];

// Every row whose column holds an address starting with `prefix`
async function rows(table, col, prefix) {
  const json = col === 'extra_data' || col === 'blocks';
  const out = [];
  const id = table === 'party_location' ? 'set_at' : 'id'; // it has no id column
  for (let from = 0; ; from += 1000) {
    const filter = json ? '' : `&${col}=like.${encodeURIComponent(prefix)}*`;
    const res = await fetch(`${SB}/rest/v1/${table}?select=${id},${col}${filter}&order=${id}&limit=1000&offset=${from}`, { headers: HEAD });
    if (!res.ok) throw new Error(`${table}.${col}: ${res.status} ${await res.text()}`);
    const page = await res.json();
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

async function pictures(prefix) {
  const out = [];
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const address = new RegExp(escaped + '[^"\'\\s\\\\)<>,}]+', 'g');
  for (const [table, col, rewrite] of COLUMNS) {
    for (const r of await rows(table, col, prefix)) {
      const text = typeof r[col] === 'string' ? r[col] : JSON.stringify(r[col] ?? '');
      for (const url of text.match(address) || []) out.push({ table, col, rewrite, id: r.id, url });
    }
  }
  return out;
}

// "world-images/t1/items/x.webp" and its ?v= stamp
function parts(url, prefix = PUBLIC) {
  const [p, query = ''] = url.slice(prefix.length).split('?');
  const file = decodeURIComponent(p);
  if (file.split('/').includes('..')) throw new Error('bad path ' + url);
  return { file, query };
}
const thumbOf = (file) => file.replace(/^([^/]+)\/t1\//, '$1/t1-thumb/');
const encode = (file) => file.split('/').map(encodeURIComponent).join('/');
const local = (file) => path.join('media', file);
const md5 = (buf) => crypto.createHash('md5').update(buf).digest('hex');

// Headers only, no download. Supabase's ETag is the MD5 of the stored picture.
// Returns null when Supabase has no such picture.
async function matches(file) {
  const res = await fetch(PUBLIC + encode(file) + '?check=' + Date.now(), { method: 'HEAD' });
  if (!res.ok) return null;
  return fs.existsSync(local(file)) && (res.headers.get('etag') || '').includes(md5(fs.readFileSync(local(file))));
}

async function download(file) {
  fs.rmSync(local(file), { force: true }); // never leave an older picture behind
  const res = await fetch(PUBLIC + encode(file) + '?check=' + Date.now());
  if (!res.ok) return 0;
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(local(file)), { recursive: true });
  fs.writeFileSync(local(file), buf);
  return buf.length;
}

// A picture and its small copy, both identical to Supabase
const synced = new Map();
async function sync(file) {
  if (synced.has(file)) return synced.get(file);
  let ok = true, bytes = 0;
  for (const f of new Set([file, thumbOf(file)])) {
    const same = await matches(f);
    if (same === true) continue;
    if (same === null) { if (f === file) ok = false; else fs.rmSync(local(f), { force: true }); continue; }
    const n = await download(f);
    if (!n || !(await matches(f))) ok = false;
    bytes += n;
  }
  synced.set(file, { ok, bytes });
  return synced.get(file);
}

async function copy() {
  let count = 0, bytes = 0;
  const failed = new Set();
  for (const { url } of await pictures(PUBLIC)) {
    const { file } = parts(url);
    const seen = synced.has(file);
    const r = await sync(file);
    if (!r.ok) failed.add(file);
    if (!seen && r.bytes) { count += 1; bytes += r.bytes; }
  }
  console.log(`copied ${count} pictures, ${(bytes / 1e6).toFixed(1)} MB, ${failed.size} failed`);
  for (const f of failed) console.log('  failed: ' + f);
  if (failed.size) process.exitCode = 1; // GitHub emails the owner about a failed run
}

// True once the website serves exactly the bytes in media/
async function live(file) {
  for (const f of new Set([file, thumbOf(file)])) {
    if (!fs.existsSync(local(f))) { if (f === file) return false; continue; }
    const res = await fetch(LIVE + 'media/' + encode(f) + '?check=' + Date.now());
    if (!res.ok || !Buffer.from(await res.arrayBuffer()).equals(fs.readFileSync(local(f)))) return false;
  }
  return true;
}

async function repoint() {
  let todo = [];
  for (const p of await pictures(PUBLIC)) {
    if (p.rewrite && (await sync(parts(p.url).file)).ok) todo.push(p);
  }
  let done = 0, refused = 0;
  for (let attempt = 0; todo.length && attempt < 20; attempt += 1) {
    if (attempt) await new Promise((r) => setTimeout(r, 30000));
    const waiting = [];
    for (const p of todo) {
      const { file, query } = parts(p.url);
      if (!(await live(file))) { waiting.push(p); continue; }
      if (process.env.MIRROR_TRIAL) { done += 1; continue; }
      const next = SITE + 'media/' + encode(file) + (query ? '?' + query : '');
      // Only if the row still holds the old address, so a newer upload is never overwritten
      const res = await fetch(`${SB}/rest/v1/${p.table}?id=eq.${encodeURIComponent(p.id)}&${p.col}=eq.${encodeURIComponent(p.url)}`, {
        method: 'PATCH',
        headers: { ...HEAD, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ [p.col]: next })
      });
      if (res.ok && (await res.json()).length) done += 1; else refused += 1;
    }
    todo = waiting;
  }
  console.log(`switched ${done} links, ${refused} not written, ${todo.length} not live yet`);
  if (refused || todo.length) process.exitCode = 1;
}

// Links still on Supabase long after the upload: the copying has stopped
async function waiting() {
  const out = [];
  for (const p of await pictures(PUBLIC)) {
    const stamp = p.url.match(/[?&]v=(\d{12,})/);
    if (p.rewrite && (!stamp || Date.now() - Number(stamp[1]) > 6 * 3600 * 1000)) out.push(`${p.table} ${p.id}`);
  }
  return out;
}

async function check() {
  const late = await waiting();
  const files = new Set((await pictures(SITE + 'media/')).map((p) => parts(p.url, SITE + 'media/').file));
  const missing = [], different = [];
  for (const file of files) {
    if (!fs.existsSync(local(file))) { missing.push(file); continue; }
    if (process.argv.includes('--originals') && (await matches(file)) === false) different.push(file);
  }
  console.log(`checked ${files.size} linked pictures: ${missing.length} missing, ${different.length} differ from Supabase, ${late.length} waiting over 6 hours`);
  for (const f of [...missing, ...different, ...late]) console.log('  ' + f);
  if (missing.length || different.length || late.length) process.exitCode = 1;
}

const mode = process.argv[2];
if (mode === 'copy') await copy();
else if (mode === 'switch') await repoint();
else if (mode === 'check') await check();
else { console.error('usage: mirror-pictures.mjs copy|switch|check'); process.exit(1); }
