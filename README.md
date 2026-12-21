# Space Dodge 🚀

A fast arcade game where you fly a ship, dodge falling asteroids, grab power-ups and fight a boss. It runs entirely in the browser: one HTML file, no libraries, no install.

## Play

Download `index.html` and open it in any browser. It also works on phones with the on-screen controls (tap **📱 MOBILE**).

| Key | Action |
| --- | --- |
| ← → | Move |
| Space | Shoot |
| P | Pause |
| M | Sound on or off |
| N | Next music track |

## Features

- **Levels:** you level up every 1,000 points and more asteroids fall each level, and a boss shows up from level 5.
- **Power-ups:** shield, slow motion, score multiplier and extra lives. Watch out for the inverse power-up, which flips your controls.
- **Music and sound effects** generated with the Web Audio API, with a button to switch tracks.
- **High score** tracking, plus pause, restart and a victory screen.

## How it's built

Plain HTML, CSS and JavaScript in a single file. The game loop runs on `requestAnimationFrame`, game state lives in one object, and sound effects are made with oscillators, so there are no audio files to load.

I made it to learn game loops, collision detection and browser audio, and kept adding features I wanted while playing it.
