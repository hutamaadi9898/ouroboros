# 01 — Game Vision & Core Loop (v2.0)

## 1. Design Philosophy
Ouroboros takes the most universally recognized board game on earth—**Snakes & Ladders**—and inverts its win condition into a tactile, spatial engine-builder:
- **Instant Comprehension:** Everyone grasps Ladders = Up and Snakes = Down in 3 seconds.
- **Spatial Circuit Engineering:** Players physically buy and wire Ladders, Snakes, and Tile Glyphs onto exact tile coordinates to craft multi-node pinball circuits.
- **Tactical RNG Agency (2 Round Nudges):** Like Discards in *Balatro*, every round grants **2 Nudges** (`-1` or `+1` post-roll adjustment) so smart players steer into their circuit instead of losing to unlucky rolls.
- **Anti-Cheese Circuit Depth (Link Charge Cap):** Each individual Ladder or Snake has **2 Link Charges (`● ●`) per roll**. A simple 2-piece loop (`A ↔ B`) yields a satisfying 4-link burst and then cools down for that roll—meaning a true 10-link **Ouroboros Overdrive** requires wiring a genuine multi-piece circuit across the board.

---

## 2. Run Structure (Standard 8-Ante Run = 24 Rounds)
- **Round 1 — Small Blind:** Standard quota, no modifier. Base Clear Gold.
- **Round 2 — Big Blind:** ~1.5× Small Blind quota, no modifier. Base Clear Gold + 1g.
- **Round 3 — Boss Blind:** ~2.2× Small Blind quota + **Active Boss Rule** (previewed starting on Small Blind so players get 2 shops to prepare). Base Clear Gold + 2g + guaranteed Rare+ shop slot.
- **Ante 8 Climax:** One of **4 Final Apex Bosses**. Clearing Ante 8 wins the run, unlocks the next **Coil Rank**, and opens **Endless Mode (Ante 9+)**.

---

## 3. Turn & Chain State Machine (Per-Roll Banking)

Each round initializes:
- Token at **Tile 1**
- **6 Rolls** (`maxRolls = 6`)
- **2 Round Nudges** (`maxNudges = 2`)
- **Round Total = 0** (accumulated across rolls via **Per-Roll Banking**: `RoundTotal += floor(RollPoints × RollMult)`)

### Atomic Roll Resolution Sequence
1. **PRE-ROLL (PLANNING):**
   - Select any Die from your Dice Bag (default 3 slots).
   - Hovering a Die activates **Reachable Chain Focus**: highlights all reachable landing tiles with exact `%` odds and traces the immediate chain path while dimming unrelated links to 15%.
