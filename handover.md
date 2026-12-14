# OUROBOROS — Session Handover Log

> Update this file at the end of every coding session before closing.

## Current Project State
- **Phase:** Pre-Production Complete & Empirically Audited (PRD v2.0 — all 6 categories verified ≥ 9.0/10)
- **Last Completed Milestone:** Multi-Pass Adversarial Audit + Monte Carlo Math Calibration (`data/monte_carlo_report.json`) + Machine-Readable Schemas (`data/schemas.ts`)
- **Key Architectural Lock-Ins (v2.0):**
  - **Per-Roll Banking:** `RoundTotal += floor(RollPoints × RollMult)` (eliminates cross-roll exponential runaway).
  - **Link Charge Cap = 2 triggers/piece/roll:** Eliminates 4g 2-piece infinite-loop exploit on Ante 1; forces genuine multi-node circuits to reach 10-link Overdrive.
  - **2 Round Nudges (`±1` post-roll):** Gives Balatro-Discard-style RNG agency, raising Ante 1 clear rate from 37.7% → 100% (0% zero-score runs).
  - **Base Walk Points:** `+3 Points` per tile walked.
- **Build Status:** Ready for Milestone 0 scaffolding
- **Test Status:** Python Monte Carlo balance verification PASSED (5,000 trials/tier)

## Immediate Next Atomic Task
1. Scaffold Vite + TypeScript (strict) + Phaser 4.3.0 + Vitest workspace following `CLAUDE.md`.
2. Copy `data/*.json`, `data/*.csv`, and `data/schemas.ts` into `src/data/`.
3. Implement `src/core/rng.ts`, `src/core/board.ts`, and `src/core/chainResolver.ts` with 35+ Vitest unit tests.

## Open Risks / Decisions to Watch
- **Dense Board Readability (Ante 6–8):** Must implement die-hover chain isolation (dim unreachable links to 15%) in Milestone 1 before content expansion.
- **Mid-Chain Modals + Speed Toggle:** `AnimationQueue` must cleanly suspend playback on `SPLIT_CHOICE_REQUIRED` and `PHASED_SKIP_PROMPT` and resume at the player's selected speed.

## Session Log History
- **Session 0 (2026-12-11):** Authored v1.0 PRD package.
- **Session 1 (2026-12-11):** Ran adversarial audit + 5,000-trial Monte Carlo balance simulation; caught & fixed Ante-1 zero-score failure, 4g 2-piece infinite loop exploit, Constrictor Boa math mismatch, Starting Board name drift, unstructured JSON schemas, interaction priority gaps, FTUE/clutter UX gaps, and QA/telemetry specs (PRD v2.0).

## Implementation handover · 2026-12-14

- Built a Phaser 4.3 browser slice on the Classic 10×10 board. It covers three Antes (nine blinds) on Classic or optional Pit of Vipers, seeded rolling, two round nudges, per-roll score banking, two link charges per piece, shop placement, three boss rules and local save/replay.
- Kept the full PRD and data catalogs as design inputs. Browser play does not yet cover the full catalogs, eight-Ante campaign, Endless, all unlocks, distribution or telemetry.
- Corrected the PRD's opening-roll arithmetic to 286 in the playable experience. A 28→6 snake extends the starting circuit without closing it; 28→3 closes the four-piece circuit.
- Replaced the third boss with The Dampener after independent fixed-seed review found a universal two-purchase strategy. This is a deterministic policy simulation, not a human-playtest metric.
- Original art and vector icon set are under `public/assets/`. The Field Codex distinguishes implemented content from designs.
- Next milestone: add meaningful shop/dice variety and an alternate board, then validate on actual phone and integrated-GPU hardware with human playtesters.

- Second iteration: integrated Standard, Loaded Evens and Loaded Odds into the shop, equip controls and odds previews; added local career summaries and eight feats; included a repeatable browser measurement script and a validated Wrangler static-asset playtest configuration. No Worker was deployed.

- Art pass: replaced the painterly cover with hand-authored pixel drawings, rebuilt the board renderer and controls around a printed tabletop look, and retained the existing game rules. Checked photos of the running game at 320, 390, and 1280 pixels; all six production Playwright tests and 187 headless tests passed. The new look is not a runtime dependency on any design skill or external font service.

- Title-screen checkpoint: added a box-print main menu, continue and daily flows, local trophies, a real asynchronous loading and retry sequence, a 52-SVG original edition set, including all 18 catalog dice, and a 13-cue optional-audio suite. The game renderer waits until Start or Continue. Older default runs still load.
- Repeat testing advanced the gameplay too: useful shop preview, max-payout Bank, Bronze progression, and an optional one-link-per-shop Bronze contract. Regular Copper and Bronze remain separate from the optional contract.
- Provider deployment is not part of this checkpoint. The independent reviews cover the browser slice. Actual device timing, listening and player persistence remain to be verified using the playtest protocol.

- Added optional Shifting Table: seeded boss pairings, explicit final-boss forecast, and tested route adaptation to Odd Tax. Added standard-layout controller support with synthetic tests only, plus board and result portraits. Existing defaults and saves were preserved. Physical controller behavior is unconfirmed.

- Modern HUD checkpoint after owner rejection of the decorative title: coral serpent print, asymmetric title, quieter score ledger, contextual rule alert, persistent last-roll receipt, editorial Codex, and link/pawn/score animations tied to real actions. 100-state viewport matrix passed; reviewer decisions and remaining issues are in docs/17-interface-review.md. A voluntary, separately tested practice mode is the next checkpoint.
