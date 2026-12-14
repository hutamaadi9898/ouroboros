# 09 — UX, FTUE Onboarding, Clutter Mitigation, Audio & Juice (v2.0)

## 1. Visual Language (Zero-Blur SDF Vector Geometry)
- **Board Canvas:** Obsidian slate (`#0D1017`), subtle alternating cells (`#141923` / `#181E2B`), crisp monospace numerals, gold-framed Goal Tile.
- **Ladders (Cyan `#22D3EE`):** Square anchor badge + upward chevrons + glowing rung ticks.
- **Snakes (Coral `#F43F5E`):** Diamond/fang head badge + wavy Bezier tube + downward animated flow dots.
- **Link Charge Pips (`● ●`):** Two micro-dots beside every anchor show remaining triggers for the current roll (`2 → 1 → 0 dimmed at 25% opacity`), making Link Fatigue instantly legible without reading text.

---

## 2. Three-Turn Interactive FTUE (First-Time User Experience)
Zero modal tutorial walls. On a player's very first run (skippable via `Skip Tutorial`), Ante 1 Small Blind runs a seeded 3-roll guided spotlight:
- **Roll 1 (Climb & Chain):** Spotlight highlights the Roll button; seeded roll lands on Tile `3`, triggering `3→21` Ladder (`+90 pts`) → `21→9` Snake (`×1.5`) → `9→28` Ladder (`+95 pts`) → Banks **`288`** in one shot. Floating toast: *"Snakes multiply your score and drop you into Ladders!"*
- **Roll 2 (Nudge Agency):** Seeded roll lands 1 tile short of a Ladder; the **Nudge Bar (`[-1] [+1]`)** pulses gold. Toast: *"Spend 1 Nudge to steer into your circuit."*
- **Shop 1 (Wire Your First Loop):** Shop highlights a 4g Garden Adder with a dotted suggestion arrow (`28 → 6`) showing how closing a loop upgrades your board. Full player freedom from Roll 3 onward.

---

## 3. Dense-Board Clutter Mitigation (Critical for Antes 5–8)
When a late-game board holds 14–18 overlapping Ladders and Snakes, naive rendering turns into spaghetti. Ouroboros enforces **4 readability layers**:
1. **Calm Idle Opacity:** Unfocused links rest at `55%` opacity with slim `3px` strokes; anchor badges remain crisp at `95%`.
2. **Reachable Chain Focus (Die Hover):** Hovering any Die or Nudge option boosts reachable landing tiles and their full downstream chain to **`100%` neon glow (`6px`)** while dimming all non-reachable links to **`15%` opacity**.
3. **Chain Path Tracer (`Tab` or Eye Toggle):** Hovering any tile traces its exact multi-hop pinball path with numbered order badges (`1 → 2 → 3 → 4`) and predicted `Points × Mult` badge.
4. **Curve Separation Offset:** Parallel/overlapping links sharing adjacent rows automatically apply deterministic perpendicular Bezier control-point offsets so two links never draw directly on top of each other.

---

## 4. Mid-Chain Choice Modals (`Split Ladder`, `Sniper Die`, `Phase Wyrm`, `Nudge Bar`)
- Non-blocking floating card anchored near the active tile (never obscures the score HUD).
- `AnimationQueue` suspends cleanly on modal open and resumes at the player's current speed (`1× / 2× / 4×`) upon selection.
- Full keyboard hotkeys: `A/D` or `←/→` + `Space/Enter` to confirm; `1/2` for Split Ladder branches.

---

## 5. Audio & Performance Budgets
- **Procedural Web Audio (`sfxSynth.ts`):** Max **12 concurrent voices** (LRU voice stealing prevents distortion during `4×` 20-link chains). Pentatonic chain scale (`C4, D4, E4, G4, A4, C5...`) rises per link; Overdrive fires a layered sub-bass + shimmer chord.
- **Frame Budget:** Target **60 FPS** (`< 8 ms` frame time on integrated AMD Ryzen 5 6600H / Intel Iris Xe). Max **180 active particles** on screen (pooled emitter).
- **Web Bundle Budget:** `< 3.5 MB` gzipped total.

---

## 6. Codex CLI Asset Manifest & Accessibility
- **Codex CLI Assets (Flat Neon Icons & Capsules Only):** 16 Totem icons (`128×128`), 10 Glyph runes (`64×64`), 16 Boss crests (`128×128`), 18 Dice badges (`64×64`), Steam Main/Header capsules + itch.io cover.
- **Accessibility:** Distinct shape+color silhouettes (Square Ladders vs Diamond Snakes), High-Contrast theme, Reduced-Motion toggle (disables screen shake/flash), full keyboard & gamepad navigation.
