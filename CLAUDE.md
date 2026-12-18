# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

星芽奇旅 3.0 — a Chinese-language, offline, single-file HTML5 multiplication-table adventure game built for one child (六六). Everything (code, art, audio, fonts) is inlined into one HTML file that opens by double-click, with no server and no network. All docs, comments, UI text, and commit messages are in Chinese.

**Privacy constraint:** the full game contains a child's real photographs and cartoon likeness. The standalone sample build (`星桥救援试玩.html`) must stay free of photos and save data — this is enforced by `build.mjs` choosing a restricted asset list.

## Commands

No package.json, no npm dependencies, no linter. Everything is plain Node scripts (Node ≥ 18).

```bash
# Build the single-file outputs (run from repo root):
node sprout/build.mjs          # regenerates ./index.html and ./星桥救援试玩.html

# Unit tests (node:test, load source JS in a VM with fake canvas):
node --test sprout/tests/*.test.cjs            # all
node --test sprout/tests/field.test.cjs         # one file (physics uses a simulated frame clock)

# Integration tests (Playwright, drive the BUILT index.html):
node sprout/tests/journey3.cjs                  # default target: index.html at repo root
node sprout/tests/mobilecontrols.cjs index.html # explicit target
# Env knobs: SPROUT_WEBKIT=1 (use webkit engine), SPROUT_SHOTS=<dir> (save screenshots),
#            SPROUT_DRIVER=<path> (override playwright resolution)

# Regenerate audio (each needs ffmpeg; mandarin also needs macOS `say` voice 婷婷):
node sprout/make-mandarin.mjs   # rebuilds sprout/mandarin.js + assets/mandarin.mp3 (GENERATED — do not hand-edit)
node sprout/music/render.mjs    # rebuilds the theme song (六六，出发啦！.mp3) and game loop
```

Playwright is resolved from `sprout/tests/browser.cjs`, which prefers a local install and falls back to `../../prototype` — it is not a declared dependency.

## Architecture

### Source vs. built artifacts

- `sprout/` is the source tree (JS, CSS, HTML, webp/mp3/woff2 assets, docs, tests).
- Repo-root `index.html` (~10 MB) and `星桥救援试玩.html` are **build artifacts** — never hand-edit them; edit `sprout/` and rerun `build.mjs`. Tests run against the built files, so rebuild before testing source changes.

### Module system

There is no bundler and no ES-module graph for the game itself. Every `sprout/*.js` file is an IIFE that attaches a global on `window` (`window.Lessons`, `window.SproutSound`, `window.SproutPad`, `window.SproutNarrator`, `window.Expedition`, …), and the *script order in `sprout/index.html` is the dependency order* — a module may only reference globals defined by earlier scripts. `game.js` loads last as the entry point; `build.mjs` injects `window.sproutArt` (a map of name → base64 data URI) immediately before it. Audio files are also base64-inlined at build time (`mandarin.mp3`, `sunrun.mp3`).

Only the build/audio-generator scripts (`build.mjs`, `make-mandarin.mjs`, `music/*.mjs`) are ES modules.

### Key modules

- `lessons.js` — the curriculum core: 9×9 口诀 rhymes, problem generation, word problems; shared by nearly everything.
- `game.js` — entry point and top-level UI/state machine; owns the localStorage save key `starseed.v1` and save download/import.
- `field.js` + `motion.js` — platformer physics and the level field; unit-tested with a simulated frame clock.
- `battle.js` — combat/boss fights; `charms.js`/`transform.js` — abilities and transformation system.
- `expedition.js`/`odyssey.js`/`machines.js`/`vault.js` — side modes (秘境 hidden isles, gadgets, collections).
- `bridge.js`/`maker.js` — the bridge-building practice and parent-child "造桥考爸爸" mode; also the standalone sample's entry.
- `pad.js`/`practice.js`/`dojo.js`/`study.js` — on-screen controls, practice arena, review drills.
- `audio.js`/`narrator.js`/`mandarin.js` — music, speech synthesis, and the pre-recorded mandarin clip index (generated).

### Testing pattern

- Unit tests (`*.test.cjs`) concatenate source files and execute them via `node:vm` with a stubbed `document`/`canvas`, asserting on the window globals.
- Integration tests (the other `*.cjs`) launch the built HTML in Playwright, interact through real touch events/CDP, and assert on `localStorage['starseed.v1']` and page state. They write only throwaway saves. Several can run under webkit via `SPROUT_WEBKIT=1`.

## Conventions

- Commit messages: `feat: <中文描述>` conventional-commit format in Chinese.
- Edit `sprout/` sources, then `node sprout/build.mjs`, then run the relevant tests against the rebuilt artifacts.
- `mandarin.js` is generated output; changes to spoken lines go in `make-mandarin.mjs`, then regenerate.
