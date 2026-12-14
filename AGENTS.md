# Ouroboros repository rules

## Model and effort

Use `gpt-6.3-astra` with `persistent` reasoning effort for all Ouroboros implementation, asset, review, test and release work. Set both explicitly in every delegated task. If a runtime does not let you select or verify the requested model or effort, tell the owner; never claim an unverified selection or silently delegate to a different model. Human review and deterministic tools are not model selections.

## Verify before you score

Be direct about quality, incomplete scope, and uncertainty. For substantial milestones, have independent reviewers evaluate the running build, fix evidenced problems, and rerun their checks. The target is **10/10 in each category**, not an average. Do not round scores up, count unused assets as UX, infer physical-device performance from software rendering, or claim an award is likely. Log the evidence, the weakest categories, and the next actionable fix. If verification requires representative devices or players, state that dependency.

## Build the game, not a generic site

Read [DESIGN.md](DESIGN.md) for the original pixel-tabletop art direction and installed design skills. Favor a few coherent, useful assets over counts. Use animation for meaningful state changes, preserve reduced motion, and support keyboard and touch. Keep rules and seeded simulation independent of rendering. Preserve old saves and published behavior unless changing them is part of the brief.

Run typecheck, unit tests, the production build and relevant browser checks. Push meaningful verified checkpoints to GitHub as they are done so the owner can track progress. Record what is and is not playable. Do not deploy, change production configuration, or broaden access unless requested.
