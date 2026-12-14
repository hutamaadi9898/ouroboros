# 08 — Endgame, Coil Ranks, Starting Boards & Meta-Progression (v2.0)

All Ascension tiers and Starting Boards are fully data-driven in `data/coil_ranks.json` and `data/starting_boards.json`.

## 1. Coil Ranks (8 Cumulative Ascension Tiers)
| Rank | Title | Cumulative Modifier Added |
| :---: | :--- | :--- |
| **1** | **Copper Coil** | Standard baseline ruleset. |
| **2** | **Bronze Coil** | All Boss Blind quotas **+20%**. |
| **3** | **Iron Coil** | Start each run with **1 fewer starter Ladder** (lowest non-chain starter removed). |
| **4** | **Silver Coil** | Shop reroll base cost rises **3g → 4g**. |
| **5** | **Venom Coil** | Max Rolls reduced **6 → 5** on Small & Big Blinds (Boss remains 6). |
| **6** | **Obsidian Coil** | From Ante 3+, 2 random empty tiles per round spawn as **Hazard Tiles** (`-0.25x RollMult` if landed on). |
| **7** | **Eclipse Coil** | All Blind quotas **+35%** (multiplicative with Coil 2 on Bosses). |
| **8** | **Ouroboros Ascendant** | Ante 8 spawns **1 Apex Boss + 1 non-conflicting Standard Boss** simultaneously. Unlocks Golden Board Frame. |

---

## 2. Six Unlockable Starting Boards (`data/starting_boards.json`)
| ID | Board Name | Grid | Unlock Condition | Starting Twist |
| :--- | :--- | :---: | :--- | :--- |
| `brd_classic` | **Classic 10×10** | 10×10 | Default | 5 Cedar Rungs + 4 Garden Adders + Standard Die. |
| `brd_vipers` | **Pit of Vipers** | 10×10 | Trigger a 10-link Overdrive | 6 Snakes, 2 Ladders, Standard + Loaded Evens Die. |
| `brd_skyscraper` | **Skyscraper** | 10×10 | Score 50,000 in one roll | 2 Skyhook Elevators + 2 Constrictor Boas + Row-Hopper Die (`+10%` quota). |
| `brd_pocket8` | **Pocket 8×8 (Sprint)** | 8×8 | Clear Ante 8 on Classic | 64-tile board (Goal = 64), 5 Rolls, +2g start, `-15%` quota, fast 12-min runs. |
| `brd_artisan` | **Artisan's Blueprint** | 10×10 | Place 25 custom links | 0 starter links, **22 Starting Gold**, 3 Base Nudges, Turn-0 Shop to wire from scratch. |
| `brd_chaos` | **Chaos Seed** | 10×10 | Win on Coil Rank 3 | Procedural starting links, Wild Surge Die, duplicate Totems/Dice allowed, 5 random Glyphs. |

---

## 3. Endless Mode (Ante 9 → ∞) & Daily Seeded Challenge
- **Endless Mode:** Unlocks immediately upon beating Ante 8. Every Boss Blind combines `1 Apex + 1 Standard` (validated via `conflict_ids`). Scaling caps on *Escalator*, *Venom Cobra*, and *Sovereign Stair* unlock cleanly, transitioning into `BigNum` scientific notation (`1.42e15`).
- **Daily Seeded Challenge:** Global deterministic UTC seed (`YYYY-MM-DD`). One official scored attempt per day; unlimited practice runs afterward.

---

## 4. Meta-Progression & 30 Achievements
Meta unlocks expand **horizontal variety** (boards, Mythics, cosmetics), never vertical stat inflation:
- **10 Discovery Unlocks:** In-run feats unlock Mythic links/dice/totems (e.g., *Climb 5 Ladders in 1 roll* → unlocks *Jacob's Infinite*; *Survive Tile 100* → unlocks *Summit Crown*).
- **12 Mastery Achievements:** Beat all 4 Apex Bosses, Beat Coil Rank 8, Win on all 6 Starting Boards, Hit `1e9` in a single roll, Win without buying a Snake.
- **8 Clip-Worthy Secret Feats:** Overdrive on Roll 1 of Ante 1; Shatter 2 Glass Asps in one roll; Trigger `×4.0` Möbius Overdrive; Beat *Gravity Flip* with zero downward slides.
