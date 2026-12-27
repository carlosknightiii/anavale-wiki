// One-off, approved by the DM 2026-12-27: for every picture the database points
// at, upload a WebP copy to t1/<path>.webp and a thumbnail to
// t1-thumb/<path>.webp (1 year cache). Never deletes or overwrites originals,
// never writes the database.
import sharp from 'sharp';
const SB = 'https://ebppsgaftzyvftemfeom.supabase.co';
const KEY = process.env.SB_ANON;
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
const SRC = [['items','image'],['world_characters','image'],['creatures','image'],['spells','image'],['pois','image'],['cities','image'],['organizations','image'],['character_attachments','image_url'],['battle_map_assets','image_url'],['character_photo','storage_path'],['field_guide_sessions','blocks']];
const files = new Set();
for (const [t, c] of SRC) {
  const r = await fetch(`${SB}/rest/v1/${t}?select=${c}&limit=5000`, { headers: H });
  if (!r.ok) throw new Error(t + ' ' + r.status);
  for (const row of await r.json()) {
    const v = row[c];
    if (!v) continue;
    const text = t === 'character_photo' ? '/storage/v1/object/public/character-photos/' + v : typeof v === 'string' ? v : JSON.stringify(v);
    for (const m of text.matchAll(/\/storage\/v1\/object\/public\/([^?"'\\)\s<]+)/g)) {
      if (!/^[^/]+\/t1(-thumb)?\//.test(m[1])) files.add(m[1]);
    }
  }
}
async function put(bucket, path, body) {
  const fd = new FormData();
  fd.append('cacheControl', '31536000');
  fd.append('', new Blob([body], { type: 'image/webp' }), path.split('/').pop());
  const r = await fetch(`${SB}/storage/v1/object/${bucket}/${path}`, { method: 'POST', headers: { ...H, 'x-upsert': 'true' }, body: fd });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()));
}
let before = 0, after = 0, thumbs = 0, failed = 0;
for (const f of files) {
  try {
    const [bucket, ...rest] = f.split('/');
    const path = rest.join('/');
    const r = await fetch(`${SB}/storage/v1/object/public/${f}`);
    if (!r.ok) throw new Error('download ' + r.status);
    const src = Buffer.from(await r.arrayBuffer());
    const meta = await sharp(src).metadata();
    const max = bucket === 'character-photos' ? 800 : path.startsWith('battle-map') ? 2200 : 1200;
    const enc = (px, q) => sharp(src).rotate().resize(px, px, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q }).toBuffer();
    let full = await enc(max, 80);
    // An already-small WebP is kept byte for byte: re-encoding it would only lose quality.
    if (meta.format === 'webp' && Math.max(meta.width, meta.height) <= max && full.length > src.length * 0.9) full = src;
    for (const q of [70, 60]) if (full !== src && full.length > src.length) full = await enc(max, q);
    const thumb = await enc(400, 75);
    await put(bucket, 't1-thumb/' + path + '.webp', thumb);
    await put(bucket, 't1/' + path + '.webp', full);
    before += src.length; after += full.length; thumbs += thumb.length;
  } catch (e) { failed++; console.log('FAILED', f, e.message); }
}
console.log('RESULT ' + JSON.stringify({ files: files.size, failed, before, after, thumbs }));
if (failed) process.exit(1);
