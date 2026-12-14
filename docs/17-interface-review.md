# Modern interface review

The old art direction scored well in a narrow technical review but the owner still found it generic. That rejection takes priority over the score. This pass targets the HUD, title, Codex and movement feedback, not a new game engine or new progression rules.

## What judges must check

1. From the title, a first-time player can find Start and a returning player can find Continue. A single original artwork and clear type establish identity; decoration does not compete with controls.
2. On the board, the player can see the score, quota, next action and active rule without decoding several badges or moving between separate scroll positions. Confirm at 320 × 568, 390 × 844, 667 × 375 and desktop widths.
3. Roll, link and bank feedback show what happened and where it went. Test normal, reduced and skipped motion. No action should wait for a decorative animation.
4. The Codex is an index. Confirm that playable items are easy to find, unreleased designs remain clearly marked, and both small and large screens show the same facts.
5. Test keyboard focus, touch and loader recovery separately from subjective art direction. A detector, screenshot or software-emulated phone alone is not enough to judge the UI.

## Iteration log

- Baseline: repeated stamped borders, decorative title elements, and competing HUD blocks obscured the primary choice. At 667 × 375 the old Roll control required scrolling away from the board; on desktop the score/action moved about 55px when the guide disappeared. The installed Impeccable detector reported eight code findings, including a missing default image source and undersized functional text. These are leads to verify, not a definition of AI authorship.

## Repeatable state checks

Serve a production build, then run `node scripts/audit-surfaces.mjs`. It checks ten states at each of ten viewport sizes. It reports horizontal overflow, missing controls, undersized individual targets, selected above-fold failures and runtime or asset errors. Use `OURO_URL`, `PW_CHROMIUM_EXECUTABLE` and optional `OURO_AUDIT_OUT` to set the server, browser executable and screenshot/report destination. These are 100 state checks, not 100 independent design reviews.

Baseline browser matrix: 99/100 checks passed; 667 × 375 failed because Roll was not fully visible at rest. Independent visual review separately found that scrolling to Roll loses the score and much of the board. The old motion did not settle within the Impeccable CLI's capture window; the redesign warrants a new capture rather than claiming the old one passed.

- First visual rebuild: removed repeated title ornament and panels; brought the score, resources, and action together; kept the board tactile. All 100 default browser state checks passed. An independent judge then found a separate issue in narrow Shifting Table: the complete future-boss forecast could push Roll below the fold. This needed a separate regression, not a better score for the default matrix.

- Follow-up: moved boss rules into a position the player can see before rolling, separated the forecast from the action, removed incidental hover previews, and kept the bank receipt visible on the following roll and after reload. The confirmed 320px Shifting case passed. At 667 × 375 the board, total, and Roll/Keep fit together; dense routes and short-screen shop/receipt details still merit real-device checks.
- In normal motion, the pawn settles briefly at linked tiles and the bank value travels to the total. Skip and reduced motion preserve the identical board, 286-point opening and receipt without the travel effect. Browser reviewers observed the normal effect and matching reduced/skip outcomes. The CLI’s automatic motion-settlement detection remained inconclusive, so these are explicit Playwright observations, not a claimed CLI pass.
- The last Impeccable source scan of the five remodeled files reported zero findings, versus eight for the baseline. The redesign was judged and retested independently, and the 100 browser state checks passed. These checks do not certify every subjective preference or replace the owner’s feedback.
