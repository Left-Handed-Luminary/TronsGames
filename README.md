# TronsGames

A small arcade-style game collection built as an experiment in rapid AI-assisted development.

This site is hosted inside of github. To play the games:
https://left-handed-luminary.github.io/TronsGames/


This repository contains a set of self-contained browser games. Each game was ideated by Brian Bass and generated in one shot with Gemini, Claude, or Codex as a single-page HTML file, then saved as an individual playable page. The goal was to test how far a modern AI coding assistant can go from prompt to playable prototype without a traditional multi-file project structure.

# TronsGames

AI-generated browser games and interactive experiments in HTML, CSS, and JavaScript, featuring arcade shooters and puzzles.

**[Play the browser game collection](https://left-handed-luminary.github.io/TronsGames/)**

Explore 28 games and interactive experiments, including Crystal Madness, Mega Minesweeper, Vector Maze, Newton's Cradle, and Davidic Lyre.

This project explores rapid AI-assisted development with Gemini, Claude, and Codex through individual playable HTML pages. Open the gallery to play, or browse the source to inspect the code. No build step required.
## About the Project

TronsGames explores a simple idea:

> Can AI generate complete, playable web games as standalone pages from a single prompt?

Each game in this repository keeps everything in one HTML file:

- HTML structure
- CSS styling
- JavaScript game logic
- Game loop and input handling
- Canvas or DOM-based rendering where needed

This makes every game easy to open, inspect, modify, and share.

## Games

The repository includes several one-page games and experiments, including:

| Game File | Description |
|---|---|
| `agalag.html` | Lead an alien fleet against a lone computer-controlled fighter |
| `asteroid-clone.html` | Steer a surviving asteroid and ram the triangle ship |
| `bughouse-tutor.html` | Bughouse chess with two boards, three computer players, move explanations, reserve drops, and takebacks |
| [Canyon Rush](canyon-rush.html) | 3D Grand Canyon BMX race with five rivals, boost pads, aerial flips, and keyboard or touch controls |
| `chromatic-drift.html` | Color and movement based arcade experiment |
| `cosmic-9ball.html` | Relaxing cosmic nine-ball pool with an aim guide, adjustable shot power, optional synthesized audio, and animated sheep |
| `crystal-madness.html` | Isometric crystal-collecting marble adventure with three courses and touchscreen controls |
| `cootie-catcher.html` | Interactive fortune-teller style game |
| `crown-lattice.html` | Region logic puzzle: one crown per row, column, and color region, with no two touching. 100 puzzles (5x5 to 10x10) from Easy to Expert with sequential unlocks and replay, each verified to have exactly one solution (tests: `node --test tools/test-crown-lattice.mjs`) |
| `cup_n_caps.html` | Color-sorting puzzle where players fill each cup with matching colors |
| `davidic-lyre.html` | Music-inspired interactive experiment |
| `defender-clone.html` | Defender-style arcade prototype |
| `ghostboy.html` | Character-based browser game experiment |
| `hue-drift.html` | Bedtime color-gradient tile puzzle with dim palettes, pinch zoom, and no timers (tests: `node --test tools/test-hue-drift.mjs`) |
| `latex-modeler.html` | Interactive 3D studio for shaping and rendering a tactile membrane |
| [Mainline](mainline.html) | 3D model railroad simulator set in Union City |
| `mega-minesweeper.html` | Expanded Minesweeper-style puzzle game |
| `newtons-cradle.html` | Momentum-transfer timing challenge inspired by the classic desktop toy |
| `mergation.html` | Merge-style browser game prototype |
| [Night Bowling](night-bowling.html) | Calming nighttime bowling game |
| `perspective-crossing.html` | Perspective-illusion loop of a rainy night crossing: a flat telephoto drawing that opens into 3D, with play, pause, scrub and shot captions. Generated from the Claude skill below (tests: `node --test tools/test-perspective-crossing.mjs`) |
| [QB Helmet Cam](qb-helmet-cam.html) | Touch-controlled 3D football with a first-person helmet view, live routes, audibles, and four five-minute quarters |
| `reverse2048.html` | Reverse 2048 puzzle where you split tiles down to zero score |
| `simon-writes.html` | Simon-style rhythm game with the moves written down, trap lines, fading ink, and a silent night mode that keeps time with a light pulse (tests: `node --test tools/test-simon-writes.mjs`) |
| `sleepy-puzzle.html` | Gentle tile-swapping picture puzzle with sleepy animal scenes |
| `tiny-throttle-tour.html` | Isometric RC car racing in a 16-bit console style: eight courses, a choice of car before each race (four to start, two to unlock), upgrades, chip-style sound, and touch controls along the bottom sized for foldable phones (tests: `node --test tools/test-tiny-throttle-tour.mjs`) |
| `vector-maze.html` | Vector-line sliding maze puzzle game |
| `wordle-clone.html` | Wordle-style word puzzle game |

## How to Run

No build tools are required.

1. Clone the repository.
2. Open any `.html` file in a modern browser.
3. Play the game.

Example:

```bash
git clone https://github.com/Left-Handed-Luminary/TronsGames.git
cd TronsGames
```

Then open one of the HTML files directly, such as:

```text
wordle-clone.html
```

You can also serve the folder locally if your browser blocks local file behavior:

```bash
python -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## Claude Skills

The repository also ships a [Claude Code](https://claude.com/claude-code) skill in `.claude/skills/`. Claude Code loads it automatically when it works in this repository.

| Skill | What it makes |
|---|---|
| [`perspective-illusion`](.claude/skills/perspective-illusion/SKILL.md) | Looping illustrated 3D videos in the Japanese perspective-illusion style: a line-art scene flattened by a telephoto lens opens into deep perspective with dolly zooms and corner views, while objects swap depth during the flat moments. |

Ask Claude for "a perspective illusion video of a station platform" (or any place) and it follows the skill: it copies a scene template, builds the place, choreographs the camera, renders stills to review, and then renders the loop with Playwright and ffmpeg. The skill includes:

- **Templates:** `street.html` (a day side street) and `scramble_night.html` (a rainy night crossing with glow, wet reflections, a crowd and a train).
- **Renderers:** `render.mjs` for stills and drafts, `render_fast.mjs` for anti-aliased, motion-blurred finals.
- **Checks:** `motion_check.py` (freezes, stutter, loop seam) and `blink_map.py` (one-frame flicker).
- **Tests:** `node --test .claude/skills/perspective-illusion/tests/*.test.mjs` and `python3 -m unittest discover -s .claude/skills/perspective-illusion/tests`.

The Perspective Crossing gallery page is built from the night template, because GitHub Pages does not serve the `.claude` folder. After changing the template, rebuild the page with `node tools/build-perspective-crossing.mjs`; `tools/test-perspective-crossing.mjs` fails if the page is out of date.

## Why Single-Page Games?

Single-page games are useful for fast prototyping because they reduce setup overhead.

Benefits:

- No framework required
- No bundler required
- No package install required
- Easy to read and modify
- Easy to host on GitHub Pages
- Easy to compare AI-generated coding approaches

This repository works as both a game collection and a snapshot of AI-assisted development in practice.

## AI-Assisted Development Note

These games were ideated by Brian Bass and generated with Gemini, Claude, and Codex in one shot, with each game created as a complete standalone HTML page.

The repository reflects an experiment in prompt-driven software creation, rapid prototyping, and AI-generated game design. Some games may still need polish, bug fixes, accessibility improvements, mobile tuning, or better scoring systems.

## Possible Future Improvements

Planned or possible enhancements:

- Improve mobile controls
- Add sound effects and music
- Add high-score persistence with `localStorage`
- Normalize keyboard and touch input patterns
- Refactor shared patterns into reusable utilities
- Add accessibility notes for color, keyboard navigation, and screen reader behavior

## Tech Stack

- HTML
- CSS
- JavaScript
- Browser APIs
- AI-assisted generation with Gemini, Claude, and Codex

## Author

Ideated by Brian Bass. Made with Gemini, Claude, and Codex.

- GitHub: [Left-Handed-Luminary](https://github.com/Left-Handed-Luminary)
- LinkedIn: [Brian Bass](https://www.linkedin.com/in/brianaldenbass)

Brian is a software architect and developer exploring AI-assisted coding, rapid prototyping, modernization, and creative software experiments.

## Repository

TronsGames on GitHub:

<https://github.com/Left-Handed-Luminary/TronsGames>

## License

No license file is currently included in this README draft.

If you want others to freely use or modify these games, consider adding a license such as MIT. If you want to reserve all rights, add an explicit copyright notice instead.
