# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

Ouroboros turns a familiar Snakes & Ladders race into a board-building score game. The player places links that make future rolls move through a circuit, beats a quota, and spends the reward to improve the next circuit.

## Positioning

Ladders add points and snakes multiply them. A snake is often an asset, not a penalty. Finite link charges and limited nudges let the player plan instead of simply watching dice.

## Operating Context

The browser slice has a title screen, a 10×10 board, nine blinds, a shop, a local profile and the Field Codex. It is intended to work on touch phones and desktop browsers. New players should be able to see their next action, understand the banked score, and recover a saved run without help. The precise target user mix and minimum supported hardware are not established.

## Capabilities and Constraints

The game uses Phaser 4.3 and a deterministic TypeScript rules engine. The menu does not require the engine to load until Start or Continue. Saves, settings and the career stay in the browser; there is no cloud account or leaderboard. The full PRD catalog, eight-Ante campaign and launch plan are not implemented.

## Brand Commitments

Original board artwork, warm handmade pixel detail, and a less templated modern menu and HUD. The owner cited Balatro and Stardew Valley as taste references, not asset sources, and rejected the decorative previous presentation. Keep UI copy plain, specific to the game, and easy to scan.

## Evidence on Hand

Production game, title and Codex; original SVG assets; seeded balance probes; headless and browser tests; and the independent scorecard in `docs/15-player-audit.md`. Player retention, physical-device timing and listening checks remain unverified.

## Product Principles

- The board is the main event.
- Show the next decision, the cost, and the outcome without a search.
- Preserve agency. Keep nudging, tracing, buying and banking legible.
- Verify actual behaviors before grading quality.

## Accessibility & Inclusion

Support touch, keyboard and reduced motion. Convey ladder versus snake and legal versus blocked by shape or text, not color alone. Treat automated and simulated checks as evidence within scope, not certification.
