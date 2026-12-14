# 06 — Complete Boss Catalog (16 Bosses) & Conflict Matrix (v2.0)

Every Ante culminates in a **Boss Blind** (Round 3). Upcoming Boss rules display on the HUD starting on Round 1 (Small Blind) so players get **2 shops** to draft counters, relocate pieces, or stamp **Ward Tiles**.

## Boss Selection & Endless Dual-Boss Rules
- **Antes 1–7:** Drawn without replacement from Standard Bosses where `min_ante <= ante <= max_ante`.
- **Ante 8:** Drawn from the **4 Final Apex Bosses**.
- **Coil Rank 8 & Endless (Ante 9+):** Spawns **1 Apex Boss + 1 Standard Boss** whose `conflict_ids` arrays do NOT mutually exclude each other (`data/bosses.json`).

## Standard Bosses — Antes 1 to 7 (12 Bosses)
| ID | Boss Name | Antes | Hook | Ward Blocks? | Conflicts | Active Rule | Counterplay |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `boss_short_board` | **The Short Board** | 1–6 | `on_round_start` | No | `apex_leviathan`, `apex_chronos` | Goal Tile moves from 100 down to Tile 75. Landing on or overshooting 75 ends the round immediately. | Use low-altitude loops (Tiles 1–60) or Reverse/Inchworm Dice. |
| `boss_gravity_flip` | **The Gravity Flip** | 2–7 | `on_chain_check` | Yes | `apex_chaos` | All non-Warded Ladders are inverted: bases do nothing; land on a Ladder TOP to slide down it for Points. | Aim for Ladder tops, protect key bases with Ward Tiles, or pair with Row-Hopper. |
| `boss_molting_king` | **The Molting King** | 2–7 | `on_roll_end` | Yes | `apex_chaos` | After every roll, all non-Warded Snakes slither +1 tile forward (both head and tail shift +1; skips shift if target tile is occupied or hits Tile 100). | Spend Round Nudges or Ward Tiles to anchor key Snake heads. |
| `boss_toll_bridge` | **The Toll Collector** | 1–5 | `on_climb` | Yes | None | Every Ladder climb costs 1 Gold; if you have 0 Gold, Ladder Points are halved. | Hold at least 8 Gold entering the Boss or equip Gilded Ladder/Copperhead. |
| `boss_frozen_rung` | **The Frostbite Grid** | 1–6 | `on_roll_end` | Yes | `apex_architect` | Any non-Warded Ladder or Snake triggered during a roll freezes for the NEXT 1 roll. | Build two separate loop paths or place Ward Tiles on your anchor link. |
| `boss_heavy_dice` | **The Lead Cup** | 2–6 | `on_die_value` | No | None | All positive dice rolls are reduced by -1 (min 1). Negative rolls become -1 stronger. | Use Round Nudges (+1) to cancel the penalty, or lean on Sprinter/Calibration Dice. |
| `boss_fog_of_war` | **The Blind Compass** | 3–7 | `on_ui_preview` | No | None | Pre-roll hover landing previews and probabilities are hidden until after you roll. | Use Mental Math + Round Nudges once the rolled number reveals. |
| `boss_short_fuse` | **The Hourglass** | 2–7 | `on_round_start` | No | None | -2 Max Rolls this round (4 base rolls instead of 6), but Quota is reduced by 15%. | Bumper Rung, Coral Mimic, and Twin-Cast Die restore tempo. |
| `boss_parity_lock` | **The Odd Tax** | 1–5 | `on_round_start` | Yes | None | All non-Warded Snakes with EVEN heads are disabled (swaps to ODD heads on Ante 4+). | Diversify Snake head parity across both odd and even tiles. |
| `boss_chain_dampener` | **The Dampener** | 3–7 | `on_round_start` | No | None | Max chain cap drops from 12 to 6 and Overdrive bonus is disabled for this round. | Pivot to big single-trigger burst (Skyhook, World Serpent, Glass Asp, Escalator). |
| `boss_quicksand` | **The Mire** | 3–7 | `on_walk_end` | No | None | Ending a dice walk on an empty tile halves your Roll Score for that roll and drains 1 Nudge if available. | Spend Nudges proactively to guarantee hitting a link on every roll. |
| `boss_ricochet` | **The Mirror Wall** | 4–7 | `on_die_value` | No | None | Dice rolls alternate direction every turn: Roll 1 forward, Roll 2 backward, Roll 3 forward, etc. | Use Reverse Die (flips back to forward on even rolls) or place mid-board loops. |

## Final Apex Bosses — Ante 8 Climax (4 Bosses)
| ID | Apex Boss Name | Hook | Ward Blocks? | Conflicts | Active Rule | Counterplay |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `apex_leviathan` | **APEX: The Ouroboros Sovereign** | `on_slide` | No | `boss_short_board`, `apex_chronos` | Starts with Goal = Tile 100. Every Snake slide drops the Goal Tile by -2 (min Tile 55). Reaching/overshooting the shrinking Goal ends the round. | Anchor your main circuit in Tiles 1–50 and burst early. |
| `apex_architect` | **APEX: The Unmaker** | `on_roll_start` | Yes | `boss_frozen_rung` | At the start of Rolls 3 and 5, disables your highest-contributing non-Warded Ladder or Snake for the rest of the round. | Protect your keystone link with a Ward Tile and build a secondary circuit. |
| `apex_chronos` | **APEX: The Möbius Clock** | `on_goal_reach` | No | `boss_short_board`, `apex_leviathan` | Tile 100 wraps infinitely back to Tile 1 without ending the round, BUT every wrap halves that roll's score and increases Quota by +15%. | Never wrap past 100—snipe Snakes in rows 7–9 to stay below the threshold. |
| `apex_chaos` | **APEX: The Shuffled Deck** | `on_round_start` | Yes | `boss_gravity_flip`, `boss_molting_king` | On round start, all non-Warded Ladders and Snakes retain their spans/drops but shift ±2 tiles without overlapping. Grants 2 free Emergency Relocations before Roll 1. | Use Ward Tiles on core nodes and spend the 2 free repairs to reconnect your loop. |
