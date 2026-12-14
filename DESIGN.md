# Ouroboros: the snake table

Ouroboros should look like a favorite boxed game played at a kitchen table, not a splash screen for a fantasy MMO. The board is the main image. Green felt, ink-black plum edges, brass climbing pieces, and tomato-red snakes do the work. Warm paper is reserved for things a player can read or handle, such as the die, ledger, rule sheet, and small illustrations.

## References

- [Balatro, official screenshots](https://store.steampowered.com/app/2379780/Balatro/): take the legibility of score and multiplier, the shape of physical pieces, and the emphasis on a combo only while it happens.
- [Stardew Valley, official press materials](https://www.stardewvalley.net/press/#images): take the limited hand-placed palette, stepped pixels, and warm material choices.

No art, characters, fonts, trade dress, or layouts from either game are used. Ouroboros uses its own ladder and snake pieces, tile grid, and box-print serpent emblem.

## Visual rules

- Keep the board dominant. Furniture and borders are quiet; reserve accent ink for an action, an active route, or a result.
- Ladders and snakes must be recognizable without color. Ladders use two straight rails and upward marks; snakes use a bent body, fangs, and a separate head. Two visible pips show charges.
- Pine felt #173a34, plum #231c31, brass #ddb56c, tomato #e36c57 and warm ivory. Use bright accent ink sparingly. Avoid glossy gradients, neon bloom, rows of equal-weight cards, and painterly assets.
- Use pixel type for the game title and the tally, legible text for descriptions and controls. Do not sacrifice touch target size or keyboard focus for texture.
- Motion follows the roll and chain. Nothing decorative competes with the current move. Reduced motion preserves every state and result.
- Verify the opening 286-point roll, placement affordances, desktop and narrow mobile layouts, contrast mode, and a keyboard-only sequence after any visual change.

## Design skills

The pinned sources are in [design-skills.json](design-skills.json). Run `python scripts/install-design-skills.py` to install them into the project’s Codex skill folder, then start a new session in this repo. Installed third-party copies are not committed or shipped with the game.

Use Impeccable to review hierarchy, contrast, responsive composition, and the rendered result. Use Emil's skills to check interaction feedback and animation performance. Use Cursor's Unslop for interface copy; it's a writing skill, not a visual renderer. Use Anthropic's frontend-design prompt for concept and interface critique, not as a runtime dependency.

## Opening the box

The title should feel like the lid, not another dashboard. Put the original serpent print in one large area, a short list of familiar actions beside it, and show the saved run only when there is a valid save. Start and Continue enter the table. The loading face reports actual engine startup or a retryable failure, not a timed animation. Keep the title usable while the renderer is still unloaded; own the handoff from keyboard, touch, and reduced-motion mode.

### Edition asset checks

The title, loader, controls, trophies, active pieces and all dice use project-owned artwork. Artwork for inactive catalog concepts describes the design and is not evidence they are implemented. Ship a new asset only when it serves navigation, tells a gameplay state apart, or adds specific character to a visible screen. In screenshots and browser audits, confirm the icon loaded and that its meaning survives without the icon or color.

## Revision: contemporary arcade readout

The previous title treated every inch as decorated packaging. The owner rejected that look. Keep the original game board and authored pixel pieces, but treat interface chrome as a modern score reader. Quiet canvas, strong alignment, one frame around the physical board rather than a luminous boundary around every item. Read total, quota, remaining turns and the current action in that order. Assign accents by meaning: brass for banked score and commitment, coral for the snake or a blocking rule, ivory for reading. Avoid all-caps labels carrying ordinary instructions.

- **Title:** one strong custom piece of art, not ornate stacking. Show Start or Continue as the primary action; move other actions to a restrained index.
- **HUD:** a single readable ledger for score and turn resources; one obvious roll or nudge control. Keep an active boss restriction visible before the first roll. Give detail a place to expand rather than inflating the default view.
- **Codex:** an editorial index of game pieces. Let filters and searching work without forcing the user through matching component boxes. Preserve playful original art at the item level.
- **Motion:** the physical token and banked score are the focus. Roll, landing, banking and opening a panel can move; labels and inactive chrome should not. Support Skip without leftover effects. Reduced motion preserves the same content and meaning without travel, shake, or flashes.
- **Audit:** compare the previous and new builds at phone and desktop sizes. Inspect before, mid-motion and after, both normally and with reduced motion. A judge’s score does not override owner feedback. Record which concrete findings were fixed before rerunning.
