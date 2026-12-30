# Interrogation / persuasion container: build checklist

Approved mockup: https://claude.ai/artifact/9jkrA59vJZQsxE78gn2pot (approved 2026-12-30). Later decisions already replace earlier ones here. Reusable for accusations and convincing NPCs.

- [x] Title is what is happening ("Accusing Wrenna") with the NPC's picture; gold Reset
- [x] Opening line at the top until something is picked or a proof lands; NPC thumbnail, spoken dialogue in blue
- [x] First pick: opening line fades, content below glides up (0.8s, soft)
- [x] "What do the players do?"; tabs "Show proof" and "Ask a question" with icons; gold highlight slides, list slides in
- [x] Rows with picture thumbnails, colored check tags, "No roll" grey
- [x] Finished rows fade (text and tag only); solid green check or red X on the picture
- [x] Progress bar (not tabs) filling green in thirds, centered labels under it
- [x] Picked proof shows below the bar: DC check card in guide style, then the NPC's line for that outcome, then DM only; nothing said before a result; no line above the check
- [x] Once rolled the card shows only that result
- [x] Picking Passed counts the proof at once; no button on DC checks; "Counts as proof" only on no-roll proofs
- [x] Boxes below rise with a slight spring on each pick
- [x] Switching tabs clears the response; nothing under the questions until one is picked
- [x] Threshold lines ("She cracks / She breaks. Read this next.") in plain white, not a button shape
- [x] All proofs in: screen animates out, green "Accusation Successful", questions, then the answer box below them (confession first)
- [x] Only the answer box animates between questions; "Back to proofs"
- [x] No scrolling of the guide to reach content on a phone
- [x] State saved per session and shared between the two places Wrenna is confronted

Open question put to the DM (not answered, so not built): hold the screen on the last proof's reply until "Continue" is tapped.

Added at build time: on a phone the guide's sticky headers leave too little room, so the panel fills the screen from the first tap and has a gold "Close" button. On a wider screen it sits in the guide as a normal block.

Checked 2026-12-30 in a 390x844 test browser with saved state faked in memory (no real rows written).
