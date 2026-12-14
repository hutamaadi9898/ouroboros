# 12 — QA Test Matrix, Opt-In Telemetry, Localization & Launch Gates

## 1. Mandatory Automated Test Suite (`npm run test`)
Every commit must pass **100% of headless tests** before merge:
- **Catalog Coverage (96 tests):** At least 1 deterministic Vitest unit test per Ladder (18), Snake (18), Die (18), Totem (16), Glyph (10), and Boss (16).
- **12 Mandatory Cross-Interaction Regression Tests:**
  1. `2-Piece Loop Fatigue`: `Ladder(11→34) + Snake(34→11)` halts cleanly at 4 links (2 charges each), never freezes, never triggers Overdrive alone.
  2. `Per-Roll Banking`: Two identical rolls sum linearly (`2 × RollScore`), never compounding `RollMult` across rolls.
  3. `Gravity Flip + Split Ladder`: Both tops descend to the shared base and award climb points.
  4. `Gravity Flip + Ward Tile`: Warded Ladder base remains upward while unwarded Ladders invert.
  5. `Molting King Collision`: Snake at head=99 or colliding with an existing anchor skips shift cleanly.
  6. `Magnet Rail vs Hypno Basilisk`: Landing equidistant between both pulls strictly to Magnet Rail (priority 2 < 3).
  7. `Anvil Die 0 on Tile 1`: Grants `+30 Roll Points` fallback without infinite loop.
  8. `Split Die Chain Mid-Step`: Step 1 resolves full chain before Step 2 walks from the chain exit tile.
  9. `Glass Asp + Ward Tile`: Warded Glass Asp never shatters across 1,000 seeded rolls.
  10. `Ouroboros Coil Cap`: Triggers at most once per roll even inside a closed loop.
  11. `Endless Dual-Boss Conflict Filter`: Zero conflicting pairs generated across 10,000 seeded Endless Antes.
  12. `BigNum Overflow Guard`: 20-link Endless chain with Mythic scaling produces valid normalized `{ mantissa, exponent }` with zero `NaN`/`Infinity`.

---

## 2. Opt-In Privacy-Safe Telemetry Schema (Demo & Beta Only)
Disabled unless the user clicks *"Help balance Ouroboros (anonymous run stats)"* on first launch. Collects **zero PII, zero IP storage, zero user IDs**—only a lightweight end-of-run JSON payload:
```json
{
  "buildVersion": "0.5.0-demo",
  "boardId": "brd_classic",
  "coilRank": 1,
  "anteReached": 4,
  "blindReached": "boss",
  "activeBossId": "boss_molting_king",
  "won": false,
  "sessionSeconds": 842,
  "maxChainLength": 9,
  "totalNudgesUsed": 18,
  "topScore": "24850",
  "ownedLadderIds": ["lad_wooden", "lad_escalator"],
  "ownedSnakeIds": ["snk_garden", "snk_cobra"],
  "ownedDieIds": ["die_standard", "die_evens"],
  "ownedTotemIds": ["tot_overclock"]
}
```
Used solely to plot death-ante histograms and detect over/under-picked upgrades during itch.io & Patreon beta.

---

## 3. Localization (i18n) Architecture
- All UI strings live in `src/locales/en.json` with flat dot-keys (`ui.roll_btn`, `ladder.lad_escalator.desc`) and `{token}` interpolation (`"Gains +{pts} Points"`).
- **Text Budget:** Keep total game word count under **3,200 words** so translating into 9 languages (`EN, ID, ZH-CN, JA, KO, ES, PT-BR, DE, FR`) stays fast and affordable.
- **CJK & Mobile Typography:** Load fallback bitmap/system font stack for CJK glyphs and allow `+30%` horizontal text expansion on buttons (for German/Spanish).

---

## 4. Hard Launch Exit Gates
- **itch.io Demo Exit Gate:**
  - `0` P0/P1 bugs or softlocks across 100 Playwright + human playtest runs
  - Median first-session duration `>= 12 minutes`
  - Ante 1 Small Blind pass rate `>= 92%` in live telemetry
  - Web bundle `<= 3.5 MB` gzipped; cold load `< 3.0s` on 4G throttle
- **Steam v1.0 Exit Gate:**
  - All 30 Steam Achievements verified via live Steamworks test app
  - Steam Deck `1280×800` steady 60 FPS with 100% gamepad-only completion of a full 8-Ante run
  - Save migration test passing from Demo v0.5 save into Steam v1.0 seamlessly
