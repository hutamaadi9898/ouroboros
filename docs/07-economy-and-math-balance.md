# 07 — Economy, Scoring Math & Monte Carlo Verification (v2.0)

## 1. Per-Roll Banking Formula
Every roll resolves independently as its own scoring "hand" and banks into `RoundTotal`:

$$\text{RollScore}_r = \left\lfloor \left(3 \cdot \text{TilesWalked} + \sum \text{LadderPts} + \sum \text{GlyphPts}\right) \times \left(\prod \text{SnakeMult}_i \times \text{OverdriveMult}\right) \right\rfloor$$

$$\text{RoundTotal} = \sum_{r=1}^{R} \text{RollScore}_r$$

### Why Per-Roll Banking + 2-Charge Link Fatigue?
1. **Eliminates Cross-Roll Runaway:** Hitting a strong circuit twice doubles your score (`2×`) instead of squaring it (`716,000` on Ante 1).
2. **Eliminates 2-Piece Infinite Loop Cheese:** With **2 Link Charges per piece per roll**, closing a single `Ladder ↔ Snake` pair stops cleanly at **4 links** (a rewarding 3× jump, not an instant 12-link Overdrive). Reaching **10-link Overdrive** demands wiring 5+ distinct pieces into a real multi-node circuit.
3. **Eliminates Zero-Score Frustration:** `+3 Walk Points/tile` plus **2 Round Nudges (`±1`)** guarantees 0.0% zero-score rounds and turns every roll into an intentional puzzle.

---

## 2. Empirically Verified Monte Carlo Benchmarks (`data/monte_carlo_report.json`)
Simulated across **5,000 trials per tier** using the exact v2.0 engine rules:

| Benchmark Tier | Quota | Pass Rate | P10 Score | Median Score | P90 Score | Zero-Score % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ante 1 Small (Starter, 0 buys)** | 220 | **100.0%** | 358 | 487 | 736 | 0.0% |
| **Ante 1 Boss (+1 bought Snake)** | 500 | **81.5%** | 402 | 1,436 | 2,484 | 0.0% |
| **Ante 4 Boss (Mid-Game Circuit)** | 16,000 | **83.4%** | 7,345 | 33,892 | 74,538 | 0.0% |
| **Ante 6 Boss (Overdrive Circuit)** | 125,000 | **70.0%** | 51,311 | 158,339 | 213,046 | 0.0% |
| **Ante 8 Apex (Endgame Circuit)** | 1,800,000 | **84.1%** | 1,640,538 | 4,615,649 | 6,313,274 | 0.0% |

---

## 3. Ante 1–8 Quota Curve (`data/ante_quotas.csv`)
| Ante | Small Blind | Big Blind | Boss Blind | Base Clear Gold | Target Engine State |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | 220 | 340 | 500 | 5g | Starter board + 1st loop link (2–4 chain) |
| **2** | 700 | 1,050 | 1,500 | 6g | Wired 4–5 link circuit + 1 utility Die |
| **3** | 2,200 | 3,300 | 4,800 | 6g | Scaling piece (Escalator/Cobra) + 1 Totem |
| **4** | 7,000 | 10,500 | 16,000 | 7g | Consistent 7–9 chain + Dice parity control |
| **5** | 20,000 | 32,000 | 48,000 | 7g | First 10-link Overdrive hits + Glyphs |
| **6** | 55,000 | 85,000 | 125,000 | 8g | Reliable 10–12 link Overdrive circuit |
| **7** | 175,000 | 270,000 | 420,000 | 8g | Scaled Overdrive + Rare/Mythic synergy |
| **8** | 650,000 | 1,000,000 | 1,800,000 | 10g | Apex-countered 12–16 link Mythic circuit |

---

## 4. Gold, Interest & Overkill Economy
- **Round Clear Payout:** `BaseGold(Ante)` + Blind Bonus (`+0g` Small / `+1g` Big / `+2g` Boss) + **Interest** + **Overkill Bonus**.
- **Interest:** `+1g` per `5g` held at round clear, capped at **+5g** (`+10g` with *Compound Ledger*).
- **Overkill Bonus:** Beat Quota by `≥ 2.0×` for `+1g`, or `≥ 5.0×` for `+2g`—rewarding strong engines without discouraging players from playing out all 6 rolls.
- **Shop Inventory:** 2 Board Pieces (Ladders/Snakes), 1 Die, 1 Board Totem, 2 Tile Glyphs, plus always-available **Relocation Voucher (3g)**, **Remove Piece (4g, +1g/use)**, and **Reroll Shop (3g, +1g/reroll in same visit)**.
- **Starter Board Guarantee (`brd_classic`):** Starts with 5 Cedar Rungs (`3→21`, `6→25`, `9→28`, `14→38`, `31→58`) and 4 Garden Adders (`21→9`, `25→14`, `42→19`, `62→31`), exposing two natural starter chains (`3→21→9→28` and `6→25→14→38`) on Turn 1.
