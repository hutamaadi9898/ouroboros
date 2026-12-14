# 03 — Complete Snake Catalog (18 Snakes, v2.0)

Snakes are your **Multiplier & Loop-Reset Engine**. Sliding down a Snake multiplies `RollMult` (`RollMult *= effectiveMult`), consumes **1 Link Charge** (2 charges per Snake per roll), and drops your token into lower rows to feed the next Ladder.
All structured machine parameters live in `data/snakes.json` and conform to `SnakeDef` in `data/schemas.ts`.

## Common Snakes (6)
| ID | Name | Cost | Drop | Mult | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `snk_garden` | **Garden Adder** | 4g | 8–30 | ×1.5 | `on_slide` | Clean ×1.5 Mult on slide. Bread-and-butter loop closer. | Head cannot be Tile 100; tail cannot be Tile 1. |
| `snk_nudge` | **Nudge Viper** | 5g | 5–18 | ×1.4 | `on_slide` | ×1.4 Mult, then automatically nudges your token +1 tile forward from the tail. | Clamped at goalTile-1 unless Gravity Flip; +1 nudge CAN trigger a Ladder or Snake on tail+1. |
| `snk_python` | **Shedding Python** | 5g | 12–35 | ×1.35 | `on_slide` | ×1.35 Mult and drops +20 Point 'Scale' tokens on 4 seeded tiles between head and tail for this round. | Stepping on a Scale consumes it (+20 Roll Points). Max 12 active Scales on board. |
| `snk_rattler` | **Rattlesnake** | 5g | 10–28 | ×1.25 | `on_slide` | Base ×1.25 Mult, plus +0.12x for each link already completed earlier in this roll. | Chain count includes ladders and snakes prior to this slide. |
| `snk_backstep` | **Sidewinder** | 5g | 6–20 | ×1.4 | `on_slide` | ×1.4 Mult, then nudges your token -1 tile backward from the tail. | Clamped at Tile 1; triggers links on tail-1. |
| `snk_miser` | **Copperhead** | 4g | 10–30 | ×1.35 | `on_slide` | ×1.35 Mult and awards +3 Gold on the first slide each round. | Gold triggers once per round per Copperhead. |

## Uncommon Snakes (5)
| ID | Name | Cost | Drop | Mult | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `snk_cobra` | **Venom Cobra** | 7g | 10–35 | ×1.5 | `on_slide` | ×1.5 Mult. Permanently increases its own multiplier by +0.1x every time you ride it (cap ×3.5 in Standard; uncapped in Endless). | Scaling triggers once per slide (max +0.2x per roll with default 2 charges). |
| `snk_ouroboros` | **Ouroboros Coil** | 8g | 0–0 | Special | `on_slide` | Occupies a single tile (head == tail). Teleports you back to your turn-start tile and doubles all Roll Points gained so far. | Max 1 trigger per roll to prevent zero-movement stalls; counts as 1 Snake chain link. |
| `snk_boa` | **Constrictor Boa** | 7g | 20–50 | ×1.2 | `on_slide` | Base ×1.2 Mult plus +0.15x per 10 tiles dropped (40-tile drop = ×1.80 Mult + 100 flat Points). | Uses floor((from - to) / 10) for scaling steps; requires min_drop >= 20 at placement. |
| `snk_mimic` | **Coral Mimic** | 7g | 8–25 | ×1.4 | `on_slide` | ×1.4 Mult. If entered directly from a Ladder top, immediately grants +1 Extra Roll (once per round). | Must be directly preceded by a Ladder in the same roll. |
| `snk_magnet` | **Hypno Basilisk** | 6g | 10–30 | ×1.5 | `on_walk_end` | Pulls your token onto its head if a dice walk stops 1 tile before or after it on an empty tile. | Priority: Direct link > Magnet Rail > Hypno Basilisk; tie between two Basilisks resolves to higher tile index. |

## Rare Snakes (4)
| ID | Name | Cost | Drop | Mult | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `snk_hydra` | **Twin-Head Hydra** | 9g | 12–35 | ×1.75 | `on_slide` | Places 2 heads feeding into 1 shared tail. Either head gives ×1.75 Mult; riding the second distinct head in the same round gives ×2.4 Mult. | Each head tracks its own Link Charge (2 each). Both heads must satisfy min_drop >= 12 above shared tail. |
| `snk_glass` | **Glass Asp** | 8g | 10–30 | ×2.5 | `on_slide` | Massive ×2.5 Mult, with a 25% seeded chance to shatter after sliding (removed from board). | Shatter check rolls on rng.stream('events') AFTER multiplier applies; Ward Tile prevents shattering. |
| `snk_phantom` | **Phase Wyrm** | 9g | 10–30 | ×1.6 | `on_slide` | ×1.6 Mult. Grants 'Phased' for your next roll: you may choose to IGNORE any single Snake or Ladder you land on. | Phased prompt appears only when landing on a link; expires at end of next roll. |
| `snk_banker` | **Gilded Mamba** | 9g | 12–32 | ×1.5 | `on_slide` | ×1.5 Mult, plus +0.04x per Gold spent in the previous shop (cap +1.5x). | Tracks Gold spent during the most recent shop visit only. |

## Mythic Snakes (3)
| ID | Name | Cost | Drop | Mult | Trigger | Effect | Edge Cases |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `snk_jormungandr` | **World Serpent** | 14g | 40–88 | ×2.8 | `on_slide` | Must span >= 40 tiles. Grants ×2.8 Mult and re-scores EVERY Ladder climbed earlier in this roll (points only). | Re-scored ladders do not consume Link Charges or move the token. |
| `snk_alchemy` | **Quicksilver Leviathan** | 13g | 10–35 | ×1.8 | `on_slide` | ×1.8 Mult. Once per round, permanently adds +1 base Points/tile per current chain link to the next Ladder you climb. | Persists on that specific Ladder instance for the rest of the run. |
| `snk_infinity` | **Möbius Fang** | 14g | 10–30 | ×2.0 | `on_overdrive` | ×2.0 Mult. If ridden in a roll that hits Overdrive (10+ links), fires a second ×2.0 Overdrive detonation (total ×4.0). | Max 1 Möbius detonation per roll even if ridden twice. |
