# Cinder Circuit

[![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dchronos/cinder-circuit-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dchronos/cinder-circuit-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Race four lantern-powered karts over a volcanic island causeway. Three laps, three types of items and a slippery lava bypass.

## Play

Run `node serve.ts` and open http://localhost:8080. No dependencies or build step.

- W / Up: accelerate
- S / Down: brake
- A/D or Left/Right: steer and drift
- Space: use held item
- Enter: start or resume; P: pause; R: restart

Follow the pale curbs, brake before tight turns, and look for the red lava path across the northern hairpin. Boost flames give a temporary burst; shield rings absorb a hit; violet oil spins a rival.

The four deterministic screenshot scenes are listed in `shots.json`. To assemble the competition dossier, run `MAKEFUN_OUTPUT_DIR=out node main.ts`.
