# DM run-through

Standing rule (DM, 2026-12-31): every time a session guide, a scene or a set of
scenario cards is built or reworked, it gets a run-through **as the DM at the
table** before anyone calls it done. Reading the data or reviewing the code is
not a run-through.

## When

- A new session guide, or a new scene (h2) or scenario card set in one.
- A rework that adds, removes or reorders cards, or changes what a path leads to.
- Not for a typo or a single reworded line.

## Before you start

1. Read what the party has really done: earlier sessions' rolled checks
   (the script lists them), `canon_decisions`, `quests` and `quest_progress`.
   Play from where they are, not from where the plan thought they would be.
2. Note who is unavailable and what is already decided.
3. Before writing, check each person and place against what the party has
   already done with them (earlier Field Guides, box statuses, canon). Never
   write a second visit as a first one (rule "Play history first").

## Part 1: the script

```
node scripts/dm-run-through.cjs --session 5 --from <first h2 id> --words "things,a DM,would type"
```

It opens the guide on a laptop and a phone (writes blocked, pictures replaced),
screenshots each section, and fails on broken or dead jumps, raw markup,
sideways scrolling, page errors, empty question lists and names the search
cannot find. Fix everything it reports. A clean run is only the start.

## Part 2: play it

Open the screenshots and the page and play the scene out loud in your head with
three players who do not follow the plan. Click what you would click. For each:

| Ask | It fails if |
|---|---|
| Where is the party right now? | You cannot tell in one screen what happened, what they know and what is left. |
| "Let's go talk to X." | X has no question list, or only small talk. |
| "Why? Who? Where is it?" | You have to invent the answer to an obvious question. |
| "We do something else." | No path for: no proof, getting caught, attacking, walking away, letting them go. |
| "We failed that roll." | A needed clue has one route only. |
| The big reveal. | The guide skips the moment and jumps to the thank-you or the loot. |
| Jump elsewhere and back. | It takes scrolling to get there. |
| Hand out the reward. | The wrong character is preselected, or the item is missing. |
| Read it top to bottom. | Something is revealed before the players could find it, or contradicts a played session. |

Then unlock every "Only if" both ways and check the phone screenshots too.

## Part 3: report

Tell the DM, numbered: what would stall the game, what slows the DM down, and
suggestions. Say what you did not test. Story choices go to the DM as choices;
everything else gets fixed. After fixing, run parts 1 and 2 again.

## Building it right the first time

- A mystery or investigation opens with a **Case File**: what happened, what the
  party already knows, what is left to prove, each with a jump link.
- Every NPC the players are likely to question has a **question list** about the
  matter at hand.
- Each scene of a multi-scene thread has a **jump bar** (`jump_bar` block) at the
  top.
- Every needed proof has **two routes**.
- Loot that the text promises to someone carries `"for": "<character id>"`.

## What the first run missed or did not cover (Halvard mystery, 2026-12-31)

Found by playing: missing case summary, NPCs with only small talk, a proof with
one route, a quest step with no content, a reveal with no telling moment, wrong
loot preselects. Not covered the first time: phone screens and the save buttons.
The script now does the phone; saving is still tested only when code changes.
