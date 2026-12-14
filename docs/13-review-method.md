# Review standard

The quality target is at least 9/10 in every category, not 9/10 on average. Review separately: core loop and originality; strategy and balance; content, progression and replayability; guidance; visuals and feedback; audio; accessibility and controls; performance; reliability and testing. This is an internal product rubric, not an award forecast.

A 9 means the major promised features in that category work, evidence covers typical and difficult scenarios, and no material problems are known. A 10 requires stronger external evidence or broader validation, not additional decimal points from the same reviewer. Automated checks establish behaviors and regression risk; they cannot establish how much humans enjoy a game.

Treat published catalog entries, demo gates and Monte Carlo reports from the PRD as design inputs until reproduced or tested in this implementation. Test complete play loops and save recovery, detect strategy collapse with several deterministic policies, and separately check runtime behavior on representative real devices. Keep early prototype and launch-readiness evidence distinct.

## Repeatable browser smoke measurement

Build and serve production output with `npm run build` and `npx vite preview --host 127.0.0.1`. In another terminal run `npm run measure` (Playwright Chromium required). Set `OURO_THROTTLE=1` for the optional 4 Mbps / 100 ms network simulation, `OURO_HEADED=1` for a visible browser, or `OURO_URL` to point at a test server. The output covers two viewport sizes, cold context readiness, resource transfer sizes, frame intervals during the first chain and browser errors. Software Chromium and mobile emulation are not physical-device benchmarks. Use actual target phones and integrated-GPU laptops for performance acceptance.

## First review cycle

| Category | Initial review | After fixes |
| --- | ---: | ---: |
| Core loop and originality | 7 | 9 |
| Strategy and balance | 5 | 8 |
| Progression, content and replayability | 3 | 7 |
| Player guidance | Not yet playable | 9 |
| Visual identity and feedback | 8 | 8 |
| Audio | 8 | 8 |
| Accessibility and controls | 7 | 8 |
| Performance | 6 | 7 |
| Reliability and QA | 8 | 8 |

Independent reviewers completed a nine-blind run in Chromium, confirmed the guided 286-point opening, tested narrow touch layouts and save recovery, and verified the boss and strategy correction separately with thousands of generated runs. After rendering on demand, simulated phone readiness improved from 4.54 s to 3.92 s; software-rendered frame timing remains too variable to infer real-device performance. The 9/10 minimum is not met. Stronger content coverage, physical-device measurements, controller/screen-reader verification, listening and human playtests remain open.

## Second review cycle

The review verified a shop purchase and equipping Loaded Odds in Chromium, observed six odd faces, and confirmed that the first-circuit achievement, best roll, best chain and finished-run count survived reload. Scores: core **9**, strategy **9**, guidance **9**, progression/replayability **8**. These apply to the browser slice, not the planned commercial game. A local profile provides goals and records, but the full unlock path and campaign are still absent.

Verification: TypeScript strict check, Vite production build, 187 Vitest tests and six Playwright tests passed. The browser suite includes a complete nine-blind playthrough, touch controls, the daily seed, list and filter behavior in the Codex, and save/reload behavior.

The technical reviewer raised **accessibility/controls to 9** and **reliability/QA to 9** for the slice, after testing keyboard focus restoration, settings persistence, narrow shop and die controls, and an error-free reload in production Chromium. **Visuals 8**, **audio 8** and **performance 7** remain below the bar. Total final compressed build was approximately 683 KB by the reviewer's gzip measurement. The checked-in smoke script also completed on both viewport profiles and reproduced the 286-point bank with no uncaught browser errors. Frame times in headless software Chromium varied considerably between samples; physical-device validation is still required.

Next playtest: record a first run on a real phone and an integrated-GPU laptop; check visual legibility and feedback with sound on and off, measure cold loads and chain frame timings, and observe whether new players discover the special-die tradeoff without prompting. Expand progression beyond the two active layouts and local feats rather than treating the design catalog as shipped.

## Tabletop art checkpoint

Independent visual score rose from 8 to **9** for the browser slice. Checked the felt board, original stepped-pixel pieces, paper tally and serif-free controls at desktop 1280 × 800 and mobile 320 × 568 and 390 × 844. Verified Roll was visible, the high-contrast route preview survived the reskin, keyboard focus returned after the 286-point bank, reduced motion left no active animations, and Snake placement updated the tile’s accessible label. Added an opaque backing to tile numbers and moved the first hint into the Roll area in response to the review. This score is for visual identity; it does not change the audio, performance, progression, or release-readiness scores.
