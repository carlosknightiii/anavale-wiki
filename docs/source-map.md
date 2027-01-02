# Anavale source map: where to look for what

Written 2026-12-17 by the source audit (requests ad6a0ec5). Every stored file was read in full; per-file findings are in the project files folder at `canon-audit/source-audit-2026-12-17/`.

## The rule of thumb

0. **Start with one lookup.** `select * from anavale_lookup(array['<keyword>'])` in Supabase (or `node scripts/check-before-asking.mjs <keyword>`) searches decisions, Field Guide rules, every entity (incl. `dm_notes`, `extra_data`), Field Guide sessions and open requests, decisions first. Added 2026-12-17 (requests c0e7b91e).

1. **Supabase is the current truth.** Files are either rules or history. When a file and the DB disagree about a fact, check `canon_decisions` first, then the entity row, then ask the DM.
2. **The Inkarnate map is canon for positions.** Pixel positions and scale live in `anavale-dm-docs/maps/README.md` and `cities.map_coords`. The scale itself is still an open DM pick (canon_decisions 5921ff0f).
3. **Search canon_decisions before writing any lore, story or session content.** Rows whose topic starts with "Open:" are unresolved: never guess past them.

## World canon in one place

`select * from anavale_canon('history')`, and the same with `'leaders'`, `'faiths'`, `'culture'`, `'decisions'` or `'open'`. It reads the live records, so nothing is copied.

- New history: `world_concepts` `anavale-calendar` (master timeline) or the region's `extra_data.history`. The timeline in `js/wiki-calendar.js` is a display copy of the player-safe part, so update it when a player-safe event changes.
- New leader: the nation's `extra_data.leader` (or `leader_note` if it should not show on the wiki).
- A Claude Doc or a thread reply is a draft, not canon. The moment the DM approves something, file it in Supabase in the same turn.

## Authoritative sources

