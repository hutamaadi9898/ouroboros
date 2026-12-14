# OUROBOROS — End-to-End Product Requirements Document (PRD v2.0)

**Genre:** Board-Builder Pinball Roguelite (Snakes & Ladders Reimagined)  
**Target Platforms:** Web Browser (itch.io / Patreon) → Desktop Commercial Release (Steam via Tauri/Electron)  
**Core Engine:** Phaser 4.3.0 ("Arrakis") + TypeScript (Strict) + Vite  
**Audit Status:** Empirically Verified via 5,000-Trial Monte Carlo Balance Simulation (`src/data/monte_carlo_report.json`) & Cross-Schema Integrity Audit

---

## High-Concept Pitch
Everyone already knows Snakes & Ladders: climb ladders to reach Tile 100, avoid snakes that drag you down. **Ouroboros flips the rulebook on its head.** Reaching Tile 100 ends the round early with only a tiny bonus. Your goal is to beat an escalating **Score Quota** within 6 rolls by wiring the 10×10 board into a multi-node pinball circuit—**Ladders build Roll Points**, **Snakes multiply Roll Mult and drop you back into Ladder bases**, **2 Round Nudges (`±1`)** give tactile control over dice RNG, and **Link Charge Caps (2 triggers/piece/roll)** ensure 10+ link **Ouroboros Overdrive** explosions are earned through real spatial engineering rather than 2-piece exploits.

---

## Folder Structure (26 Synchronized Files)

| Path | Description |
| :--- | :--- |
| `CLAUDE.md` | Agentic development protocol, strict repo conventions, zero-comment rule, empirical proof gates |
| `plan.md` | Checkbox-tracked build roadmap (Milestone 0 Prototype → Milestone 7 Steam v1.0) |
| `handover.md` | Session-end handover log template with current verified architecture decisions |
| `docs/01-game-vision-and-core-loop.md` | Per-Roll Banking loop, 2-Nudge system, Link Charge Cap, Interaction Priority Matrix, Edge-Case Resolution |
| `docs/02-catalog-ladders.md` | All **18 Ladders** (Common → Mythic) synchronized 1:1 with `src/data/ladders.json` |
| `docs/03-catalog-snakes.md` | All **18 Snakes** (Common → Mythic) synchronized 1:1 with `src/data/snakes.json` |
| `docs/04-catalog-dice.md` | All **18 Dice** (Starter → Mythic) + Nudge & Pips Forging rules synchronized with `src/data/dice.json` |
| `docs/05-catalog-relics-and-tiles.md` | **16 Board Totems** + **10 Tile Glyphs** synchronized with `src/data/totems_and_glyphs.json` |
| `docs/06-catalog-bosses-and-antes.md` | **16 Bosses** (12 Standard + 4 Ante-8 Apex) + Dual-Boss Conflict Matrix & Ward immunity rules |
| `docs/07-economy-and-math-balance.md` | Per-Roll Banking math, Monte Carlo verified Ante 1–15 quotas, Gold/Interest/Overkill economy |
| `docs/08-endgame-ascension-and-meta.md` | **8 Coil Ranks**, **6 Starting Boards**, **Endless Mode (Ante 9+)**, Daily Seeded Runs, 30 Achievements |
| `docs/09-ux-ui-visuals-and-juice.md` | 3-Turn Interactive FTUE, Dense-Board Clutter Mitigation, Mid-Chain Modals, Audio/Perf Budgets, Codex CLI Manifest |
| `docs/10-technical-architecture.md` | Pure-TS headless core, Phaser 4.3.0 renderer, Save v1 migration, BigNum scientific wrapper |
| `docs/11-release-monetization-roadmap.md` | itch.io Free Demo → Patreon 1-Version-Lag Early Access → Steam Next Fest & v1.0 Launch |
| `docs/12-qa-telemetry-and-test-plan.md` | Automated Unit/Regression Matrix, Opt-In Telemetry Schema, Localization Spec, Launch Exit Gates |
| `src/data/schemas.ts` | Strict TypeScript interfaces for all catalogs, `RunState`, `BigNum`, and `ResolutionEvent` |
| `src/data/*.json` | Machine-readable catalogs (`ladders`, `snakes`, `dice`, `bosses`, `totems_and_glyphs`, `starting_boards`, `coil_ranks`, `monte_carlo_report`) |
| `src/data/*.csv` | Calibrated balance tables (`ante_quotas.csv`, `economy_balance_model.csv`) |
