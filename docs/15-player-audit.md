# Playtest protocol for the title-screen checkpoint

The review target is 10 in each category. Agent scores cover the build and observable behavior. They cannot prove award recognition, audience reception, listening quality, or performance on a physical device. Record evidence and failures separately.

## Before each session

Use a fresh browser profile for the first run. Keep audio silent until the player chooses sound. Record release commit, hardware, browser version, viewport, and (if relevant) network conditions. Test one real touch phone and one integrated-GPU laptop, plus keyboard-only on desktop. For cold-load timings, clear the test origin’s cache without deleting a real player’s save.

## Watch a new player first

1. Open the game with no explanation. Ask the player to start a run. Time to first intent and first playable board separately.
2. Observe the first roll, the ladder and snake interaction, and whether they can describe what points and multiplier do. Do not suggest an answer.
3. Once they see a shop, ask them to choose an item and explain the tradeoff in their own words. Watch for confusion about placement or switching dice.
4. Have them return to the title and resume the same run. Repeat with a pending die and after refreshing the tab.
5. Ask which part they would want to do again. Record what they actually do afterward if the playtest allows it.

## Measure and check

- Cold title readiness and start-to-interactive-board time are separate. Capture transfer bytes and a frame-time trace during the first chain. Keep CPU/GPU/software-renderer details with the trace. Do not compare headless frame rates directly to a phone.
- At 320, 390 and desktop widths, check no horizontal overflow, meaningful order on screen and in keyboard navigation, visible focus, and readable tile labels under routes. Check reduced motion and live screen reader announcements.
- Verify the no-save, continue, new-run confirmation, daily practice, settings and load-retry flows. Compare a saved board before and after the round trip, not just the presence of Continue.
- With headphones and speakers, check that the roll, ladder, snake, bank, and failure cues are distinct and pleasant at both 1× and 4×. Quit to the title and check that optional music or ambience stops or switches cleanly. Do not call a successful WebAudio test a listening review.
- Track the smallest repeated confusion or loss of agency before adding more assets. Fix it, rerun the same test, and keep the original observation beside the result.

A 10 requires comparable passes across these observations as well as independent review of completeness and polish. Missing evidence is not a pass.
