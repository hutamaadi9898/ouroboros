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

## Current software observations

The title no longer downloads Phaser before Start or Continue. Canvases draw in Canvas2D for the current 2D scenes. In two independent software-renderer comparisons, the first chain retained the original 286-point bank and Canvas2D substantially reduced frame delays versus SwiftShader. Timings varied with competing workloads, including p95 from about 17 to 83 ms across distinct headless runs. Neither result represents physical hardware.

Injected failures in the entry script, menu import and renderer import all recovered through a real Retry. Corrupt saves and policy-blocked local storage were tested separately. The sound cues and optional table-music loop were exercised via Web Audio and automated clipping/deduplication checks; speakers and headphones still need a listening test.

Headless strategy tests exposed that a strong builder can spend more than half its rolls with no additional gold reward available. The optional bank action cuts that delay only once the payout is capped, without taking away record attempts. It does not advance the unused dice draws, so skipping can change the future dice stream. Bronze and the optional one-link contract are still intentionally solvable; the seeded proofs show one strong design for each, not population win rates.

## Independent checkpoint scorecard

| Category | Score | Main open issue |
| --- | ---: | --- |
| Core loop and originality | 9 | Needs observed first-run comprehension and meaningful player choice without hints. |
| Strategy and balance | 8 | A known parity build solves Classic even with the one-link constraint; more tradeoffs are needed. |
| Progression and replayability | 8 | Two boards, three fixed bosses and ten feats are still a small content set. |
| Guidance | 9 | Dense routes still depend on Trace; test guidance with new players. |
| Visual identity and feedback | 9 | Confirm route readability and motion comfort on small physical screens. |
| Accessibility and inputs | 9 | Keyboard and touch pass in Chromium; physical controllers and assistive technology are not certified. |
| Performance | 8 | Headless cold-start medians improved; one combined trial exceeded 3 seconds. |
| Reliability and QA | 9 | Strong automated Chromium coverage, without equivalent multi-engine and physical-device evidence. |
| Audio implementation | 9 | Verified controls, clipping protection and opt-in behavior; human listening and hardware/browser checks are still required. |

At 4 Mbps / 100 ms in the reviewer’s local Chromium setup, median title readiness was 755 ms at 360 × 640 and 825 ms on desktop, with 75,929 encoded bytes before selecting Start. All six trials deferred Phaser until intent. These are lab measurements under simulation, not broadband, Cloudflare, or real-device measurements.

## Shifting Table follow-up

An optional seeded variant offers six distinct boss combinations. The final rule is shown before the player makes irreversible shop choices. In the independently repeated 500-seed paired tests, one former universal route lost every Odd Tax matchup; changing to an odd-head circuit recovered those same matchups. In an on-screen reproduction, the old route scored 396 of 5,760 and the adapted route reached 17,404 on the same seed. This raises strategy to **9/10 for the slice**. Replayability remains **8/10**: a disclosed, learned answer is still not broad run-to-run invention.

The owner rejected the title/HUD’s aesthetic despite the preceding technical visual review. The earlier 9 was an evaluator’s narrow report, not acceptance. A new visual pass must re-evaluate the menu, play HUD, and Codex on the actual render, with motion and reduced-motion checked separately.
