#!/usr/bin/env node
// check-before-asking.mjs
// Run this BEFORE asking the DM any question (CLAUDE.md §1 Start item 8).
// It searches the places where an answer usually already lives, so a thread
// does not relay a question from a stale note that live code, live data,
// the map or canon_decisions already answers.
//
// Usage:  node scripts/check-before-asking.mjs <keyword> [more keywords...]
// Example: node scripts/check-before-asking.mjs "at the table" levelup "hit die"
//          node scripts/check-before-asking.mjs Mirrenport
//
// Use 2 to 4 SHORT keywords and synonyms, not a sentence from the note you
// are checking: UI text is often built from pieces, so a full phrase like
// "Roll at the table" misses code that says 'Roll your d'+die+' at the table'.
//
// Paste the "Checked:" line it prints into the question you send the DM.
// If any section shows a hit that answers the question, do not ask.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SB_URL = 'https://ebppsgaftzyvftemfeom.supabase.co';
// Public anon key, same one used throughout this repo (CLAUDE.md §6).
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';

const terms = process.argv.slice(2).filter(Boolean);
if (!terms.length) {
  console.error('Usage: node scripts/check-before-asking.mjs <keyword> [more keywords...]');
  process.exit(2);
}

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dmDocs = path.resolve(repoRoot, '..', 'anavale-dm-docs');
const checked = [];
let hits = 0;

function grepRepo(dir, label, extraArgs) {
  if (!existsSync(dir)) { console.log(`\n## ${label}: not found at ${dir} (clone it to check)`); return; }
  for (const t of terms) {
    let out = '';
    try {
      out = execFileSync('git', ['-C', dir, 'grep', '-n', '-i', '-I', '--max-count=4', '-e', t, '--', ...extraArgs],
        { encoding: 'utf8', maxBuffer: 1 << 24 });
    } catch (e) { out = e.stdout || ''; }
    const lines = out.split('\n').filter(Boolean).map(l => l.length > 220 ? l.slice(0, 220) + '...' : l);
    console.log(`\n## ${label}: "${t}" (${lines.length} lines)`);
    lines.slice(0, 25).forEach(l => console.log('  ' + l));
    if (lines.length > 25) console.log(`  ... ${lines.length - 25} more`);
    hits += lines.length;
  }
  checked.push(label);
}

async function sb(table, select, orCols, label) {
  const or = '(' + terms.flatMap(t => orCols.map(c => `${c}.ilike.*${t.replace(/[(),*]/g, ' ')}*`)).join(',') + ')';
  const url = `${SB_URL}/rest/v1/${table}?select=${select}&or=${encodeURIComponent(or)}&limit=25`;
  try {
    const r = await fetch(url, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    if (!r.ok) { console.log(`\n## ${label}: HTTP ${r.status} (could not check, say so in the question)`); return; }
    const rows = await r.json();
    console.log(`\n## ${label} (${rows.length} rows)`);
    rows.forEach(row => console.log('  ' + JSON.stringify(row).slice(0, 300)));
    hits += rows.length;
    checked.push(label);
  } catch (e) {
    console.log(`\n## ${label}: unreachable (${e.message}); check it another way before asking`);
  }
}

// One call to the database lookup (Supabase function anavale_lookup, 2026-12-17,
// requests c0e7b91e): decisions first, then Field Guide rules, every world
// entity (whole row, so dm_notes and extra_data count), Field Guide sessions
// and open requests. Claude Chat can run the same thing in SQL:
//   select * from anavale_lookup(array['Inkwell']);
async function lookup() {
  const label = 'anavale_lookup (decisions, FG rules, entities, Field Guide, open requests)';
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/anavale_lookup`, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms, max_per_source: 10 }),
    });
    if (!r.ok) { console.log(`\n## ${label}: HTTP ${r.status} (could not check, say so in the question)`); return; }
    const rows = await r.json();
    console.log(`\n## ${label} (${rows.length} rows)`);
    rows.forEach(x => console.log(`  [${x.source}] ${x.title} (${x.status || ''}) ${x.ref}\n      ${String(x.snippet || '').slice(0, 220)}`));
    hits += rows.length;
    checked.push(label);
  } catch (e) {
    console.log(`\n## ${label}: unreachable (${e.message}); check it another way before asking`);
  }
}

console.log(`# Check before asking: ${terms.map(t => `"${t}"`).join(', ')}`);

// 1. Live code. Docs are excluded on purpose: they are history, not the current state.
grepRepo(repoRoot, 'Live code (anavale-wiki, excluding docs/ and *.md)',
  ['*.html', '*.js', '*.mjs', '*.css', '*.json', ':!docs/', ':!data/']);

// 2. Live data: the one lookup first, then the checks it does not cover
//    (finished/declined requests, active_work, map positions).
await lookup();
await sb('requests', 'id,title,status', ['title', 'description', 'notes'], 'requests, all statuses (already built, declined or already asked?)');
await sb('active_work', 'id,item,status', ['item', 'notes'], 'active_work');
await sb('cities', 'id,name,map_coords,player_facing', ['name', 'id'], 'cities (map_coords = drawn on the map)');

// 3. Map notes and lore files.
grepRepo(dmDocs, 'anavale-dm-docs (map README is canon for positions; other files may be stale)', ['.']);

console.log(`\nTotal hits: ${hits}`);
console.log('\nBefore asking: (1) open the live code hits and confirm what the feature does NOW,');
console.log('(2) treat any canon_decisions row with kind decided/rejected as answered,');
console.log('(3) for a place, look at the map (anavale-dm-docs/maps/README.md, /mnt/project-files/maps/),');
console.log('(4) a gap list, spec, handoff or code comment is a claim to verify, never a reason to ask on its own.');
console.log(`\nChecked: ${checked.join('; ')} for ${terms.map(t => `"${t}"`).join(', ')}.`);
