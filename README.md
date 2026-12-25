# kepulauan-rempah-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/breinzzy/kepulauan-rempah-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**KEPULAUAN REMPAH — 5 islands, 6 named merchants, 12 trade contracts, 3 boat upgrades, 1 wind season.**

An open-world spice-trading game in a desktop browser, rendered in real 3D
(Three.js, vendored) with a third-person chase camera over an open sea. Sail freely between five
named islands — Pala, Cengkeh, Lada, Kayu Manis, Garam — each with its own
landmark (striped lighthouse, smoking volcano, old stone fort, floating market,
white salt flats), walk their docks, and carry twelve contracts for six named
merchants through one thirty-day wind season. Prices differ per island and
swing daily; the wind speeds fair routes and fights foul ones; storm cells and
pirates work the long crossings. Spend earnings on three upgrades you can see
on the boat — striped monsoon sail, ironwood hull band, deckhouse hold — and
close the season in the trade ledger, stamps and title included.

Controls: W/S sail, A/D steer, mouse drag to look, E dock / set sail, A/D walk
the pier, 1–5 buy a crate, Shift+1–5 sell, C accept contract, U fit upgrade,
M chart, Enter new season at the ledger.

## Run it

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Hand in / rebuild the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=rp1x5e31&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
