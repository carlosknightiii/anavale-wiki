# CLAUDE.md — Anavale Wiki Project
*Auto-loaded by Claude Code at session start. Last updated: Dec 17 2026 (source reorganization: Supabase is the single home for facts and decisions, `anavale_lookup` is the one search, §2 and §12 moved to `docs/claude-md-history.md`).*
*As of Aug 25 2026, the Decision Log is split across per-subsystem files in `docs/` (Field Guide, Combat, Character Sheet, Spell System, General) instead of living entirely in this file — this file itself now holds only the universal sections (1–12) plus a short index (§13) pointing to each. If you're looking for a specific subsystem's history, go straight to §13, not the old single-log habit.*

**Look things up in one call first:** `select * from anavale_lookup(array['<keyword>'])` in Supabase (or `node scripts/check-before-asking.mjs <keyword>`) searches DM decisions, Field Guide rules, every world entity including `dm_notes`, Field Guide sessions and open requests at once, decisions first. Supabase is the single home for facts and decisions; docs in this repo and `anavale-dm-docs` are history unless the source map says otherwise.

**Where to look for what:** `docs/source-map.md` says which source is authoritative for each kind of fact (Supabase `canon_decisions` first for any DM decision) and which docs are stale. Read it before trusting any doc in this repo or `anavale-dm-docs`.

**Tool roles:**
- **Claude Code** — all file edits, git operations, debugging
- **Claude Chat** — planning, strategy, review
- **DM Tools → Supabase** — all world/content/session data changes

**What lives where (never duplicate here):**
- World lore, nations, creatures, session notes → search `anavale-dm-docs` in project knowledge
- Character system spec, SCC state, stage structure → search `docs/` in project knowledge
- Code state → read the actual file before every edit

