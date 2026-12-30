#!/usr/bin/env node
// Keeps the component library (js/fg-library.js) in step with the guide.
// Fails when (1) the renderer knows a box category or block type the library
// does not list, or (2) the code that draws a listed component changed since
// js/fg-component-stamp.json was written. For (2): update that component's
// name and description, then run with --stamp and commit the stamp.
//   node scripts/fg-component-check.mjs [--stamp]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SOURCES } from './fg-component-sources.mjs';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');

await import(new URL('js/fg-library.js', root));
const { COMPONENTS } = globalThis.SccFgLibrary;

const html = read('dm.html');
const schema = JSON.parse(read('js/fg-category-schema.json'));
const categories = new Set([
  ...Object.keys(schema.categories),
  ...Object.keys(schema.$railScope).filter((k) => !k.startsWith('$')),
  ...[...html.matchAll(/b\.category === '([a-z_]+)'/g)].map((m) => m[1]),
]);
const start = html.indexOf('function sccFgRenderBlockRaw');
const renderer = html.slice(start, html.indexOf('\nfunction ', start + 10));
const types = [...renderer.matchAll(/case '([a-z0-9]+)':/g)].map((m) => m[1]);

const listed = (block) => COMPONENTS.some((c) => (c.kind === 'box' || c.kind === 'block') && c.match(block));
const missing = [
  ...[...categories].filter((category) => category !== 'staging' && !listed({ type: 'box', category })).map((c) => `box category "${c}"`),
  ...types.filter((type) => type !== 'box' && !listed({ type })).map((t) => `block type "${t}"`),
];

if (missing.length) {
  console.error('Not in the component library (add to COMPONENTS in js/fg-library.js):\n  ' + missing.join('\n  '));
  process.exit(1);
}

// ── Guide text sizes come from the shared styles (--fg-type-* in css/tokens.css) ──
const ownSizes = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).concat(read('css/fg-interrogation.css'))
  .flatMap((css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)])
  .filter((m) => /scc-fg|scc-int/.test(m[1]) && /(?<![-\w])(font-size\s*:\s*|font\s*:\s*(?:(?:italic|bold|[1-9]00)\s+)*)(calc\()?[\d.]+(px|rem)\b/.test(m[2]))
  .map((m) => m[1].trim().replace(/\s+/g, ' '));
if (ownSizes.length) {
  console.error('Guide text must use a var(--fg-type-*) size from css/tokens.css, not its own:\n  ' + ownSizes.join('\n  '));
  process.exit(1);
}

// ── Fingerprint of the code and styles behind each component ──
const files = {};
const file = (f) => files[f] ?? (files[f] = read(f));
const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n') + '\n' + file('css/fg-interrogation.css');
const rules = [...styles.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map((m) => ({ selector: m[1].trim().replace(/\s+/g, ' '), body: m[2].trim().replace(/\s+/g, ' ') }));
const cases = renderer.split(/\n {4}(?=case |default:)/);

function fn(name) {
  const m = html.match(new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n\\}`));
  if (!m) throw new Error(`fg-component-sources.mjs names ${name}(), which is not in dm.html`);
  return m[0];
}
function source(s) {
  if (s.startsWith('file:')) return file(s.slice(5));
  if (s.startsWith('case:')) {
    const c = cases.find((x) => x.startsWith(`case '${s.slice(5)}'`));
    if (!c) throw new Error(`no ${s} in sccFgRenderBlockRaw`);
    return c;
  }
  if (s.startsWith('.')) {
    // ".x" matches that class only; ".x*" also matches longer names.
    const token = s.replace(/\*$/, '').replace(/[.]/g, '\\.');
    const re = new RegExp(token + (s.endsWith('*') ? '' : '(?![\\w-])'));
    return rules.filter((r) => re.test(r.selector)).map((r) => `${r.selector}{${r.body}}`).join('\n');
  }
  return fn(s);
}

const stampFile = 'js/fg-component-stamp.json';
const old = existsSync(new URL(stampFile, root)) ? JSON.parse(read(stampFile)) : {};
const stamp = {};
const changed = [];
for (const c of COMPONENTS) {
  if (c.hidden) continue;
  if (!SOURCES[c.key]) throw new Error(`Add "${c.key}" to scripts/fg-component-sources.mjs`);
  const print = createHash('sha1').update(SOURCES[c.key].map(source).join('\n')).digest('hex').slice(0, 12);
  if (old[c.key]?.print === print) stamp[c.key] = old[c.key];
  else {
    stamp[c.key] = { print, changed: new Date().toISOString() };
    changed.push(c.name);
  }
}

if (process.argv.includes('--stamp')) {
  writeFileSync(new URL(stampFile, root), JSON.stringify(stamp, null, 1) + '\n');
  console.log(`Stamped. Marked as changed: ${changed.join(', ') || 'nothing'}.`);
} else if (changed.length) {
  console.error(`The drawing code changed for: ${changed.join(', ')}.\nUpdate their name and description in js/fg-library.js, then run\n  node scripts/fg-component-check.mjs --stamp`);
  process.exit(1);
} else {
  console.log(`OK: ${categories.size} box categories and ${types.length} block types are listed, and the library is up to date.`);
}
