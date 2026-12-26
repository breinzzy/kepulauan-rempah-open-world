# kepulauan-rempah-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**THUNDER VALLEY — 5 watering holes, 6 named herders, 12 drives, 3 saddle upgrades, 1 great migration.**

An open-world dinosaur valley in a desktop browser, rendered in real 3D
(Three.js, vendored). Ride a giant sauropod between five watering holes —
Fern Hollow, Bone Flats, Amber Falls, Ashen Slope, Reed Marsh — each with its
own herd (triceratops, stegosaurus, sauropods, ankylosaurs, hadrosaurs) and
colossal landmark: ribcage arch, waterfall cliff, smoking volcano, reed
towers. Take twelve drives from six named herders, fit three saddle upgrades
you can see on your mount — howdah tower, herd banners, thunder horn — outrun
raptor packs, and lead the great migration while a T-rex hunts the herd. The
season closes in the Migration Chronicle, stamps and title included.

Controls: WASD ride, Shift gallop, mouse drag to look, E drive / talk,
C accept drive, U fit saddle, Enter new season at the chronicle.

## Run it

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Hand in / rebuild the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