**Feature requests & bug reports:**
The Supabase `requests` table (`title`, `description`, `area`, `status`, `source`, `notes`) is the single, live tracker for every DM feature request and bug report — real `status` values in use: `not-started` / `in-progress` / `blocked` / `needs-decision` / `declined` / `in-qa` / `approved-pending-push` / `approved-and-pushed` / `pushed-not-qa-approved` (`declined` means the DM decided against building it — distinct from `not-started`, so it stops showing up as open work, and distinct from the built/approved states, so it isn't misrepresented as shipped; see §6 for what the last four states each mean — never treat any of them as interchangeable with a plain "done"). This list must never be copied into CLAUDE.md, a chat, a handoff doc, or any other file as text — Supabase is the only copy. A duplicate anywhere else just goes stale the moment the real one changes.
Every new row must also set `size` — `small` / `medium` / `large`, `unknown` if it genuinely needs investigation before it can be sized at all, or `n/a` for an item that's already finished.
Notes fields (`active_work.notes`, `requests.notes`, `requests.description`) are append-only. Replace one only as a deliberate consolidation, and only after saving the original text first (e.g. into the relevant `*_backup`-style row or the report).

---

## 1. Every Session

**Start:**
1. Run `git log --oneline -5` and report HEAD before doing anything else.
2. Search project knowledge for any file or function before touching it.
3. If what you find in the file conflicts with project knowledge, stop and say so.
4. Never answer from memory or assumption — read the file first.
5. Before starting new work: check `git worktree list` / `git diff --stat main...<other-branch>` for parallel work on the same files, **and** check Section 3 (⚠ Pending / Blocked) for a known blocker already sitting on the same file/area. Flag either before proceeding.
6. Every new task — including deferred features and future SCC UX edits — gets its own fresh worktree, created when that work actually begins. Never reuse a worktree from a task that's already merged, completed, or removed, even if it's named in old chat history or a handoff doc — always create a new one. Name each worktree for what it's actually doing (e.g. `anavale-wiki-combat-encounters`, not `anavale-wiki-2` or a reused old name), so it's unambiguous from the name alone which task it belongs to.
7. Log the ask before acting on it. The FIRST action on any new, distinct DM ask is that ask having its `requests` table row — Chat normally creates it and passes its ID in the prompt, in which case Code only UPDATES that row and never inserts a second row for the same ask; Code inserts a row only for a new ask that arose inside the Code session and has none yet. The row must exist — before the content edit or the code prompt that fulfills it, not a follow-up done afterward and not skipped because the ask is small or quick enough to "just do." This applies identically to direct content edits (Supabase writes) and code work — the requests table is not just for things that go to Code. If a message is clearly a refinement of something already logged earlier in the same session (e.g. "no, bigger" right after a change), update that existing row's notes instead of creating a duplicate — but it must still be logged, never left untracked. (Closes a real gap: roughly 25 real content requests from a single session were completed correctly but never logged as their own row, because logging had only ever been tied to work that went to Code.)
8. **Verify before asking the DM anything (standing rule, 2026-12-17).** Before any question goes to the DM, run `node scripts/check-before-asking.mjs <2-4 short keywords>` (or, without a shell, `select * from anavale_lookup(array['<keyword>'])` in Supabase) and read what it finds: live code (excluding `docs/`), the `anavale_lookup` database search (decisions, Field Guide rules, every entity incl. `dm_notes`, Field Guide sessions, open requests), `canon_decisions`, `requests`, `active_work`, `cities.map_coords`/`pois`/`world_characters`, and `anavale-dm-docs`. For any place or distance, also look at the Inkarnate map (`anavale-dm-docs/maps/README.md`, the overlays in project files `maps/`). Then: (a) if live code, live data, the map or an active `canon_decisions` row already answers it, do not ask; act on the answer, or tell the DM what is already there if they asked; (b) if it is still open, ask, and put one "Checked:" line in the question naming what was checked and what it showed; (c) a gap list, spec, handoff, audit finding, decision-log entry or code comment is a claim to verify, never a reason to ask on its own, and when one turns out wrong, fix or mark it historical in the same turn. A question relayed from another thread or an audit gets the same check before it reaches the DM. (Closes a real gap: on 2026-12-17 the DM was asked about level-up HP rolling and Situational attachments, both already built, and where Mirrenport and Bumbleton are, both already on the map, because an audit copied questions from a stale gap list and a stale code comment without checking live state.)
9. **A world decision updates every affected place, in the same turn (DM rule, 2027-01-02).** Lore, story, history, leaders, faiths, culture, places, people: write the `canon_decisions` row, then update each affected entity record, the wiki (including any copies held in code; the timeline is read from the database), the most recent session's Field Guide, the rest of DM Tools (quests, DM notes, combat setup), character sheets when a player character is touched, and live lore documents (a HISTORY-banner doc gets a short correction only where it now contradicts). Search for the old wording afterwards, and report what was updated and what was left and why. Player-facing places get only what players already know; drafts update nothing. The database lists the affected places in `world_sync_items` (routine ones are handled without the DM; only rows given a `question` show in DM Tools, Manage, Needs You); an item clears when its record changes, or is set to `left` with a reason. Check it before calling the decision done. To read world canon of one kind: `select * from anavale_canon('history')` (or `leaders`, `faiths`, `culture`, `decisions`, `open`).
10. **Avoid drafts (DM rule, 2027-01-02).** Finish it, or ask the one question that blocks finishing it. If something must be a draft (a doc, page, guide or file holding unapproved content), its very top says **DRAFT** in big bold red letters. Where colour is not possible, the first line is a large bold `# DRAFT` heading. Remove the marker only when the DM has approved it.

**End (standing requirement — do not wait to be asked):**
1. Append an entry to the appropriate `docs/decision-log-*.md` file (date, what changed, why) — see §13's index for which file covers which subsystem; genuinely cross-cutting work goes in `decision-log-general.md`. If the work made a standing build, rule or process decision, also add it as a `canon_decisions` row (`area` build, table-rules or process) in the same turn, so `anavale_lookup` finds it; the decision-log entry is the narrative, the row is the record.
2. Update "Current Focus" below to reflect what comes next.
3. If any rule turned out to be wrong or incomplete, correct it here and commit.
4. If a new bug pattern was discovered, add it to the relevant `docs/decision-log-*.md` file (see §13).
5. If a branch merged to `main` this session: check Section 3 (⚠ Pending / Blocked) — does anything there just become unblocked? If so, flag it to the DM in this session's summary and move it to Next Priorities.
6. Whenever you finish and push work, do both of these without being asked: (a) if it corresponds to an item in the Supabase `requests` table, update that item's `status` yourself (same anon key/URL already used everywhere else in this codebase) as part of finishing the task — don't leave it for the DM to remember; (b) if it's something the DM would want to check themselves (a UI change, a fix, a new feature), end the report with the exact local link to view it — the real port number of whatever server is actually running, the exact path (e.g. `/sheet/index.html?token=...`), and which folder/branch it's serving from. Your own in-app browser verification is not a substitute for (b) — give the DM a real, clickable link every time.

**Feature branches don't touch CLAUDE.md:**
While working on a feature branch, skip End items 1–4 (Decision Log, Current Focus, self-correction edits, new-bug-pattern logging) entirely — write nothing to this file, not even a small entry. Every branch inserting at the same anchor point (the top of the Decision Log, the top of Current Focus) is what causes merge conflicts when several branches land close together, even when the actual code never overlaps. Instead, state clearly in the final report to the DM everything that would have gone into the Decision Log and Next Priorities — same content, same detail, just not committed to the file yet. Once a batch of parallel branches has finished merging into `main`, one follow-up consolidation pass — on the designated `Anavale-wiki-MAIN-3` worktree — adds that whole batch's entries to CLAUDE.md in a single commit, directly on `main`, where no merge conflict is possible since nothing else is touching the file at that point.

**A removed worktree's session is gone — route follow-ups to `Anavale-wiki-MAIN-3`, not back to it:**
Once a Code session removes its own worktree, that session is done — its folder no longer exists, so it cannot receive any further prompts, no matter how small the follow-up. Any work that comes up after a worktree removal (deleting the now-unused remote branch, any other cleanup) always goes to the designated `Anavale-wiki-MAIN-3` worktree instead, never back to the session that just removed itself.

**Check for an existing service before reaching for a new one:**
Before creating or suggesting any new third-party account, service, or external dependency, check whether an existing one already used by this project (Supabase, GitHub, ElevenLabs) can do the job instead. Never default to a new service without checking first. If it's genuinely unclear whether an existing service covers it, say so and ask, rather than defaulting to something new.

**Every Code report ends in exactly 5 lines:** (1) what changed, (2) commit hash, (3) how it was actually checked, (4) what is NOT done, (5) row ID(s) updated (`requests` and/or `active_work`).

**When to merge without asking (DM rule, 2026-12-23):** minor UI/UX improvements get tested, merged and pushed without waiting for the DM, who does not want to run a local preview for them. Report what changed and the live URL afterwards. Full page redesigns, new pages and large features are never merged or pushed to `main` without the DM's approval. If it is unclear which one a change is, treat it as large and ask. Skipping the wait is not DM sign-off: the `requests` row still goes to `pushed-not-qa-approved`.

**On "merge it":** Code does all of this in one step, without further prompting — merge to `main`, push, verify merge status (`git merge-base --is-ancestor <branch> main` plus an empty `git diff --stat main...<branch>`), remove the worktree, delete the branch (local and remote, if it exists there), and update the affected `requests`/`active_work` rows.

**Renaming a session:** use the `set_session_title` tool with `session_id` `"self"`.

---

## 2. Current Focus

Not kept in this file. What is in progress lives in Supabase `active_work`; requests and bugs in `requests`. The old Current Focus log (frozen Sep 18 2026) and the Next Priorities list were moved verbatim to `docs/claude-md-history.md` on 2026-12-17.

---

## 3. ⚠ Pending / Blocked

*Work that's incomplete because of an external dependency — a branch merge, an open DM decision, a schema change someone else owns — not just unstarted backlog (that's Next Priorities, above). Two standing habits attach to this section:*

