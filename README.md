# OUROBOROS

A browser roguelite that turns Snakes & Ladders into a scoring circuit. Ladders build points, snakes multiply them, and a well-placed drop can send you back into another climb.

## Play locally

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Start a run from the title menu, or continue a valid local save. The game engine loads when you enter the board. Roll the die, optionally spend a nudge, and bank the whole chain. Beat the blind quota within six rolls. Between blinds, spend gold to place a ladder or snake and shape the next circuit. Press Space to roll, keep a die, or skip a live animation depending on the current phase.

## Verify

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e
```

For browser checks, install Chromium with `npx playwright install chromium` if you don't have a system Chromium. For a production preview, run `npx vite preview` after building.

## Scope

This repository starts with a playable browser slice of the attached v2 specification. The full catalogs, economy targets, and release plan are retained as design inputs; a catalog entry in `src/data/` does not imply that its gameplay is active. No Cloudflare resources, telemetry, or public distribution are configured.

See the [PRD overview](docs/00-prd-overview.md), [art direction](DESIGN.md), [implementation checklist](plan.md), and [engineering handover](handover.md). The [playtest protocol](docs/15-player-audit.md) spells out what still needs a real player or device.

The game’s **Field Codex** is also available at `/codex.html`. It distinguishes the playable content from the full design catalog and includes the original icons and cover art.

**Circuit Lab** is available from the title menu. It teaches chains, nudges, and Odd Tax in three replayable turns with illustrated routes and scores calculated by the game engine. Practice does not change the current run. See the [playability research notes](docs/18-playability-research.md).

New runs can use **Classic** or **Pit of Vipers**. The shop offers alternate dice, and the local career panel records feats without sending any data. Daily mode is repeatable local practice, not a leaderboard. See [Cloudflare playtest setup](docs/14-cloudflare-playtest.md) for optional hosting.
