#!/usr/bin/env node
// Fails when the guide renderer knows a box category, block type or inline
// class that the component library (js/fg-library.js) does not list.
//   node scripts/fg-component-check.mjs
import { readFileSync } from 'node:fs';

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
console.log(`OK: ${categories.size} box categories and ${types.length} block types are all listed.`);