1. ***Check on merge.*** *Whenever any branch merges to `main`, check this section before calling the merge "done" — does anything here just become unblocked by what landed? If so, flag it to the DM directly in that session's summary (don't wait to be asked), and move the item to Next Priorities — don't leave it here once it's no longer blocked.*
2. ***Check before starting.*** *Before starting new work that touches a file/area named here, check this section first — same standing habit as the parallel-worktree overlap check, extended to also catch "is there a known blocker already sitting on this exact area."*

*(Currently empty — the one item previously logged here, a DM Tools admin form for spell grants, is resolved: see 2026-08-17 "Round 2 Revisions" in the Decision Log. The DM decided on a bigger model change than just an `extra_learnable_spells` editor — spells are now DM-assignment-only end to end, no player self-serve at all — and the DM Tools Players page (`dm.html`, on the `anavale-wiki-scc-ux` branch) now has a real "✎ Edit" → Spell Assignment flow covering it, built extensibly for future non-spell sections.)*

---

## 4. Repo & Deployment

**Local path:** `Documents/DND/Anavale/anavale-wiki/`

    Documents/DND/Anavale/
    ├── anavale-wiki/          ← this repo (public git)
    ├── anavale-dm-docs/       ← private git repo (DM spoiler files)
    └── anavale-assets/        ← non-git large files (mockups, world art, etc.)

**GitHub repo:** `github.com/carlosknightiii/anavale-wiki`

**Live URLs:**
| URL | Purpose |
|---|---|
| `https://carlosknightiii.github.io/anavale-wiki` | Player-facing wiki |
| `https://carlosknightiii.github.io/anavale-wiki/dm` | DM Tools (`anavale-dm`) |
| `https://carlosknightiii.github.io/anavale-wiki/character` | Character creator |

**Git push sequence:**

    cd Documents/DND/Anavale/anavale-wiki
    git add -A
    git commit -m "..."
    git push

**Pre-push syntax check (Node v24 — `node --check` does not work on .html files):**

    node -e "require('fs').readFileSync('dm.html','utf8')" 2>&1

Returns nothing = safe. Throws = fix before pushing.

**Local dev skips the DM password gate (ANV-38):** `dm.html` served from exactly `localhost`, `127.0.0.1`, or `[::1]` opens straight into DM Tools (the red LOCAL DEV BUILD banner stays visible). Code sessions can therefore verify DM Tools UI themselves in the Browser pane — never ask the DM to sign in for a local check. The live github.io site and any other host (LAN IPs, `*.localhost`, lookalike domains) still require the password. `/character` and `/sheet` have no password gate, so nothing changed there.

**CDN propagation delay:** GitHub Pages can take 5–15 minutes after a successful push. Before concluding a fix didn't land:

    curl -s "https://carlosknightiii.github.io/anavale-wiki/dm.html" | grep -c "FUNCTION_OR_STRING"

Count 0 when it should be 1+ = CDN hasn't propagated. Wait 5 minutes, re-run. Never write a new fix based on browser behavior without confirming via curl first.

**Site crash recovery:**

    git log --oneline -10
    git reset --hard <last-known-good-hash> && git push origin main --force

Use `git reset --hard`, not chained `git revert`. Chained reverts create indeterminate state.

**Git lock error:** `rm -f .git/index.lock` before retrying. Never force-push to resolve a lock.

---

## 5. Architecture

**Code changes → git push.** HTML, CSS, JS files only.
**Content changes → Supabase only. Never git push for content.** (Pictures are the one exception: see the new-pictures rule under Egress rules, §9.) The `data/*.js` files are legacy seeds — not the source of truth. Never read from them in new code.

**Key files:**
| File | Notes |
|---|---|
| `dm.html` | DM Tools + SCC. Most complex file. Always stale — Rule C1 applies. |
| `character.html` | Character creator shell. Potentially stale every session. |
| `css/character.css` | Character creator styles. Potentially stale. |
| `js/character.js` | Character creator logic. Potentially stale. |
| `sheet/index.html` | 6-line shell that loads the live sheet from `sheet/next/v2/`. The classic sheet code is `sheet/classic.html`. |
| `js/wiki.js` | Wiki render logic. |
| `js/router.js` | Client-side routing. |
| `css/tokens.css` | Single source of truth for all design tokens. No `:root` blocks anywhere else. |
| `index.html` | Player-facing wiki shell. |

**The five always-stale files:** `dm.html`, `character.html`, `css/character.css`, `js/character.js`, `sheet/classic.html` and `sheet/next/v2/`: read the current file state before every edit. Never assume. Never use project knowledge as a substitute for reading these files.

---

## 6. Supabase