2. **ROLL & NUDGE PHASE:**
   - Pull deterministic result from `rng.stream('dice')`.
   - Apply die-specific selection hooks (**Sniper Die** picks 1 of 2; **Oracle Die** picks exact face; **Boss Lead Cup / Mirror Wall** modifies value).
   - Present the snappy **Nudge Bar** (`[-1] [COMMIT] [+1]`): player may spend 1 Round Nudge (or Calibration Die's free `±1`, stackable to `±2`) before walking. Pressing `Space` commits immediately.
   - Decrement `rollsLeft` by 1. Reset `RollPoints = 0`, `RollMult = 1.0`, `chainCount = 0`, and reset every piece's **Link Charges to 2** (3 with *Ouroboros Heart* / *Chronos Rung*).
3. **TILE-BY-TILE WALK:**
   - Step sequentially from `tile` to `target = clamp(tile + effectiveRoll, 1, goalTile)`.
   - Award **Base Walk Points (`+3 Points` per tile stepped)** so zero-score dead turns never occur.
   - Apply on-step triggers: **Brake Tile** (halts walk early if armed), **Scale Tokens**, **Mint/Quarry Glyphs**, **Kinetic Flywheel**.
   - On walk end, apply landing-only hooks (**Spring Pad +3**, **Chrono Tile**, **The Mire** penalty if empty) and **Magnetic Pull** (`Magnet Rail` / `Hypno Basilisk` if stopped on an empty tile).
4. **CHAIN RESOLUTION LOOP (`default chainCap = 12`, `overdriveThreshold = 10`):**
   - While `chainCount < chainCap`:
     - If active tile has an outgoing **Ladder** (or Ladder top under *Gravity Flip*) with `chargesLeft > 0` and not frozen/disabled:
       - If **Phased** buff active, offer optional Skip prompt.
       - If **Split Ladder** (normal gravity), pause and let player pick Top A or Top B.
       - Consume 1 Link Charge, increment `chainCount`, compute Ladder Points → add to `RollPoints`, animate climb, update `tile`.
     - Else if active tile has an outgoing **Snake** with `chargesLeft > 0` and not frozen/disabled:
       - Consume 1 Link Charge, increment `chainCount`, multiply `RollMult *= effectiveSnakeMult`, apply Snake effects, animate slide, update `tile`, apply post-tail offset (`Nudge Viper +1` / `Sidewinder -1`).
     - Else if active tile has an unused **Warp Pair Glyph** (max 1 warp/roll): teleport to paired tile without consuming `chainCount`.
     - Else exit loop cleanly.
5. **OVERDRIVE DETONATION:**
   - If `chainCount >= overdriveThreshold` (default **10**, or **8** with *Perpetual Gearbox*):
     - Trigger **OUROBOROS OVERDRIVE**: golden pulse, bass drop, and `RollMult *= 2.0` (`×2.5` Gearbox, `×4.0` with *Möbius Fang*).
6. **GOAL TILE CHECK (Default Tile 100):**
   - If `tile >= goalTile`:
     - If **Summit Crown** Totem is active (up to 2×/round): `RollMult *= 2.0`, warp token to Tile 1, round continues.
     - Else if **Apex Möbius Clock** is active: warp to Tile 1, halve roll score, quota `+15%`.
     - Else: add `+50 Points` finish bonus, bank roll, and set `rollsLeft = 0` (round ends immediately).
7. **BANKING & POST-ROLL HOOKS:**
   - Compute `RollScore = floor(RollPoints × RollMult)` and bank: `RoundTotal += RollScore`.
   - Execute post-roll Boss hooks (*Molting King* shifts snakes `+1`, *Frostbite Grid* freezes triggered links for 1 turn).
   - If `rollsLeft === 0`: resolve Clear (`RoundTotal >= Quota`) → Shop, or Loss → Run Summary.

---

## 4. Deterministic Interaction Priority Matrix
To guarantee zero ambiguous states in `src/core/chainResolver.ts`, all competing triggers follow this strict precedence order:

| Situation | Strict Resolution Priority (Highest → Lowest) |
| :--- | :--- |
| **Walk Stop Interception** | 1. Armed **Brake Tile** → 2. **Goal Tile (100 / 75)** → 3. Final Walk Destination |
| **Walk-End Tile Trigger** | 1. Direct Link on landed tile → 2. **Spring Pad** (+3 launch) → 3. **Magnet Rail** (±1) → 4. **Hypno Basilisk** (±1) → 5. Empty Tile (*The Mire* check) |
| **Adjacent Magnet Tie-Break** | If two Magnet Rails (or two Basilisks) are equidistant (`tile-1` and `tile+1`), ALWAYS pull to the **higher tile index** (`tile+1`). |
| **Ward Tile vs Boss Rules** | **Ward Tile** on a Ladder base or Snake head blocks: *Gravity Flip*, *Molting King* shift, *Toll Collector* tax, *Frostbite* freeze, *Odd Tax* disable, *The Unmaker* disable, *Shuffled Deck* shift, and *Glass Asp* shatter. It does NOT override global board rules (*Short Board*, *Lead Cup*, *Dampener*). |
| **Gravity Flip + Split Ladder** | Both Top A and Top B act as downward entries that slide to the shared Base. |
| **Molting King / Shuffled Deck Collisions** | Snakes shift in descending head-tile order (`99 → 2`). If `head+1` or `tail+1` hits Tile 100 or collides with another outgoing trigger, that Snake skips its shift for that turn rather than overlapping. |
| **Anvil Die (`0`) Edge Cases** | Rolling `0` does not walk (`0` walk pts) and immediately enters Chain Resolution on the current tile; if standing on Tile 1 (no link), awards `+30 Roll Points` fallback so `0` is never a dead roll. |
| **Split Die (`a+b`) Interaction** | Step `a` walks AND runs full Chain Resolution (using shared RollPoints/RollMult and Link Charges). Step `b` then walks from wherever Step `a`'s chain ended and runs Chain Resolution again before banking once. |

---

## 5. Board Geometry & Anchor Occupancy Rules
- **Grid:** 10×10 (Classic) or 8×8 (Pocket Sprint) boustrophedon (zig-zag) numbering.
- **Excluded Tiles:** Tile `1` and active `goalTile` can NEVER hold a Ladder or Snake anchor.
- **Single Outgoing Trigger:** Each tile (`2..99`) holds **at most 1 outgoing trigger** (1 Ladder base OR 1 Snake head).
- **Multi-Incoming Funneling Allowed:** Any number of Ladder tops and Snake tails may land on the same tile, AND an incoming endpoint may share a tile with an outgoing trigger to wire chains (`Ladder 3→21` + `Snake 21→9` + `Ladder 9→28`).
