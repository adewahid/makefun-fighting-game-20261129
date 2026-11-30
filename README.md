# Ember Clash — Two-Player Fighting Game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adewahid/makefun-fighting-game-20261129/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adewahid/makefun-fighting-game-20261129/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game for the
[make.fun competition](https://make.fun/c/best-two-player-fighting-game-20261129-1200):
KIRA (crimson, P1) versus BRAM (teal, P2) in a sunset dojo. First to 2 rounds
takes the match. Pure static files — no build step, no network request.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and fight on one keyboard:

| | P1 — KIRA | P2 — BRAM |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (fast, short reach) | F | , |
| Kick (slower, longer reach) | G | . |

Landing hits charges your BLAZE meter. A full meter turns your next kick into
a **BLAZE KICK**: 18 damage, big knockback, big sparks. Blocking stops almost
all damage (1 chip). Hits freeze the action for a frame (hitstop), shake the
screen, and throw sparks and damage numbers. A 60-second round timer, round
pips, and a K.O. banner finish every round.

## Structure

- `game/index.html` — the page: one canvas, no external loads.
- `game/src/config.js` — every tuning number: moves, speeds, rounds.
- `game/src/world.js` — the fight's rules: movement, attacks, blocking,
  hitstun, meter, rounds, timer, winner. No drawing, no browser.
- `game/src/render.js` — drawing only: sunset dojo stage, fighters, HUD,
  sparks, banners, title screen.
- `game/src/input.js` — keyboard for both players, edge-triggered attacks.
- `game/src/shots.js` — the screenshot scenes: real fights staged by autopilot.
- `game/src/sound.js` — tiny WebAudio synth for hits, blocks and K.O.s.
- `game/src/main.js` — boot and the fixed-step loop.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`.
- `screenshots/` — real renders of the game's own code: title, mid-fight, K.O.

## Screenshots

![Title](screenshots/1-start.jpg)
![Mid-fight](screenshots/2-play.jpg)
![K.O.](screenshots/3-end.jpg)

## Referral

Referral code: `zsgcm8j7`

## License

MIT — see [LICENSE](LICENSE).
