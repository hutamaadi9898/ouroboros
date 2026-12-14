# 04 — Complete Dice Catalog (18 Dice, v2.0)

Dice control **RNG, board positioning, and Nudge efficiency**. Players start with **Standard Die** and carry up to **3 Dice** (4 with *Velvet Dice Cup*). Before every roll, players select any equipped Die; after rolling, players may spend one of their **2 Round Nudges (`±1`)** to lock onto an exact circuit entry tile.
All structured parameters live in `data/dice.json` (`DieDef`).

## Starter Dice (1)
| ID | Name | Cost | Faces | Effect Type | Special Mechanic | Archetype |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `die_standard` | **Standard Die** | 0g | `[1, 2, 3, 4, 5, 6]` | `standard` | Default balanced die. Always in your starting bag. | Core |

## Common Dice (5)
| ID | Name | Cost | Faces | Effect Type | Special Mechanic | Archetype |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `die_evens` | **Loaded Evens** | 5g | `[2, 2, 4, 4, 6, 6]` | `standard` | Guaranteed even movement. Doubles predictability on parity-aligned boards. | Parity |
| `die_odds` | **Loaded Odds** | 5g | `[1, 1, 3, 3, 5, 5]` | `standard` | Guaranteed odd movement. Ideal for odd-offset ladder setups. | Parity |
| `die_crawler` | **Inchworm Die** | 5g | `[1, 1, 2, 2, 3, 3]` | `standard` | Ultra-tight movement for navigating dense low-altitude loops. | Loop |
| `die_sprinter` | **Sprinter Die** | 5g | `[4, 4, 5, 5, 6, 6]` | `standard` | High movement to leap over dead zones and reach mid-board setups fast. | Tall |
| `die_reverse` | **Reverse Die** | 6g | `[-3, -2, -1, 1, 2, 3]` | `bidirectional` | Can move backward to re-trigger a Snake head or Ladder base you just passed. | Loop |

## Uncommon Dice (5)
| ID | Name | Cost | Faces | Effect Type | Special Mechanic | Archetype |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `die_split` | **Split Die** | 7g | `[1+1, 1+2, 2+1, 2+2, 2+3, 3+3]` | `two_phase_walk` | Applies two sequential mini-steps in one roll, resolving any chain after step 1 before walking step 2. | Combo |
| `die_sniper` | **Sniper Die** | 7g | `[1, 2, 3, 4, 5, 6]` | `roll_twice_choose_one` | Rolls twice and lets you choose which result to apply (before Nudges). | Control |
| `die_heavy` | **Anvil Die** | 7g | `[0, 0, 1, 2, 3, 4]` | `zero_retrigger` | Rolling 0 re-triggers the exact tile you stand on (refreshes link check; on Tile 1 grants +30 Points). | Loop |
| `die_vault` | **Row-Hopper** | 8g | `[8, 9, 10, 10, 11, 12]` | `landing_bonus_pts` | Jumps roughly one full row upward and grants +35 Roll Points on landing. | Tall |
| `die_greedy` | **Midas Die** | 7g | `[1, 2, 3, 4, 5, 6]` | `gold_from_face` | Awards Gold equal to ceil(rolled face / 2), max +3 Gold per roll. | Economy |

## Rare Dice (4)
| ID | Name | Cost | Faces | Effect Type | Special Mechanic | Archetype |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `die_twin` | **Twin-Cast Die** | 9g | `[1, 2, 3, 4, 5, 6]` | `refund_on_chain` | If this roll triggers a chain of 4+ links, immediately refund +1 Roll (once per round). | Chain |
| `die_nudge` | **Calibration Die** | 9g | `[1, 2, 3, 4, 5, 6]` | `free_nudge` | Grants 1 FREE ±1 Nudge every time it is rolled (stacks with a Round Nudge for ±2 surgical precision). | Control |
| `die_chaos` | **Wild Surge Die** | 9g | `[-6, -3, 0, 5, 8, 12]` | `start_roll_mult` | Starts the roll at ×1.4 Mult automatically, regardless of landing tile. | Risk-Reward |
| `die_mirror` | **Echo Die** | 10g | `[LAST, LAST, LAST, 1, 2, 3]` | `repeat_last_roll` | 'LAST' repeats the exact effective movement of your previous roll (defaults to +3 on Roll 1). | Loop |

## Mythic Dice (3)
| ID | Name | Cost | Faces | Effect Type | Special Mechanic | Archetype |
| :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| `die_oracle` | **Oracle Die** | 13g | `[1, 2, 3, 4, 5, 6]` | `choose_exact_face` | Once per round, directly CHOOSE any face on this die instead of rolling randomly. | Control |
| `die_ouroboros` | **Ouroboros Die** | 14g | `[2, 3, 4, 5, 6, LOOP]` | `warp_nearest_ladder` | 'LOOP' teleports directly to the nearest Ladder base ahead (or lowest on board) and starts the chain at ×1.5 Mult. | Endgame |
| `die_quantum` | **Quantum Die** | 14g | `[1, 2, 3, 4, 5, 6]` | `dual_ghost_simulation` | Simulates two ghost paths (roll and roll+1) simultaneously and commits whichever produces the higher Roll Score. | Endgame |