**URL:** `https://ebppsgaftzyvftemfeom.supabase.co`
**Anon key:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg`
**Region:** us-east-1 · Free tier, kept alive by GitHub Actions daily (targets `species` table, exits 1 on non-200).
**Supabase MCP** is connected to Claude Chat — query the DB directly without the DM pasting anything.

**Tables (world):** `regions` · `nations` · `cities` · `creatures` · `organizations` · `world_characters` · `pois` · `religions` · `items` · `spells` · `species` · `quests` · `classes` · `backgrounds` · `languages` · `conditions` · `world_concepts` · `location_entity_presence` · `vendor_stock` (per-vendor shop stock)
**Tables (player):** `player_characters` · `character_sheet` · `inventory` · `character_notes` · `character_photo` · `character_attachments` (companions/attachments) · `visited_locations` · `xp_awards` (XP log; `character_sheet.xp` is its trigger-kept sum, `level_ready_for` is the DM's level-up switch, XP never changes level)
**Tables (session):** `session_notes` · `quest_progress` · `session_note_entries` (tagged notes) · `field_guide_sessions` (Field Guide document blocks) · `field_guide_qa_checkpoints` · `field_guide_content_rules` · `session_opening_player_context` · `player_decisions` · `combat_encounters` · `battle_map_assets` · `session_flow_marks` (DM-only Session Flow page, `session-flow.html`: the one table that page writes; it otherwise only reads)
**Tables (tracking):** `active_work` · `requests` · `canon_decisions` (story/lore decision record) · `campaign_timeline` (DM-only day tracker Claude maintains: check before writing scenarios, add new events; searched by `anavale_lookup`)
**Tables (other — backups):** `field_guide_sessions_backup` · `world_characters_backup` · `quests_backup` · `dm_notes_backup` (`table_name`, `row_id`, `row_name`, `dm_notes`, `backed_up_at`, `reason`: old `dm_notes` text, saved before a rewrite; RLS on, no anon access)
**Storage:** `world-images` (public) · `character-photos` (public)

**`active_work`** (`id`, `item`, `location`, `status`, `notes`, `updated_at`) — real-time in-progress/blocked/approved state. Its `status` is a DIFFERENT set from `requests.status`: `in-progress` / `ready-for-review` / `merged-not-approved` / `approved` / `done` / `abandoned` / `archived` (`in-qa` is rejected here). General session state only, never a specific tracked item's status (that's `requests`) — check it before starting any new work. Takes priority over `requests` when the two disagree, since it's updated live during a session while `requests` reflects the last time that specific row was touched.

**`canon_decisions`** (`id`, `topic`, `decision`, `kind`, `status`, `session_number`, `entities` text[], `where_it_lives`, `source`, `supersedes`, `decided_at`, `created_at`): the single record of story, lore and quest decisions, so none live only in a chat or thread. `kind` is `decided` / `rejected` / `open` (an open row is a conflict or question waiting on the DM). Every decision made anywhere gets a row in the same turn, plus the fact itself, in plain current words, in the affected entity's own `dm_notes` (see the `dm_notes` rule below). A changed decision marks the old row `status='superseded'` and the new row points at it via `supersedes`. Query it before writing content that touches an entity, and never contradict an active row without asking the DM.

**`requests`** (`id`, `title`, `description`, `area`, `status`, `source`, `notes`, `size`, `priority`, `created_at`, `updated_at`) — the single, live tracker for every DM feature request and bug report (see §1 Start item 7). Both `status` and `priority` are free-text columns, not DB-enforced enums — the values below are the real, current convention, not a schema constraint.
Real `status` values: `not-started` / `in-progress` / `blocked` / `needs-decision` / `declined` / `in-qa` / `approved-pending-push` / `approved-and-pushed` / `pushed-not-qa-approved`. The last four distinguish *built* from *verified* from *approved* — never treat any of them as interchangeable with a plain "done." A merge is not DM approval; default to `pushed-not-qa-approved` unless sign-off is explicitly confirmed in conversation (see the Aug 25 `0eccbc9` merge, done on this exact point).
Real `priority` values: `blocking` / `important` / `polish`.

**RLS:** All world tables have anon SELECT enabled. Wiki filters `player_facing` at render time. Every public table must have RLS enabled — enable it on any newly created table (`field_guide_content_rules` was caught without it by a Supabase alert and fixed Oct 2026).
**`dm_notes` is table guidance, not a log (DM, 2026-12-21):** every entity's `dm_notes` renders in DM Tools as the DM's Notes box, so it holds only what helps at the table: secrets, plans, how to run the NPC or place, prices, DCs, open questions in plain words. Never write dates, `[YYYY-MM-DD]` stamps, request or canon ids, "approved by"/"Claude draft" status, file paths, column or table names, "row created so"/"moved here" process talk, or saved original field text into it. When a fact changes, rewrite the note to the current truth instead of appending; provenance lives in `canon_decisions` (`source`, `decided_at`), and old text goes to `dm_notes_backup` (or `world_characters_backup` / `quests_backup` / a project file) before the rewrite. `anavale_drift_check()` check 6 (`build-log-in-dm-notes`) flags any violation.
**`read_aloud` column:** Present on `world_characters`, `cities`, `pois`, `creatures`, `items`. On an entity it is a GENERAL description of the thing, never a specific first-meeting or beat-specific scene. DM Tools quick lookup renders it below the entity's name and base info (ANV-40).
**Companions are world entries (standing rule, 2026-12-10):** every companion (any creature or character/NPC `character_attachments` row: pet, mount, familiar, bonded creature) must point at its own `world_characters` row (`attachment_type 'character'`, category `creature-notable`, tag `companion`, species linked via `associated`). Never leave a companion as a bare attachment or a link to its species `creatures` row. `dm.html`'s `sccEnsureCompanionEntry()` enforces this on every write path; any new path that writes `character_attachments` must call it too. See `docs/decision-log-general.md` 2026-12-10.
**`session_scenarios` jsonb:** On `session_notes` — read by SCC Live Session tab accordion.

**`field_guide_sessions_backup`** (`id`, `session_number`, `blocks` jsonb, `backed_up_at`, `reason`) — snapshot table for `field_guide_sessions`. Insert a copy of the current row here before any large batch edit to `field_guide_sessions` (not per-edit — before a batch), so a bad rewrite has a real point to revert to.
**`world_characters_backup`** (`id`, `character_id`, `data` jsonb, `backed_up_at`, `reason`) — same snapshot pattern, for `world_characters`. Insert a copy of the current row before any large batch edit.
**`quests_backup`** (`id`, `quest_id`, `data` jsonb, `backed_up_at`, `reason`) — same snapshot pattern, for `quests`. Insert a copy of the current row before any large batch edit.
**`field_guide_qa_checkpoints`** (`id`, `session_number`, `section`, `status`, `notes`, `updated_at`) — per-section Field Guide QA status. Replaces tracking QA progress as a single free-text note in `active_work`; check this table for the real current shape of QA progress before assuming a session's read-through state from a narrative summary.

---

## 7. Debugging Rules (D1–D9)

**D1 — 2-attempt hard limit (non-negotiable).** If a fix fails twice, STOP. Do not write a third variation. Something is wrong with the diagnosis, not the fix. Say: *"I have reached the 2-attempt limit. I will not write another fix until I have read the exact current state of the broken code and identified the specific line that is wrong."*

**D2 — Diagnose before touching anything.** Read the actual broken code. Identify the exact line that is wrong and state precisely why it produces the observed behaviour. If uncertain, say so.

**D3 — Fix in one shot.** Once the root cause is identified, write one targeted fix. Do not patch symptoms.

**D4 — "Stop. Think. One fix."** When the DM writes this: halt all iteration. Re-read relevant code from scratch. State the root cause in plain English. Write one fix. Do not explain previous attempts.

**D5 — "Rewrite from first principles."** When the DM writes this: discard all accumulated edits. Write a clean version from scratch.

**D6 — Never answer without evidence.** Before answering any question about the project — code, UI, file structure, feature behavior — read the file or search project knowledge first. If the answer cannot be confirmed, say "I don't know — let me check."

**D7 — When the DM corrects a factual claim:** Stop immediately. Do not defend the previous answer. Correct the record in the Decision Log before writing any code.

**D8 — When a testing tool proves structurally unable to verify something, say so the first time, then loop in the DM immediately.** Example on record: a sandboxed browser tool that converts `target="_blank"` clicks into same-tab navigation instead of a real, inspectable new tab — no amount of retrying, different click techniques, or `window.open()` variants makes it capable of that specific check. The moment a limitation like this is confirmed (not suspected — actually tried and hit), say so plainly and ask the DM for one concrete, real verification step. Do not spend a second or third round writing another fix and re-running the same approximated/partial test as if it might now pass — a tool that structurally cannot observe the thing in question won't observe it any better on attempt three. Loop in the human check as soon as the ceiling is confirmed, not after exhausting further code changes against it.

**D9 — "Verified live" or "confirmed working" must be backed by real evidence in the report, not a summary assertion.** For a UI/rendering claim, that means the literal text or state actually observed on screen — not "confirmed working." For a data claim, the actual query result — not "confirmed correct." If genuinely unable to produce that evidence for something (see D8), say so plainly instead of writing a confident-sounding summary anyway. This is the mirror-image failure to D8: D8 is about a tool that can't verify; D9 is about writing "verified" without ever actually producing the check. On record: the same box-category-chip bug was reported fixed and verified six times across one project before an actual per-item, evidence-based check (paste what you literally see for each of N things, not a paragraph claiming they all pass) finally caught that most of the "verified" instances never were.

---

## 8. Site Integrity Rules (C1–C6)

**C1 — Read dm.html before every edit. No exceptions.** Read the current state of the target function with line numbers before writing any replacement. Project knowledge is never sufficient.

**C2 — No literal emoji in JS strings.** All emoji and special characters inside JS string literals in HTML files must use `&#decimal;` entities or `\uXXXX` escapes. A single literal emoji produces `Uncaught SyntaxError: Invalid or unexpected token at dm:1:1` — crashing the entire page with no useful error message.
- Safe: `&#128203;` · `—`
- Unsafe: literal 📋 or — inside a quoted JS string

