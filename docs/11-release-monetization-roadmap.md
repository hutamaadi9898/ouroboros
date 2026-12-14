# 11 — Release Strategy, Distribution & Monetization Roadmap (v2.0)

## 1. Staged Rollout (Zero Cold Outreach, High Clip Virality)
Ouroboros markets itself through **15–30 second kinetic gameplay clips** (a single roll triggering a 12-link Overdrive cascade) paired with instant zero-download browser play.

### Phase 1: itch.io Free Web Demo (Weeks 7–8)
- **Build Flag (`VITE_BUILD_TIER=demo`):** Antes 1–4, 2 Starting Boards (*Classic 10×10*, *Pit of Vipers*), 10 Ladders, 10 Snakes, 8 Dice, 6 Bosses, full 3-Turn FTUE.
- **Traffic Engine:** Short vertical clips (TikTok, X, YouTube Shorts, r/roguelites, r/WebGames) linking directly to the embedded HTML5 itch.io page.

### Phase 2: Patreon 1-Version-Lag Early Access (Weeks 8–12)
- **Public itch.io Build:** Trails 1 minor version behind (e.g., `v0.4` free demo while supporters play `v0.5`).
- **Patreon Tier ($3–$5/mo):** Full 8-Ante + Endless web & desktop builds, all 6 Starting Boards, Apex Boss previews, and balance voting.

### Phase 3: Steam Commercial Launch (Months 3–4)
- **Price:** **$7.99 – $9.99 USD** (15% launch discount).
- **Steam Next Fest:** Push the updated Demo to Steam to build **5,000+ wishlists** prior to launch.
- **Steam v1.0 Additions:** Tauri v2 / Electron native wrapper, `steamworks.js` (30 Achievements, Cloud Saves, Daily Seeded & Endless Leaderboards), Steam Deck `1280×800` verification, and 9-language localization (`docs/12-qa-telemetry-and-test-plan.md`).

## 2. Post-Launch Free Updates
- **v1.1 — The Architect Update:** Shareable Custom Puzzle Board codes ("Beat 50,000 in 3 rolls").
- **v1.2 — The Ghost Replay Update:** Deterministic seed+input replay export for one-click clip sharing.