| Question | Go to | Do not trust |
|---|---|---|
| Any DM decision on lore, story, map, table rules, rejected ideas | Supabase `canon_decisions` (search topic and decision) | Chat memory, old handoff docs |
| An NPC, place, creature, item, org, religion, nation, region | The entity row in Supabase, including `dm_notes` | World_Lore.md descriptions where they differ (see stale list) |
| World concepts: Gigglegloom, Dimming, calendar | `world_concepts` rows (`gigglegloom`, `anavale-calendar`) and canon f17b48f5 | World_Lore.md Dimming section until dm-docs PR #2 merges |
| When something happened or happens, who was there, who knows it and since when | Supabase `campaign_timeline` (DM-only day tracker kept by Claude; Day 1 = Julisun 1, 312 AA) | Dates remembered from chat or old Field Guide prose |
| Which Field Guide components exist, how they look, where each is used, review status | DM Tools component library (`dm.html?components`, `js/fg-library.js`, table `fg_component_reviews`); writing rules stay in `field_guide_content_rules` | Hand-written component lists, `field-guide-render-rules.md` line numbers |
| What happens in a session, who hosts what | `field_guide_sessions.blocks` (plus `session_notes`, `quest_progress`) | dm-docs `sessions/archive/*` (superseded), any planning doc |
| What has actually been played | `quest_progress`, `session_note_entries` box/check status rows | The existence of prepared Field Guide content |
| Quest facts and status | `quests` (and `quest_progress`) | CLAUDE.md Current Focus (frozen Sep 18) |
| Player characters now | `player_characters`, `character_sheet`, `inventory`, `character_attachments` | decision-log-character-sheet (levels, gold, gear have moved on) |
| Feature requests, bugs, their status | `requests` | CLAUDE.md section 12 (a frozen Aug 25 copy) |
| What is in progress right now | `active_work` | Any narrative summary |
| How to write Field Guide content | `field_guide_content_rules` table, then `anavale-wiki/docs/field-guide-render-rules.md` | Render-rules line numbers and jump-rail section (stale) |
| Standing build/process rules (git, debugging, tokens, companions, spell policy) | `anavale-wiki/CLAUDE.md` sections 1, 4 to 11 | CLAUDE.md sections 2, 3, 12 (frozen history) |
| Claude Chat behavior rules | Project Instructions (`/mnt/project-files/instructions-full.md`; draft v56 in `canon-audit/`) | v55 copy in `knowledge/claude/` (identical to instructions-full) |
| Why a feature works the way it does | `anavale-wiki/docs/decision-log-*.md` (see CLAUDE.md section 13) | Any data count or status in them |
| Deep world texture | Supabase: `world_concepts` `governments-and-relations` and `lands-and-seas` (hidden), religion and nation `extra_data.dm_only`, `organizations.duskward`, POI `dm_notes`; World_Lore.md is now history | Its positions, distances, languages, creature looks, Grusk symbol |
| Caparia's six nations in long form | Supabase `nations` (incl. `extra_data`); `anavale-dm-docs/world/caparia-nations.md` for texture | caparia-nations.md Janiveth capital and Drak archive place |
| Map positions, travel scale, distances | Inkarnate map, `anavale-dm-docs/maps/README.md`, `cities.map_coords`, canon 85ee81ef / 17ae1c04 / 5921ff0f | Any "N miles" in an entity summary until the scale is picked |
| Spell types and which spells exist | `spells` table; `Anavale_Spell_Assignments.md` for the type rules and Quick Reference | Its claim to list only 2024 PHB spells |
| What players were told before play | `anavale-dm-docs/Anavale_Player_Handout.md` | Nothing; it is a historical primer |
| Calendar, time bar, nation pages, sigils design | `anavale-wiki/docs/design/anv-43/` (SPEC + boards); data in `world_concepts`, `nations.extra_data`, `campaign_clock` | SPEC's clock value and "Solenveil/Frostgate stay plain text" |
| Character creator data model, species/background mappings, the 5 alignments | `docs/Anavale_CharacterSystem_ProjectPlan_v13.md` (historical, mappings still match DB) | Its workflow, sheet URL at line 423, keep-alive cadence |
| Inventory slot model | `docs/inventory-tab-build-spec.md` (10-slot reasoning) | Layout and player-editable currency (now readonly) |
| Wiki code overview | Read the code | `anavale-wiki/README.md` (describes the old data/*.js wiki; only its Campaign Notes lines hold) |

## Places decisions hide (always check these too)

- `requests.notes` and `requests.description` (the Oct 30 scale relabel lived only there).
- Entity `dm_notes` (Veran Coss lives only in `creatures.grusk-color-extractor.dm_notes`).
- Project threads that were about code or UI (map scale, party location, sheet table rules).
- Unmerged PR branches: dm-docs PR #2 and #3 and wiki PR #22, #23, #24 change lore or rules text that is not on main yet.

## Stale passages found (not yet fixed)

- CLAUDE.md section 2 Current Focus (ends Sep 18), section 12 tracker (Aug 25), section 6 table list (7 of 48 tables missing; character-photos bucket is public, not private), section 13 entry counts, Next Priorities (quest route is decided: never; combat_encounters now exists; shop now sells).
- CLAUDE.md and all docs say `sheet/index.html`; that file is now a 6-line shell for the v2 sheet, the classic code is `sheet/classic.html`.
- Keep-alive cadence: runs daily (CLAUDE.md says 3 days, plan says 5).
- World_Lore.md: Grusk symbol "grey smudge" (DB: grey hand stamp); languages table (DB has a different 7); calendar "since 1203" (calendar is AA, now 312 AA); loose "Fading" wording; Formery per-session schedule never used.
- caparia-nations.md: "Stage 1 Fading" (PR #2 fixes); Janiveth capital missing (DB: Pebblecrown).
- conditions table: "Fading Stage 1" vs canon stage name "Faded".
- pois.color_health holds free values ("excellent", "severe") instead of Vivid/Muted/Faded/Dimmed/Unknown.
- field-guide-render-rules.md: line numbers, jump rail section, "Mark Completed", "Roll Initiative"; question_panel, question_ref and scene_cast undocumented.
- instructions-full/v55: "two fonts only", "42 tables", "cloud sandbox can't reach Supabase".
- The 2024 PHB spell flags (see canon 14be7d02).

## Rules that used to live in only one file

Migrated 2026-12-17 (requests c0e7b91e): every rule below is now a `canon_decisions` row (area build / table-rules / process) or a `field_guide_content_rules` row, source "Migrated 2026-12-17". World_Lore.md's unique material (governments and relationships, lands and seas, holy days, the Duskward, Mt. Sumsum, the Brightwall) and the Caparia doc facts were copied into hidden or DM-only database fields the same day. The list is kept for reference.

- CLAUDE.md only: companions are world entries; spells are DM-assigned only; skill proficiency replaces a past +1; local dev skips the DM password gate; Temp HP is a plain badge; starting gold formula.
- field-guide-render-rules.md only: footer blocks last; a featured h2 named like a scenario group hides that group; unique label per scenario_cards/combat_outcomes; a null block kills the render; renaming a label orphans logged state; scenario_tabs and approach_tracker are retired; scenario_cards inside combat_outcomes is unclickable.
- decision-log-combat only: battle map 1 square = 5 ft; prep token positions are non-binding and each player places their own at live start; the positional token key must not be reused for live sync; initiative reorder never changes the rolled number; coin award rules; NPC casters get `creatures.gigglegloom_type` (decided, not built, requests 179effa8).
- decision-log-field-guide only: box/check status values and their `session_note_entries` storage; loot box `subtype` icons.
- decision-log-spell-system only: Spells Learned "Category" means school; slot and prepared maximums are derived, never stored.
- decision-log-character-sheet only: players self-add only `player_addable` items (reverses Aug 26); Sell to Trader at full price, no restock, unequip first; one combined alignment image.
- decision-log-general only: manual `[[type:id|Label]]` links, never auto-detected; `[Voice: ...]` in read_aloud is DM direction; purple reserved for religion and deities.
- ANV-43 SPEC only: nation `extra_data.dm_only` never on the wiki; rivalry `tone` never shown.
- Anavale_Spell_Assignments.md only: dual-type spells take the caster's dominant color (now also canon f037fa49).
