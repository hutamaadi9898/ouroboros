# CLAUDE.md — Engineering & Orchestration Rules for OUROBOROS

## Role & Stack
- **Primary Orchestrator & Coder:** Claude / Claude Code
- **Image Asset Generation:** OpenAI Codex CLI (for minimal badge icons, Steam capsule art, dice emblems, and glyph textures only; core board/snakes/ladders render procedurally via Phaser 4.3 SDF Shapes & Graphics)
- **Runtime Stack:** Phaser `4.3.x` ("Arrakis"), TypeScript (strict mode), Vite, Vitest (headless logic tests), Playwright (browser visual & interaction verification)

## Non-Negotiable Repository Rules
1. **Zero Code Comments:** Never write inline comments, block comments, JSDoc comments, or TODO comments in any `.ts`, `.js`, `.css`, or `.html` source file. Code must be self-documenting through clear naming and small pure functions.
2. **Data-Driven Purity:** All simulation math (rolls, movement, chain resolution, boss hooks, economy, scoring) MUST live in `src/core/` as pure deterministic TypeScript with **zero Phaser imports**. Phaser scenes in `src/scenes/` only render state and dispatch user intents.
3. **Deterministic Seeded RNG:** Never call `Math.random()` anywhere in gameplay code. All randomness flows through `SeededRNG` (Mulberry32) keyed by run seed + stream channel (`dice`, `shop`, `boss`, `events`).
4. **Always Update `plan.md`:** Check off `[x]` items immediately upon verified completion. Never mark an item done without empirical verification.
5. **Mandatory Session Handover:** Before ending any coding session, update `handover.md` with exact completed tasks, failing tests, current branch/build status, and the exact next atomic task.
6. **Empirical Proof Gate:** Every completed feature requires:
   - `npm run typecheck` passing with 0 errors
   - `npm run test` (Vitest headless unit + Monte Carlo balance tests) passing
   - `npm run build` succeeding cleanly
   - Playwright screenshot or DOM/canvas state assertion verifying the rendered feature visually when UI/Phaser scenes change

## Directory Architecture
```
src/
  core/
    rng.ts
    types.ts
    board.ts
    chainResolver.ts
    scoring.ts
    bossHooks.ts
    shop.ts
    runState.ts
    saveManager.ts
  data/
    ladders.json
    snakes.json
    dice.json
    bosses.json
    totems_and_glyphs.json
  audio/
    sfxSynth.ts
  scenes/
    BootScene.ts
    TitleScene.ts
    BoardScene.ts
    ShopScene.ts
    CodexScene.ts
    RunSummaryScene.ts
  ui/
    hudOverlay.ts
    tooltipSystem.ts
tests/
  chainResolver.test.ts
  bossRules.test.ts
  monteCarloBalance.test.ts
```

## Coding & Performance Constraints
- Keep single-bundle web build under **5 MB gzipped** for instant itch.io browser load.
- Maintain steady **60 FPS** on integrated-GPU laptops (avoid per-frame shader recompilation; leverage Phaser 4.3 `SDF` shapes and batched `Mesh2D` / `Graphics` caching).
- All chain animations must support **1× / 2× / 4× Speed Toggle** and an instant **Skip Animation** hotkey (`Space`).
