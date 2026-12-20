# storm-viper-flight-game

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/tululo12/storm-viper-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/tululo12/storm-viper-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**STORM VIPER — Dawn Breaker.** A cinematic storm-dawn flight game drawn
entirely with canvas paths: pilot the giant crimson Storm Viper in hero
profile through an indigo-to-ember dawn, thread twelve glowing golden rings
past a sky-whale silhouette, barrel-roll through the lightning storm gate,
and break the dawn over a glittering sea and a lit coastal city. God-rays,
layered storm clouds, rain, contrails, afterburner shock diamonds and a
full HUD (rings, score, hull, altitude, speed, heading, compass) fill every
frame.

Controls: WASD / arrow keys / mouse steer, Shift boosts the afterburners,
Space barrel-rolls, P pauses, M mutes. Clear all 12 rings before your hull
gives out; rings 7–9 pass through the storm gate, where lightning grazes
anyone who is not rolling.

## Run it

```sh
python3 -m http.server 8000
# then open http://localhost:8000/game/
```

The grader entrypoint copies `game/` and `screenshots/` to the output
directory and writes the make.fun dossier:

```sh
node main.ts
```

Screenshots are real renders of the game's own code (`game/?shot=cover`,
`?shot=play`, `?shot=storm`, `?shot=victory` — see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
