# emberdeck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/sbx20100804/emberdeck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/sbx20100804/emberdeck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**EMBERDECK** is a roguelike deckbuilder about climbing the Hollow Spire to slay the Mother of Cinders. You are the Ashwarden, lantern in hand, and every run shuffles a new branching map, new card drafts, new relics and new ways to die.

## The climb

- **15 floors, 3 acts** — the Ember Shallows, the Cinder Halls and the Hollow Crown, each with its own palette and bestiary, ending in a boss fight at the crown.
- **Branching map** — battles, elites (relic rewards), rest shrines (heal or upgrade), the Ash Merchant's shop, and strange events: a mirror pool, an ember sprite, a gambler made of ash.
- **41 cards** — attacks, skills and powers across common/uncommon/rare, every one upgradeable. Build around Burn, Vulnerable, Strength, Thorns, draw engines or energy loops; draft 1 of 3 after each fight, or skip and keep the deck lean.
- **Telegraphed intents** — every enemy shows its next move (attack, multi-hit, buff, hex, defend, or a devastating charge) so each turn is a planning puzzle.
- **14 relics and 6 potions** — passive run-long perks and one-shot drinks that bend the rules of a fight.
- **3 difficulties** (Ember I–III) with score multipliers, seeded runs (`?seed=`), a full score breakdown, synthesized WebAudio sound and music, and hand-drawn SVG creatures — no image files, no libraries, no network.

## How to play

Each turn you draw 5 cards and gain 3 Energy. Click a card to play it (attacks ask for a target), watch enemy intents, and end your turn when the plan is spent. Block absorbs damage and fades each turn; Burn ticks at turn start; Vulnerable and Weak tilt the math. Win fights to draft cards, rest to heal or forge upgrades, and reach floor 15 alive.

Controls: mouse, or `1`–`9` to play cards, `Enter` to end turn, `D` deck, `H` help, `M` mute, `Esc` pause.

## Run it

Play in the browser — serve the game folder with any static server and open it:

```sh
npx serve game        # or: python3 -m http.server -d game
# then open the printed URL; add ?seed=42 for a seeded run
```

Or hand the entry in the way the grader does (copies `game/` and `screenshots/` to the output directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout: `game/index.html` is the shell and styling; `game/src/cards.js` holds the card pool, relics and potions; `game/src/foes.js` the enemies, intents, encounters and events; `game/src/engine.js` the run state, map generation and combat rules; `game/src/art.js` every drawn visual; `game/src/audio.js` the synthesized sound; `game/src/ui.js` screens, input and animation.

---
<sub>Entered on [make.fun](https://make.fun/?ref=4gnyc7k2&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
