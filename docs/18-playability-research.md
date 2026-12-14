# Make the next move worth taking

The design goal is voluntary replay: a player returns because the last run taught them a better move. Do not use missed-day penalties, forced waits, artificial scarcity, notification pressure, or a meter that implies fake progress.

## Sources and applications

- [Ryan, Rigby and Przybylski, The Motivational Pull of Video Games](https://doi.org/10.1007/s11031-006-9051-8) reports associations between perceived competence, autonomy and enjoyment across several studies. That is not proof that any one mechanic improves retention. For Ouroboros, teach one skill at a time, explain the result and let the player decide whether to practice or return to a run.
- [Subset Games’ Into the Breach description](https://subsetgames.com/itb.html) makes advance telegraphing of attacks a central feature. Applied here: show the rule that changes the choice before the move, not after it. The Odd Tax exercise discloses blocking before a nudge can be committed.
- [Mega Crit’s Slay the Spire balance talk](https://www.gdcvault.com/play/1025731) describes using metrics as part of design iteration. For Ouroboros, use reproducible seeds and deterministic score tests to rule out broken choices, then watch real players attempt the puzzle. Simulator success does not establish comprehension, enjoyment or retention.
- [Xbox Accessibility Guideline 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) recommends clear, consistent navigation. Circuit Lab is optional, uses simple controls, makes results readable without color and leaves an easy return to the game.

## Product change

Circuit Lab presents three single-turn practice decisions. Each exercise describes a goal, current roll and rule; the player makes a choice before seeing its score. Results use the actual rules resolver, show where the pawn landed and why one route worked, and can be retried immediately. Small original diagrams communicate links, nudges and blocked even heads. Training does not overwrite runs or award progress.

## What would count as better

In an observed session, record whether a new player can explain a ladder and a snake after the first problem, predict how a nudge changes the landing, and adapt to Odd Tax without help. Then watch whether they choose another exercise or start another run. Compare against the same tasks in the normal tutorial. Do not label it addictive or claim improved retention from pass counts alone.
