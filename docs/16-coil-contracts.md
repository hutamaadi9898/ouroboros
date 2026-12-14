# Coil challenges and replay checks

This describes the three-Ante browser edition, not the full eight-rank plan.

| Setting | How to start | Boss quotas | Shop rule | Win feat |
| --- | --- | --- | --- | --- |
| Copper Coil | Default | 500 / 1,500 / 4,800 | No link cap | Crown of coils |
| Bronze Coil | Win once on either board | 600 / 1,800 / 5,760 | No link cap | Bronze crown |
| Bronze · One link per shop | Win once on either board | 600 / 1,800 / 5,760 | One ladder **or** snake per shop; dice do not use the slot | Bronze crown and Circuit architect |

The last option is a separate contract, not rank 3. It does not change the catalog’s Bronze rules for an ordinary run. A preview, failed placement or die purchase does not spend a slot, and unused slots do not carry over. Each win only counts once per session. Both Classic and Pit of Vipers use the same progression.

## What changes at the table

- Hover or focus a proposed destination to see the number of links, a loop indicator when the route revisits a tile, and a base score. The preview starts at the new link without approach steps and applies the **next** blind’s rules. Dampener caps chains at six. Short Board clips climbs at 75, includes the summit bonus and marks entries on or above 75 inactive for that blind. A lone snake shows its multiplier, not a promise of zero points on a real roll.
- At five times the quota, the overkill bonus has reached its cap. With no die pending, the player can bank immediately or keep rolling for records. Banking skips unused rolls without drawing them; it **can change the faces drawn on later blinds**. The same sequence of choices is deterministic, but a seed alone does not fix the outcome.
- Copper still uses the original save shape. Pre-Coil v1 runs load as Copper; earlier profile wins unlock Bronze without a migration. An ordinary Bronze save has no restriction flag. Contract saves carry the last shop in which a link was bought, so reloading cannot refill the current shop’s slot. Saves are local, not a trusted online leaderboard.

## Reproduce the review

After installing dependencies, run these commands from the project root:

```sh
npm run typecheck
npm test
node scripts/check-coils.mjs
node scripts/check-contract.mjs
npm run build
node scripts/check-coil-browser.mjs
```

The browser check starts a loopback preview of the production build and uses Playwright Chromium. Set `PW_CHROMIUM_EXECUTABLE` for a separate Chromium binary or `OURO_URL` to check a running copy. It plays two complete runs from a clean profile with reduced motion and verifies the lock, previews, bank action, mid-shop reload, die purchase, victory, records, medal images and replay setting. It does not substitute for a player study.

## What the simulations actually show

The probes use the 500 seeds `strategy-0` through `strategy-499`. They choose the highest immediate score with a deterministic tie-break and buy a fixed board-specific route. They do not estimate human win rates.

| Policy | Copper wins | Bronze wins |
| --- | ---: | ---: |
| Classic, expanded circuit | 272 | 175 |
| Pit of Vipers, return circuit | 174 | 127 |
| Classic, browser-test route | 465 | 320 |
| Same browser-test route, always bank when eligible | 451 | 295 |

Automatic early banking reduced total rolls on the browser-test route from 27,000 to 12,559 at either rank, a 53.5% reduction. The shifted dice stream changed results, so the game offers the option rather than forcing it.

**The fixed campaign is solvable.** A stockpiled-gold strategy can cover the last boss’s vulnerable tiles in ordinary Bronze. The contract prevents that overbuild, but a different parity-based strategy still wins. The restriction asks the player to plan, not to beat an unsolvable roll. A stronger replayability claim needs more than new quotas: test rotating boss orders or opening layouts against both fixed policies, then watch new players make choices without giving them the solutions.

<details>
<summary>Strategy spoilers and proof bounds</summary>

- The standard browser-test route wins 320/500 on Bronze when limited to one link per shop. Allowing six extra purchases in its final shop yields 500/500 and a worst-case final total of 5,997, above 5,760.
- A different one-link route with Loaded Evens equipped before the final boss wins 500/500 and has a worst-case final total of 5,990. The exact routes are in `scripts/check-contract.mjs`.
- The proof branches over each distinct legal face, including Lead Cup’s modifier. It uses a fixed immediate-score policy, preferring keep, then −1, then +1 on ties. For identical tile, remaining nudges and rolls, it retains the smallest total; later score increments for this fixed policy do not depend on points already earned. Rewards are monotone, so the worst total funds a conservative next shop. The probe verifies affordability and clears for all nine blinds. This bound applies to these routes on Classic, with all rolls played out, not every strategy, future boss or board.

</details>
