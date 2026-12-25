# kepulauan-rempah-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**EMBER VALE — 5 districts, 6 named townsfolk, 12 quests, 3 gear upgrades, 1 lantern festival.**

An open-world valley town in a desktop browser, rendered in real 3D (Three.js,
vendored) with a third-person hero. Walk Market Square under the Ember Bell,
take twelve quests from six named townsfolk — Mira the Bellkeeper, Tomas
Ironhand, Wren Millbrook, Sister Anselm, Captain Rook, Pip the Lantern Boy —
across five districts (Market Square, Forge Row, Millbrook, Chapel Hill,
Gatewatch), each with its landmark: bell tower, great chimney, waterwheel,
white chapel, stone gate. Fit three gear upgrades you can see on your hero —
ember lantern, warden cloak, bellmetal sword — drive off ember-eyed wolves,
and face the Ember Wraith on festival night. The season closes in the Vale
Chronicle, stamps and title included.

Controls: WASD walk, Shift run, mouse drag to look, E work on quest / talk,
C accept quest, U fit gear, Enter new season at the chronicle.

## Run it

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Hand in / rebuild the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