**C3 — Pre-push confirmation for dm.html.** Before any dm.html push, show the diff and confirm: no literal emoji in JS strings, no unmatched quotes.

**C4 — Site crash recovery: `git reset --hard`, not `git revert` chains.** See Section 4.

**C5 — Rejected diagnosis is confirmed wrong. Stop completely.** If the DM says a diagnosis is wrong, stop all iteration. Read the actual current code state. State the new diagnosis with the specific line and reason. Write one fix only after the new diagnosis is confirmed.

**C6 — A change to shared rendering logic must re-verify every feature that mechanism affects, not just the one it was meant to fix.** If a change touches a chip/badge system, a shared layout component, thumbnail rendering, or any other mechanism multiple already-shipped features depend on, explicitly check the *other* consumers of that mechanism too, and say in the verification report that this was checked — not just the one thing the ask named. An item already marked `approved-and-pushed` in `requests` is not immune to a later shared-mechanism change breaking it silently; approval reflects the state at the time it was checked, not a guarantee against regressions introduced afterward.

---

## 9. Code Authoring Rules

**Field Guide component library (standing rule, DM, 2026-12-30):** "if either you or a thread make changes to existing components in the library or create new one, the Library must always be updated to reflect it." The library is `dm.html?components` (`js/fg-library.js`) and is the source of truth for guide components. Any change to how a Field Guide component looks or behaves, and any new block type, box category, add-on field or inline class, updates the library **in the same change**: its entry in `COMPONENTS` (name, description, match), a new component's row in `scripts/fg-component-sources.mjs`, then `node scripts/fg-component-check.mjs --stamp`, committing `js/fg-component-stamp.json`. Run `node scripts/fg-component-check.mjs` before every push that touches `dm.html`, `js/` or `css/`; GitHub also runs it on every push. The stamp marks an approved component "changed since you approved" for the DM. Never stamp without reading the description of each component it names.

