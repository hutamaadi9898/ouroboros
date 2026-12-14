# 02 — Complete Ladder Catalog (18 Ladders, v2.0)

Ladders are your **Base Points Engine**. Every climb adds `(to - from) × base_rate + bonuses` to `RollPoints` and consumes **1 Link Charge** (2 charges per Ladder per roll).
All structured machine parameters live in `data/ladders.json` and conform to `LadderDef` in `data/schemas.ts`.

## Common Ladders (6)
| ID | Name | Cost | Span | Rate | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `lad_wooden` | **Cedar Rung** | 4g | 8–30 | +5 | `on_climb` | +5 Points per tile climbed. Clean starter point generator. | Cannot start on Tile 1 or end on Tile 100. |
| `lad_escalator` | **Escalator** | 5g | 8–25 | +4 | `on_climb` | Permanently gains +20 flat Points every time you climb it during the run (cap +1,000 in Standard; uncapped in Endless). | Bonus persists across rounds and Antes; resets only on new run. |
| `lad_tax` | **Gilded Ladder** | 5g | 10–35 | +3 | `on_climb` | Awards +2 Gold for every board row ascended (max +6 Gold per climb, up to 2 times per round). | Row delta = abs(row(to) - row(from)). |
| `lad_stepstool` | **Stepstool** | 3g | 2–9 | +12 | `on_climb` | Short precision ladder with high per-tile value (+12 Points/tile). Ideal for bridging into Snake heads. | Allows same-row climbs as long as to > from. |
| `lad_rope` | **Rope Ladder** | 4g | 10–30 | +5 | `on_shop_phase` | Can be freely relocated once per shop phase at 0 Gold cost. | Relocation preserves existing run-scaling buffs if any. |
| `lad_spark` | **Copper Rail** | 4g | 8–28 | +4 | `on_climb` | Grants +25 bonus Points for every Snake already ridden earlier in the same roll. | Counts only Snakes triggered within the current roll chain. |

## Uncommon Ladders (5)
| ID | Name | Cost | Span | Rate | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `lad_bumper` | **Bumper Rung** | 6g | 8–26 | +4 | `on_climb` | Grants +1 Extra Roll the first time you climb it each round. | Triggers max once per round per Bumper Rung instance. |
| `lad_split` | **Split Ladder** | 7g | 10–32 | +5 | `on_climb` | Has 1 base and 2 tops. Landing on the base pauses the chain so you choose which top to exit from. | Under Gravity Flip Boss, BOTH tops slide down to the shared base. Speed-toggle cleanly pauses on modal. |
| `lad_echo` | **Echo Rung** | 7g | 8–25 | +5 | `on_climb` | Scores its climb points TWICE if entered directly from a Snake tail. | Does not double if entered from a normal dice walk or Warp Pair. |
| `lad_magnet` | **Magnet Rail** | 6g | 10–30 | +4 | `on_walk_end` | If your dice walk stops 1 tile BEFORE or AFTER this ladder's base on an empty tile, pulls you onto the base. | Priority: Direct tile link > Magnet Rail > Hypno Basilisk; tie between two Magnets resolves to higher tile index. |
| `lad_scaffolding` | **Scaffolding** | 6g | 10–24 | +4 | `on_round_clear` | After each cleared round, its top climbs +3 tiles higher (up to Tile 99). Toggleable lock prevents breaking a wired loop. | Player may click 'Lock Top' in Shop to freeze growth once aligned with a Snake head. |

## Rare Ladders (4)
| ID | Name | Cost | Span | Rate | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `lad_capacitor` | **Flux Capacitor** | 8g | 10–35 | +5 | `on_climb` | Odd climbs store 50% of climb points as charge; even climbs release stored charge doubled (+200%). | Stored charge resets at end of round. |
| `lad_mirror` | **Prism Ladder** | 9g | 10–30 | +6 | `on_climb` | Grants +6 pts/tile AND applies the multiplier of the last Snake ridden in the current roll (without sliding down). | If no Snake was ridden earlier in this roll, acts as a +6 pts/tile ladder only. |
| `lad_express` | **Skyhook Elevator** | 8g | 25–60 | +7 | `on_climb` | Massive vertical climb (+7 pts/tile). Multiplies Roll Mult by ×1.4 if climb spans >= 40 tiles. | Cannot end on Tile 100 (max Tile 99). |
| `lad_diceforge` | **Pips Ladder** | 9g | 8–25 | +5 | `on_climb` | Multiplies its base climb points by abs(effective die roll value) that started this turn (clamped 1×–12×). | Uses final post-nudge movement value; Split Die uses sum of both mini-steps. |

## Mythic Ladders (3)
| ID | Name | Cost | Span | Rate | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `lad_jacobs` | **Jacob's Infinite** | 12g | 12–40 | +8 | `on_climb` | Every tile passed between base and top triggers any Tile Glyphs on those skipped tiles. | Evaluates tile glyphs strictly in ascending order between from+1 and to-1 (excluding Warp Pair). |
| `lad_chronos` | **Chronos Rung** | 13g | 10–30 | +6 | `on_climb` | Climbing grants +4 Max Chain Cap (up to +8) and +1 extra Link Charge to all pieces for this roll. | Allows chains up to 20 links and 3 triggers per piece within the roll. |
| `lad_midas` | **Sovereign Stair** | 12g | 10–35 | +5 | `on_climb` | Adds +4 extra Points/tile for every 5 Gold held (cap +40/tile in Standard; uncapped in Endless). | Evaluates live Gold count at the moment of climb. |
