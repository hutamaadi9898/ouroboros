# OUROBOROS — End-to-End Development Plan (v2.0)

Check off each box ONLY after passing typecheck, unit tests, and empirical runtime verification.

---

The browser app is a verified-playable slice where noted, not the full roadmap. Unticked items can have partial prototype support.

## Milestone 0: Repo Setup & Deterministic Core Engine (Week 1)
- [ ] Initialize Vite + TypeScript (strict) + Phaser 4.3.0 + Vitest + Playwright workspace
- [x] Copy `data/*.json`, `data/*.csv`, and `data/schemas.ts` into `src/data/` and add runtime schema validation
- [x] Implement `src/core/rng.ts` (Mulberry32 with isolated named RNG streams: `dice`, `shop`, `boss`, `events`)
- [x] Implement `src/core/board.ts` (8×8 & 10×10 zig-zag coordinates, placement validator, anchor occupancy rules)
- [ ] Implement `src/core/chainResolver.ts` (Per-Roll Banking, +3 Walk Points, 2 Round Nudges, Link Charge Cap = 2/roll, Interaction Priority Matrix, Overdrive at 10 links / cap 12)
- [x] Implement `src/core/scoring.ts` (`BigNum` mantissa-exponent math + clean `K/M/B/T/e` formatter for Endless Mode)
- [ ] Write 35+ headless unit tests covering every Priority Matrix rule, Link Charge exhaustion, Split Ladder pause, and Tile 100 cutoff

## Milestone 1: Playable Vertical Slice in Phaser 4.3 (Week 2)
- [ ] Build `BootScene` and `BoardScene` with responsive 10×10 grid, SDF vector ladders, Bezier neon snakes, Link Charge pips (`● ●`), and animated token
- [ ] Implement Dense-Board Focus Mode (hovering a die highlights reachable chains at 100% glow and dims unreachable links to 15%)
- [ ] Implement interactive Nudge Bar (`-1 | KEEP | +1`) and Mid-Chain Choice Modals (`Split Ladder`, `Sniper Die`, `Phase Wyrm`)
- [ ] Implement floating math popups (`+120`, `×1.6`, `BANKED: 4,820`, `OVERDRIVE!`), dynamic shake, and `1×/2×/4×/Skip` speed controls
- [ ] Build Web Audio procedural SFX synthesizer (`src/audio/sfxSynth.ts`) with voice-pool cap (12 voices) and pentatonic chain pitch steps
- [ ] Implement `ShopScene` with manual click-to-place UX, live rubber-band span/mult preview, Gold/Interest/Overkill accounting
- [ ] Build 3-Turn Interactive FTUE Tutorial overlay (zero wall-of-text onboarding)
- [ ] Verify full playable 3-Ante vertical slice via Playwright end-to-end test

## Milestone 2: Complete Content Integration — Ladders, Snakes, Dice (Week 3)
- [ ] Implement all 18 Ladders (`data/ladders.json`) + 1 unit test per ladder
- [ ] Implement all 18 Snakes (`data/snakes.json`) + 1 unit test per snake
- [ ] Implement all 18 Dice (`data/dice.json`) including Split, Sniper, Calibration (free ±1 Nudge), Oracle, and Quantum Dice
- [ ] Implement Dice Bag UI (equip 3 dice, expandable to 4 via Velvet Dice Cup; Pips Forging modal)
- [ ] Implement Relocation Voucher & Piece Removal service in Shop

## Milestone 3: Board Totems, Tile Glyphs & Full 16-Boss Suite (Week 4)
- [ ] Implement all 16 Board Totems (`data/totems_and_glyphs.json`) with 5-slot Totem Rack UI
- [ ] Implement all 10 Tile Glyphs with tile corner emblems, click-to-apply UX, and Ward immunity hooks
- [ ] Implement Boss Hook Bus (`src/core/bossHooks.ts`) covering all 12 Standard Bosses + 4 Ante-8 Apex Bosses
- [ ] Implement Dual-Boss Conflict Validator (`conflict_ids`) for Coil Rank 8 & Endless Mode
- [ ] Add Boss Preview Banner during Small/Big rounds so players can counter-build across 2 shops
- [ ] Write regression tests for all 12 Critical Cross-Interactions (`docs/12-qa-telemetry-and-test-plan.md`)

## Milestone 4: Balance Tuning & Headless Monte Carlo Verification (Week 5)
- [ ] Port Python balance suite into `tests/monteCarloBalance.test.ts` (5,000 simulated runs across Ante 1–8 + Coil Ranks)
- [ ] Verify target pass-rate bands (Ante 1 Small >95%, Ante 1 Boss ~80%, Ante 4 Boss ~65–75%, Ante 8 Apex 28–38% avg / >75% strong build)
- [ ] Stress-test Endless Mode (Ante 9–15) to verify `BigNum` stability past `1e30` with zero `NaN` or `Infinity`

## Milestone 5: Endgame, Meta-Progression, Visual Polish & Accessibility (Week 6)
- [ ] Implement 8 Coil Ranks (`data/coil_ranks.json`) with persistent unlock tracking
- [ ] Implement 6 Unlockable Starting Boards (`data/starting_boards.json`: Classic 10×10, Pit of Vipers, Skyscraper, Pocket 8×8, Artisan's Blueprint, Chaos Seed)
- [ ] Implement Daily Seeded Challenge (UTC `YYYY-MM-DD` seed + verified score summary card)
- [ ] Implement Collection Codex (discovered items, run history, highest single roll, highest chain)
- [ ] Generate minimal icon pack & store capsules via Codex CLI (`docs/09-ux-ui-visuals-and-juice.md`)
- [ ] Implement SaveManager v1 with atomic localStorage write + backup slot + corruption recovery
- [ ] Complete Accessibility Suite (colorblind shape coding, high-contrast mode, reduced-motion mode, full keyboard shortcuts)

## Milestone 6: itch.io Public Demo & Patreon Early-Build Pipeline (Week 7)
- [ ] Configure `VITE_BUILD_TIER=demo` (Antes 1–4, 2 Starting Boards) vs `full` (Antes 1–8 + Endless + 6 Boards)
- [ ] Wire opt-in anonymized run-end telemetry (`docs/12-qa-telemetry-and-test-plan.md`)
- [ ] Publish itch.io browser demo + launch Patreon 1-version-lag build cadence
- [ ] Hit Demo Exit Gates (50+ playtest runs, median session >12 min, zero P0/P1 softlocks)

## Milestone 7: Steam Commercial Packaging & v1.0 Launch (Weeks 8–10)
- [ ] Package Tauri v2 / Electron desktop build with `steamworks.js` (30 Achievements, Cloud Saves, Daily Leaderboards)
- [ ] Verify Steam Deck `1280×800` readability & full gamepad focus ring
- [ ] Complete i18n pass using externalized `locales/*.json` string keys (EN, ID, ZH-CN, JA, KO, ES, PT-BR, DE, FR)
- [ ] Run Steam Next Fest with updated Demo → Launch v1.0