**DM run-through (standing rule, DM, 2026-12-31):** whenever a session guide, a scene or scenario cards are built or reworked, play it as the DM at the table before calling it done: `node scripts/dm-run-through.cjs --session N --from <h2 id>`, then the played half in `docs/dm-run-through.md`, then report what would stall the game and fix it.

**Animation standard (standing rule, DM, 2026-12-31):** every new or reworked animation anywhere (wiki, DM Tools, sheets, creator, desktop and phone) follows this. It extends the 2026-12-30 "motion on every interaction" rule. `js/motion.js` loads on every page and already animates press, open, close and move, so check what it does before adding anything, and never animate the same thing twice.

*Performance*
- Animate `transform` (or `translate`, `scale`, `rotate`) and `opacity` only. Never animate `width`, `height`, `top`, `left`, `margin`, `padding` or anything else that changes layout, including to expand or collapse: change the layout once, then fade or slide the new content in and glide the neighbours with `translate`. If that cannot look right, ask the DM before animating layout.
- A colour change on a small control may transition (it repaints but does not move the page). Never animate `box-shadow` or `blur`: put the bigger shadow on a pseudo-element and fade its `opacity`.
- Never write `transition: all` or use `var(--transition)` in new code: name the properties. Never animate a CSS variable.
- A hidden layer gets `opacity: 0` and `pointer-events: none`, then `visibility: hidden` or `inert` once faded, so it cannot be tabbed to or read aloud.
- Use CSS transitions, CSS keyframes or `element.animate()`. No new animation or scroll library without asking the DM.
- Scroll reveals use `IntersectionObserver` or CSS scroll-driven animation (with a working page where unsupported), never a scroll listener. Stop loops that are off screen.
- `will-change` only just before an animation that stutters, removed after. No `translateZ(0)` on everything.

*Feel*
- No `linear` or plain `ease` (a spinner or a progress sweep may be `linear`). Arrivals use the spring in `js/motion.js` (`SPRING`), glides `cubic-bezier(0.32, 0.72, 0, 1)`, exits `cubic-bezier(0.4, 0, 1, 1)`.
- Timing: press about 110ms, entrances 250 to 450ms, exits 200 to 300ms (faster than entrances). Nothing waits on an animation before it responds to a tap.
- Several items arriving together stagger about 30ms apart, capped at about 6 steps. Split headline text keeps its full text readable to screen readers.
- With GSAP, if it is ever approved, put shared `duration` and `ease` in the timeline's `defaults`.
- Under `prefers-reduced-motion: reduce`, drop movement, scaling, parallax and loops, and keep a gentle opacity fade.

*Where motion belongs* (it must explain something: what was tapped, what changed, where it went)
- Buttons and icons: press and hover feedback, small icon moves, an optional ripple built from `scale` and `opacity`. Hover effects never carry information, because phones have no hover.
- Loading: a loader that shows progress or activity, only while something is really loading.
- Page, section and state changes: fades, slides and wipes between pages, menus, popups and accordions; reveals on scroll; scroll storytelling and parallax only where a page tells a story, never in DM Tools at the table.
- Illustrations and logos: hero and onboarding moments only, not on working screens.

*Check before calling it done:* watch it in a real browser at phone width and desktop, with reduced motion on and off, and scrub it in DevTools' Animations panel. For anything large or looping, record the Performance panel with 4x CPU slowdown and confirm no layout work per frame.

**Claude Code prompts containing code blocks:**
Always use a bash heredoc when writing file contents that include backtick code blocks. Never wrap such a prompt in a fenced code block — inner backticks will break the outer fence and content will be silently dropped.

    cat > filename.md << 'ENDOFFILE'
    ...content with any backticks, code blocks, special characters...
    ENDOFFILE

**JS strings (all files):**
- Never use literal emoji in JS strings — use `&#decimal;` or `\uXXXX` (mirrors C2)
- When running sed or regex replacements, always show the diff before committing

**CSS (`character.css`, `tokens.css`):**
- Define `:root` tokens before any component rules
- No inline `style=` attributes — all styles go in character.css
- No raw `rgba()` or hex in rules — every color references a CSS variable (exceptions: `:root` definitions and canvas JS strings)
- Semantic variable naming: `--char-card-bg` ✓ · `--char-dark-blue` ✗
- Shared elements use shared classes — no one-off cosmetic classes
- No duplicate rules — edit the existing rule, never add a second copy
- Only add a new variable when the value appears in more than one rule

**Egress rules (standing, 2026-12-27). Background and numbers: `docs/egress.md`.** The free plan allows 5 GB of cached egress a month and pictures use it.

**Why (DM, 2027-01-01):** Supabase's free plan stops at 5 GB of cached egress a month and pictures were using it up. GitHub Pages allows about 100 GB a month (soft limit) at no cost; its limit to watch is 1 GB of published site. Database pictures therefore live in `media/`. Web pages cannot safely write to GitHub (a write key in a public page could be taken by anyone), so DM Tools uploads, battle maps and player portraits still go to Supabase.

**New pictures go to the website, not Supabase storage (DM, 2027-01-01).** Add them with `python3 scripts/add-picture.py <file> <folder> <entry id>`, commit, publish (a new picture is a minor change), confirm the address loads, then set it on the row. Never upload a new picture to Supabase storage yourself and never run `scripts/bulk-image-upload.mjs` for one. Steps and exceptions: `docs/egress.md`.

**Test browsers never download real pictures (standing rule, 2026-12-27):**
Any automated or headless browser (Playwright and the like) must answer Supabase Storage picture requests with a placeholder before opening a page, on localhost and on the live site alike. A fresh test browser has nothing cached, so every run downloads every picture again, which most likely drove the December 2026 cached egress overrun.

    const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await context.route('**/storage/v1/object/public/**', r => r.fulfill({ contentType: 'image/png', body: PIXEL }));

