# Solar Ridge — Mirage Grand Prix

[![Bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/kontentok413-pixel/kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/kontentok413-pixel/kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)

An original sunlit desert canyon kart racer built for the [make.fun **Make the best kart racer game** bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600) (`best-kart-racer-game-20261222-1600`).

Race **Nova** against 5 distinct AI rivals (**Kira**, **Vex**, **Mina**, **Taro**, and **Sol**) across two handcrafted closed Catmull-Rom circuits (**Mirage Canyon** and **Dune Switchback**). Drift through sweeping corners to charge three tiers of mini-turbo sparks, cut across the turquoise **Oasis Boardwalk** shortcut, hit solar chevron boost pads, and unleash original desert-festival items (**Solar Flare**, **Prism Dome**, **Cactus Burr**, **Dust Pulse**, and **Comet Bolt**). Runs 100% offline in desktop Chrome with zero external dependencies and procedural WebAudio engine/SFX synthesis.

## How to Play

- **W / Up Arrow** — Accelerate
- **S / Down Arrow** — Brake / Reverse
- **A / D or Left / Right Arrow** — Steer
- **Shift / Z** — Drift & charge Mini-Turbo (Amber → Cyan → White)
- **Space / E** — Use held item (or left-click when Mouse Steering is enabled)
- **Mouse** — Click menus/buttons; toggle **Mouse Steering** to steer with cursor position
- **P / Esc** — Pause &nbsp;|&nbsp; **R** — Restart Race &nbsp;|&nbsp; **M** — Mute / Unmute SFX

## Features

- **2 original circuits**: *Mirage Canyon* (with Oasis Boardwalk shortcut) and *Dune Switchback* (with Salt Cut shortcut)
- **6 distinct karts** starting on a staggered 2×3 grid with individual colors, racing stripes, driver helmets, visors, shadows, steering front wheels, exhaust flames, and AI personalities
- **5 original comeback-balanced items**: Solar Flare (turbo), Prism Dome (shield), Cactus Burr (rear spin-out trap), Dust Pulse (slowing shockwave & burr clearer), and Comet Bolt (homing orb)
- **Drift mini-turbo & crisp hazards**: three-tier spark charge, boost chevron pads, sand off-track drag, and single spin-out per hit with brief invulnerability
- **Full arcade HUD**: Position badge, Lap counter (`1/3`–`3/3`), Race timer, active Item slot, live Minimap with shortcut line & racer dots, radial Speedometer with drift meter, and countdown gantry lights
- **Procedural WebAudio**: dynamic engine hum, drift hiss, countdown chimes, pickup arpeggio, boost whoosh, spin whistle, lap fanfare, and victory jingle
- **Deterministic demo/shot mode**: open `game/index.html?demo=1` for live attract play, or `game/index.html?shot=race|grid|item|finish&seed=1` for fixed race scenes

## Run

Play locally with no build step:

```bash
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly via any static HTTP server serving `game/`.

Generate the make.fun hand-in dossier:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Referral: `x941ctam` — https://make.fun/r/x941ctam
