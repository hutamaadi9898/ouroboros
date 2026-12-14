# 05 — Board Totems (16 Relics) & Tile Glyphs (10 Enchantments, v2.0)

Ouroboros anchors passive progression directly to **board geometry, Nudge economy, dice forging, Overdrive thresholds, and floor tiles**. Structured definitions live in `data/totems_and_glyphs.json`.

## Part A: Board Totems (Max 5 Active Slots)

### Common Totems (6)
| ID | Name | Cost | Trigger | Global Effect |
| :--- | :--- | :---: | :---: | :--- |
| `tot_cornerstone` | **Cornerstone Idol** | 6g | `on_link_score` | Any Ladder or Snake anchored on a board edge tile (Col 1 or Col 10) gives +30% Points or +0.2x Mult. |
| `tot_momentum` | **Kinetic Flywheel** | 6g | `on_walk_step` | Every tile walked adds +4 extra Roll Points (+8 on Row 6+). |
| `tot_spare_cup` | **Velvet Dice Cup** | 6g | `passive` | +1 Dice Bag equip slot (carry 4 dice instead of 3). |
| `tot_interest` | **Compound Ledger** | 7g | `on_round_clear` | Raises shop Interest cap from 5 Gold (at 25g) to 10 Gold (at 50g). |
| `tot_shortcut` | **Rung Wax** | 5g | `on_climb` | All Ladders gain +2 base Points per tile climbed. |
| `tot_fang_polish` | **Venom Gland** | 6g | `on_slide` | All Snakes gain +0.15x Mult. |

### Uncommon Totems (5)
| ID | Name | Cost | Trigger | Global Effect |
| :--- | :--- | :---: | :---: | :--- |
| `tot_overclock` | **Perpetual Gearbox** | 8g | `on_overdrive` | Overdrive triggers at 8 chain links instead of 10, and grants ×2.5 Mult instead of ×2.0. |
| `tot_architect` | **Surveyor's Compass** | 8g | `on_shop_phase` | During every Shop phase, freely move 1 existing Ladder or Snake anywhere on the board. |
| `tot_nudge_pack` | **Brass Calipers** | 7g | `on_round_start` | +2 extra Round Nudges every round (4 total instead of 2). |
| `tot_double_dip` | **Twin Echo Bell** | 9g | `on_link_score` | Your FIRST roll of every round triggers all Ladders and Snakes twice for scoring. |
| `tot_row_master` | **Horizon Prism** | 8g | `on_chain_link` | Crossing row boundaries during a chain adds +0.15x Roll Mult per row crossed. |

### Rare Totems (4)
| ID | Name | Cost | Trigger | Global Effect |
| :--- | :--- | :---: | :---: | :--- |
| `tot_tile100` | **Summit Crown** | 10g | `on_goal_reach` | Reaching Tile 100 no longer ends the round early (up to 2×/round); grants ×2.0 Roll Mult and warps you back to Tile 1. |
| `tot_dice_smith` | **Pips Anvil** | 10g | `on_shop_phase` | Each Shop phase, permanently add +1 or -1 to any single face on one of your Dice. |
| `tot_synergy` | **Twin Serpents Seal** | 11g | `on_slide` | Chaining Snake → Snake directly without a Ladder in between grants +1 Extra Roll (max 2/round). |
| `tot_glyph_amp` | **Runic Chisel** | 10g | `on_glyph_trigger` | All Tile Glyphs trigger twice when stepped on or passed over. |

### Mythic Totems (1)
| ID | Name | Cost | Trigger | Global Effect |
| :--- | :--- | :---: | :---: | :--- |
| `tot_infinity_engine` | **Ouroboros Heart** | 15g | `passive` | Raises Chain Cap to 20 and Link Charges to 3/roll. Every link beyond 10 multiplies Roll Score by ×1.15 per link. |

---

## Part B: Tile Glyphs (10 Permanent Floor Enchantments)
Each tile (`2–99`) may hold **1 Tile Glyph** alongside a Ladder/Snake anchor.

| ID | Name | Cost | Trigger | Floor Effect |
| :--- | :--- | :---: | :---: | :--- |
| `gly_gold` | **Mint Glyph** | 3g | `on_step_or_pass` | Landing on or passing this tile grants +2 Gold (once per round). |
| `gly_boost` | **Spring Pad** | 3g | `on_walk_end` | Ending a walk on this tile launches you +3 tiles forward automatically. |
| `gly_anchor` | **Brake Tile** | 4g | `on_walk_step` | Token ALWAYS stops on this tile even if your roll would pass over it (toggleable before rolling). |
| `gly_mult` | **Prism Tile** | 4g | `on_link_start_or_land` | Landing on or starting a link from this tile adds +0.4x Roll Mult. |
| `gly_pts` | **Quarry Tile** | 3g | `on_step_or_chain` | Adds +40 flat Roll Points whenever stepped on during a walk or chain. |
| `gly_roll` | **Chrono Tile** | 5g | `on_walk_end` | Grants +1 Extra Roll when landed on directly (once per round). |
| `gly_portal` | **Warp Pair** | 6g | `on_chain_check` | Placed as two linked tiles; landing on A teleports to B without consuming a chain link (max 1 warp/roll). |
| `gly_mirror` | **Clone Glyph** | 5g | `on_link_score` | Any Ladder base or Snake head anchored on this tile scores twice when triggered. |
| `gly_shield` | **Ward Tile** | 4g | `passive` | Protects any Ladder or Snake anchored on this tile from Boss disabling, freezing, flipping, shifting, or Glass shattering. |
| `gly_overdrive` | **Catalyst Tile** | 5g | `on_step_or_chain` | Landing here counts as +2 Chain Links toward Overdrive (max 2 triggers/roll). |