Where a layout or screenshot needs something visible, serve a local placeholder file of the right shape. Load a real picture only when the picture itself is what is being checked, and then only that one. Do not use `curl` or a script to re-download the whole picture set.

Also:
- **No bulk downloads.** Never script a download of the whole picture set, or a large part of it, without telling the DM the size and getting a yes.
- **Every new upload path** resizes and converts to WebP (`compressToWebP`, `anvCanvasToWebP`), sets `cacheControl` to `31536000`, and for pictures shown in lists stores the file under `t1/` with a `t1-thumb/` copy (`anvMakeThumb`, `js/img-thumb.js`).
- **A replaced picture gets a new address** (a new name or `?v=` stamp), because browsers keep the old one for a year.
- **Showing pictures:** `loading="lazy"`; small and list views use `anvThumb()`; never preload a whole set.
- **Never link an original** (a storage path outside `t1/`) from new code or data.
- **Data:** do not fetch the same table twice on one page, and do not add a new whole-table fetch when a filtered one will do.
- **Storage limits** (images only, 5 MB) stay unless the DM says otherwise.
- **After a heavy build or testing day**, check "Cached Egress per day" on the Supabase Usage page. Over about 500 MB in a day: tell the DM and look at Observability, Storage the same day, because those records last only 1 day.

**Tooltips (`character.js`, `character.html`):**
- Always `data-tip`, never `title` — `title` triggers native browser tooltip
- `initTooltips()` is an empty stub — use `wireTooltip(el)` directly
- Static HTML wires automatically on DOMContentLoaded
- Dynamic content must call `wireTooltip(el)` per element after rendering

**Positioning (`character.html`):**
- Always `position: sticky` — never JS scroll listeners for sticky behaviour
- `body.char-page` has `overflow-x: hidden` which breaks `window.scrollY` in Chrome/Safari
- Before adding any `position:fixed` or `position:absolute;inset:0` element: confirm z-index, confirm `pointer-events:none` unless interaction required, confirm it will be removed from DOM after use

**z-index ladder:**
| Element | z-index |
|---|---|
| Tooltips | 99999 |
| Confirmation overlay | 200 |
| Return banner | 100 |
| Sticky HUD (Stage 4) | 90 |
| Sticky Stage 3 panel | 50 |

**Modals (classic sheet, `sheet/classic.html`):**
- All modals must be injected into `#cs-modal-root` — a direct sibling of `<main id="cs-main">` inside `<body>`
- Never build modals as part of `renderCharacter()`'s HTML string
- Reason: `.cs-wrap` has a `cs-fadein` animation with `forwards` fill-mode — any `animation`, `transform`, `filter`, or `perspective` on an ancestor creates a new containing block for `position:fixed` descendants, breaking them silently. Symptom: modal appears at the top of the page regardless of scroll position.

**Canvas (`welcome.html`):**
- Partition animation text is drawn via `drawText(p)` — never via HTML/CSS
- Never add HTML elements inside `#partition-sticky`

**Field Guide inline content treatments (`dm.html`):**
- Any inline visual treatment for content — a DM-only aside, stage-direction, comedy, a skill check, anything that needs to visually read differently from plain prose — must be a real, named CSS class (e.g. `.scc-fg-aside`, `.scc-fg-stage-direction`, `.scc-fg-comedy-inline`, `.scc-fg-check`), never a one-off inline `style=` attribute.
- Any label text that treatment implies (e.g. "(DM-Only)", "(Read Aloud)") must be auto-injected by that class — a CSS `::before { content: ... }`, same mechanism `.scc-fg-aside` and `.scc-fg-stage-direction` both use — never hand-typed into the content itself. Hand-typed labels drift out of sync with the styling and can't be bulk-recolored/relabeled later without touching every instance of content.
- Before building a new treatment, check `js/fg-category-schema.json` and this file's own class list for an existing one that already fits. A category/treatment with no real home yet is a signal to build one class other content can reuse, not to hand-patch this one instance.
- The jump rail strips the "If Asked," prefix from labels (`sccFgStripAskedPrefix`, ANV-24), so a `question_panel` label must not match an h1/h2 once the prefix is removed (see `docs/field-guide-render-rules.md` §3.1).
- This governs *presentation* classes specifically (how something looks/reads). It doesn't apply to structural block types (tables, quest-beat widgets, scenario cards) that already have their own dedicated render functions and real schema-defined shape.

---

## 10. Design Tokens

All tokens live in `css/tokens.css` — single source of truth. No `:root` blocks anywhere else.

**Colors (all code and content):**
- No raw hex or `rgba()` values anywhere — in CSS, JS, HTML, or content. Every color references a CSS variable from `css/tokens.css`. If a needed color has no token yet, add the token to `tokens.css` first, then reference it. (Exceptions: `:root` definitions and canvas JS strings.) Mirrors the CSS rule in §9.

**Fonts (two main, plus one for in-world writing):**
- `--font-display: 'Cinzel Decorative', Georgia, serif` — all headings, Bold 700 only
- `--font-body: 'Roboto', system-ui, sans-serif` — all body text, labels, UI (300/400/700)
- `--font-mono: 'Courier New', Courier, monospace` — Formery stamps, code
- `--font-script: 'Kalam', cursive` — ONLY the words actually written on an in-world document (the sheet's document reader parchment). Never for UI, labels or descriptions. DM approved 2026-12-09. Loaded only by `sheet/index.html`.

**Aliases:** `--font-headers` → `var(--font-display)` · `--font-serif` → `var(--font-display)` · `--font-sans` → `var(--font-body)`

**Gold:** `#f0b429` everywhere. Old `#c8940a` retired. Do not re-add Charm or EB Garamond.

**Google Fonts load:** `Cinzel+Decorative:wght@700 + Roboto:ital,wght@0,300;0,400;0,700;1,300;1,400;1,700` (sheet/index.html also loads `Kalam:wght@400;700` for `--font-script`)

---

## 11. Content Policy

**Spell content policy**: Anavale only includes spells shown and as written in the official 2024 5th Edition Player's Handbook. Supplement material (Xanathar's, Tasha's, Fizban's, etc.) not reprinted in the core 2024 PHB is excluded — flagged via `spells.classes = '{}'`, never deleted (deletion is a one-way door; flagging keeps the row recoverable if this policy ever needs revisiting). When a spell exists under two names in the catalog (a trademarked/legacy name and a generic SRD name, or a 2014 name superseded by a 2024 rename), only the row matching the name/wording actually printed in the 2024 PHB stays available — the other is flagged the same way, not deleted.

