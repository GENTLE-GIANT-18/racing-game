# neon-harbor-grand-prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/GENTLE-GIANT-18/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/GENTLE-GIANT-18/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Neon Harbor Grand Prix is a complete, original 2D top-down racing game that plays offline in a desktop browser from its own static files. Race 3 laps of a hook-shaped neon harbour circuit at night against five rival drivers — Vex, Kiko, Mara, Nia and Otto. The whole circuit fits on one screen, so you can always see the track, the checkered start/finish line, the boost pads, the oil slicks and the crates ahead of you.

## What is in the game

- **A real race, not a time trial:** 3 laps against 5 AI rivals (Vex, Kiko, Mara, Nia, Otto) with their own speeds, racing lines and rubber-banding, so they stay in the fight; live places 1st–6th, updated every frame, and the finish order is decided by who crosses the checkered start/finish line first. You start at the back of the six-car grid, so the race is a fight through the field.
- **The harbour, drawn on canvas:** night water with moonlight and wave lines, a neon skyline with lit windows and a HARBOUR sign, a lighthouse with a beam, a wooden pier, five moored sailboats, container stacks, quay cranes and lit buoys — all original canvas art, nothing loaded from the network.
- **Speed and hazards:** 4 boost pads that fire you to 560 px/s with a visible nitro flame and ember trail, 3 oil slicks that spin you, 3 harbour crates that stop you cold, walls that scrub your speed if you run wide, and nitro (Shift/Space) that drains as you use it and refills slowly, +40 per lap.
- **Always-readable HUD:** lap counter (LAP 2/3), race timer, best lap, live speed in km/h, place, nitro gauge and a minimap with live dots for all six cars — large, high-contrast, and never dimmed under the title or results panels.
- **Screens that keep the track visible:** the title and results are compact panels in the infield with the START RACE / RACE AGAIN button in the empty infield, never over the grid; the 3-2-1-GO countdown, lap banners (NITRO BOOST!, FINAL LAP!), pause (P) and results with all 3 lap times and the best race ever.
- **Sound and persistence:** all sounds synthesised in the browser with WebAudio (engine hum, countdown beeps, lap chimes, boost whooshes, collision thuds), M mutes, R restarts, and your best total race time is kept in this browser between visits.

The race is a real contest, not a time trial alone: rivals follow the racing line at their own pace and rubber-band just enough to stay in the fight, positions are live (1st–6th), and the finish order is decided by who crosses the line first. Boost pads fire you to 560 px/s, oil slicks spin you, harbour crates stop you cold, and the walls scrub your speed if you run wide — so the fast line is braking late, hugging the kerbs and saving nitro (Shift) for the long bottom straight. A lap counter, race timer, best lap, live speed in km/h, nitro gauge and a minimap with live dots are always on screen.

All art is drawn on canvas and all sounds are synthesised in the browser with WebAudio (engine hum, countdown beeps, lap chimes, boost whooshes, collision thuds); nothing is loaded from the network.

## What is in the game

- **3 laps** of a hook-shaped neon harbour circuit at night against five rival drivers — Vex, Kiko, Mara, Nia and Otto — with live places 1st–6th, lap counter, race timer, best lap, live speed in km/h, nitro gauge and a minimap with live dots.
- **Harbour scenery:** night water, a neon skyline, a striped lighthouse with a wide beam, a wooden pier with lamps, five moored sailboats, container stacks and quay cranes.
- **Wet final lap:** light rain and wet-track reflections start on lap 3, so the last lap is a wet harbour night — the action shot shows it.
- **Hazards and boosts:** 4 boost pads, 3 oil slicks that spin you, 3 crates that stop you cold, walls that scrub your speed, and nitro (Shift) that fires you to 560 px/s.
- **Real feedback, not decoration:** nitro embers trail the car while boosting, boost pads burst sparks, hard steering leaves skid smoke, oil and crate hits burst, and the finish line bursts confetti. BEST LAP and TOOK THE LEAD callouts are real game events, shown under the lap banner.
- **Full race flow:** 3-2-1-GO countdown, pause (P), mute (M), restart (R), results screen with all 3 lap times, and a best-ever race time kept in the browser between visits.
- **Screenshots:** 4 real renders — a lap-2 nitro cover, a mid-race boost moment, the finish-line crossing with confetti, and a final-lap action shot.

## How to play

- **↑ / W** accelerate · **↓ / S** brake / reverse · **← → / A D** steer
- **Shift / Space** nitro boost (drains the gauge; refills slowly, +40 per lap)
- **Enter** or click **START RACE** to start · **P** pause · **M** mute · **R** restart
- Mouse: click the on-screen buttons.

Win the race to set your best total time — it is kept in this browser between visits.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no network request: `game/index.html` and everything it loads live under `game/`.

## Files

- `game/index.html` + `game/src/` — the game (config, track spline, race simulation, input, renderer, synth sound, screenshot staging)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
- `screenshots/` — 4 real renders of the game's own code: cover (lap 2, 1st place, 304 km/h, nitro firing on a boost pad), mid-race lap 2, results (YOU WIN, speed parked at 0), final-lap nitro action (lap 3, 263 km/h, FINAL LAP!)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
