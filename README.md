**English** | [Bahasa Indonesia](README.id.md)

# Lorong Waktu: Petualangan Sejarah Dunia

Lorong Waktu is an educational platformer that runs in the browser. The player travels through three eras of world history, collects artifacts that unlock fact cards, avoids or stomps enemies that belong to each era, and answers one quiz question at the Time Gate to move on to the next era. The game text is in Indonesian.

It is written in plain JavaScript with HTML5 Canvas and has no build step: sound effects are synthesized with the Web Audio API, so there are no audio files. It is a PWA with a service worker, so it can be installed on a phone and played offline after the first visit.

| Era | Period | Enemy |
|---|---|---|
| 1. Ancient Egypt | approx. 3100 to 30 BCE | Scarab beetle |
| 2. Ancient Rome | 753 BCE to 476 CE | Goose (a nod to the geese that saved the Capitoline) |
| 3. Medieval Europe | 1066 to 1450 CE | Rat (carrier of the Black Death) |

## Screenshots

<p align="center">
  <img src="docs/screenshots/lorong-waktu-1.webp" width="100%" alt="Lorong Waktu" />
</p>
<p align="center">
  <img src="docs/screenshots/lorong-waktu-2.webp" width="49%" alt="Lorong Waktu" />
  <img src="docs/screenshots/lorong-waktu-3.webp" width="49%" alt="Lorong Waktu" />
</p>

## Features

- Three levels, one per era, each with four artifacts that unlock fact cards and checkpoints along the way.
- Era-specific enemies that can be avoided or stomped.
- A quiz question at the Time Gate at the end of each level.
- Variable-height jump (hold the key for a higher jump).
- Pause, sound toggle, and a high score saved in the browser (`localStorage`).
- Keyboard controls on desktop and on-screen buttons that appear automatically on touch devices.
- Installable PWA with offline play.

## Controls

| Key | Action |
|---|---|
| `Left` `Right` or `A` `D` | Move |
| `Space`, `Up`, or `W` | Jump (hold for a higher jump, land on an enemy to defeat it) |
| `P` / `Esc` | Pause |
| `M` | Sound on/off |
| `1` `2` `3` | In the menu: go straight to an era. In the quiz: choose an answer |

## Project structure

```
index.html, style.css   Page, menu, fact cards, quiz
js/levels.js            Level data, artifacts, historical facts, quizzes
js/game.js              Game engine (physics, enemies, drawing, screens)
js/audio.js             Synthesized sound effects (no audio files)
manifest.webmanifest    Home screen install and fullscreen on phones
sw.js                   Service worker for offline play after the first visit
icons/, favicon.ico     Favicons and install icons
assets/                 Ready-to-use images (transparent PNG / JPG)
assets/raw/             Original images generated with Gemini
tools/process_assets.py Removes the magenta background and resizes images
tools/make_icons.py     Regenerates all icons and favicons
tools/accept_save_dialog.ps1  Presses Save automatically when downloading images from Gemini
```

## Getting started

Open `index.html` in a browser, or serve the folder locally:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. No install step and no environment variables are needed.

### Editing levels

All levels are in `js/levels.js`. The layout rules used: gaps up to 150 px, height difference between ledges up to 100 px, and a tall ledge should end at least about 120 px before the edge of a gap so a player jumping down does not fall in.

### Assets

The images use a 16-bit pixel-art style generated with Gemini. Sprites are made on a plain magenta background, then `tools/process_assets.py` removes the background and shrinks them. Put new images in `assets/raw/` under the file names listed in the script, then run:

```bash
python tools/process_assets.py
```

If you add or rename image or script files, update the `CORE` list in `sw.js` so offline mode stays complete.

### Deploying

There is no build step, so any static host works (the project was prepared for Vercel). On Vercel, leave Framework Preset as Other and the build command empty. `.vercelignore` keeps `assets/raw`, `tools`, and the README out of CLI deployments.

## Context

Personal project, started in October 2026.