This is a standing rule, not a one-off decision — a future "is this spell legit for Anavale" question should default to this policy rather than becoming a fresh DM ask each time. Only escalate to the DM when a case is genuinely ambiguous (e.g. sources disagree on what the physical 2024 PHB actually prints) — routine core-vs-supplement calls are already answered by this policy.

**NPC creation rules** (standing rule, DM, 2027-01-01). Apply these whenever a new NPC is created, in data, Field Guide text or art:
1. The race should be based on 1) the dominant race in the location 2) consideration of where the NPC comes from 3) any lore that might impact it.
2. The gender should also follow this rule.
3. Physical features such as skin color and earth-based racial features (Asian, Indian, Hispanic, white, Black, Middle Eastern, etc.) should be considered, to prevent an overly white bias. Sohot is primarily Middle Eastern and Black. Jugabi is East Asian, Southeast Asian and Indian. Caparia is European white, Hispanic, some Black and few Asian. Nombi is primarily European white and Inuit.
4. Hair and attire should be influenced by their personality, race and career.

Put the result in the NPC's `vis_species`, `vis_physical_appearance`, `vis_clothes` and `pronouns` fields, which feed portrait generation.

---

## 12. Field Guide Request Tracker

Moved verbatim to `docs/claude-md-history.md` on 2026-12-17 (it was a frozen Aug 25 copy). The live tracker is Supabase `requests`; Field Guide QA state is `field_guide_qa_checkpoints`; authoring rules are `field_guide_content_rules`.

---

## 13. Decision Log — Split Across Files

*As of 2026-08-25, the Decision Log outgrew this file (2000+ lines, 152 entries, every subsystem interleaved chronologically) and was split into per-subsystem files under `docs/` so a session looking for one specific area's history doesn't have to read through every other subsystem's entries to find it. This was a reorganization, not an edit — every original entry's content is preserved verbatim in whichever file it landed in (verified via a before/after entry-count check and a byte-for-byte presence check on all 152 entries before this split was committed). Nothing was reworded, trimmed, or dropped. One entry was added on top of that split during the merge back into `main` — a 2026-08-23 nations RLS-policy fix that had landed on `main` independently after the split branch was cut — folded into `decision-log-general.md` rather than lost, bringing the real current total to 153.*

**Convention.** Each entry was assigned to the single file that's the closest fit for its primary subject — judged from the entry's own content, not just which file(s) it happened to touch (`dm.html`/`sheet/index.html` each host several unrelated subsystems, so "touched dm.html" was never sufficient on its own). `docs/decision-log-general.md` is not a leftover bucket — it holds two real, deliberate categories: entries that genuinely span multiple of the 4 named subsystems as co-equal subjects (a cross-cutting audit, a global color-token pass, a broad UX/IA restructure spanning several DM Tools panels at once), and DM Tools feature areas that are neither Field Guide nor Combat (Quest Manager, NPC/Location Manager, Notes, Session Setup, Vendor/Shop, Search+Preview, Currency admin, color-system-wide passes, etc.) — plus every entry that's about this project's own process (CLAUDE.md itself, git/worktree workflow, Debugging/Site-Integrity rules). It's the largest file for a real reason, not because classification was lazy: most of this project's actual logged work is DM Tools feature areas outside the two specifically-named DM Tools subsystems.

Within each file: append-only, most recent entry at top — the identical convention this section used before the split, unchanged.

| File | Covers | Entries |
|---|---|---|
| `docs/decision-log-field-guide.md` | The Field Guide document/box system itself — block storage, box categories, featured thumbnails, scenario distribution, Session 1 content build. Field Guide work folded into a broader cross-cutting DM Tools audit lives in `-general.md` instead, not here. | 6 |
| `docs/decision-log-combat.md` | The Combat Encounter Tracker (`dm.html`) specifically — staging, initiative order, conditions, loot award, filters. | 7 |
| `docs/decision-log-character-sheet.md` | The player-facing character sheet (`sheet/index.html`, `character.html`, `js/character.js`) — tab structure, Inventory/Equipped Gear, Ability Scores, Your Story/Background/Past, MainInfo header, class features that aren't spells. | 54 |
| `docs/decision-log-spell-system.md` | Spell slots/prepared/learned, the spell catalog audit, spellcasting stats, and the DM-side Spell Assignment panel — wherever in the codebase it lives, since spell mechanics were carved out as their own subsystem regardless of file. | 14 |
| `docs/decision-log-general.md` | Everything genuinely cross-cutting, every other DM Tools feature area, and all process/CLAUDE.md-itself entries. | 72 |

**Adding new entries going forward**: append to the one file matching what the session actually worked on, per §1 End item 1. If the session's work is genuinely cross-cutting (touches 2+ of the 4 named subsystems as co-equal subjects, or is process/infrastructure), it goes in `decision-log-general.md` — don't split one entry across files, and don't create a new subsystem file without discussing it with the DM first (the 4 named subsystems plus general is the convention now, not a starting point to keep subdividing).

---

