# CLAUDE.md

**Bear’s Alphabet** (the in-game name; the repo and Worker are `bearalphabet`): a touch learning game for one small child (3–4 years old now, getting ready for school at 6).
A fire engine drives to a building whose facade burns in the shape of a letter; the child puts the fire out by
dragging a finger along the strokes while the engine's water follows. The plan grows from letters to numbers and
simple sums, then words and short sentences (see Roadmap). Everything is in **German**.

How to run it: [README.md](README.md). How letters are authored: [docs/handwriting.md](docs/handwriting.md).

## Who it is for (this decides everything)

- A child of 3–4 on an **iPad or phone, held landscape**, played with fingers only. No keyboard, no mouse, no hover.
- The child cannot read yet. **Every instruction is spoken or shown, never written.** Text on screen is only
  content the child is learning (the word under a picture, the letter).
- Default is **ordered mode** (strokes in writing order, with a hint dot), chosen by the owner for their child.
- The same game must work for a 3-year-old (recognise the letter) and a nearly-6-year-old (write it in the
  right stroke order, from memory). Difficulty is a setting in `TUNING` / `TraceMode`, not a different game.

## Rules (do not break these)

1. **Learning is the action.** Putting out the flames *is* tracing the letter; later, putting out flames *is*
   counting and subtracting. Never bolt a quiz onto the game.
2. **Never fail, never hurry.** No timers, no lives, no buzzers, no "wrong" sounds, no scores, no streaks.
   Water that misses just splashes. Help escalates quietly (pulsing start dot, then a ghost finger).
3. **Generous touch.** Targets and hit radii are big (`TUNING.hitRadius`). Only the first finger steers the
   water; extra fingers and a resting palm are ignored. No virtual joystick, no tiny buttons, no drag-and-drop
   that needs precision before age 5.
4. **Calm audio.** Quiet, no loud sudden sounds (`TUNING.volume`). Sound effects are synthesised, not files.
5. **No data leaves the device.** No accounts, ads, analytics, trackers, external fonts or scripts, no network
   calls except loading the game's own files. Progress is in `localStorage` only, wrapped in try/catch (it can be
   blocked). The Content-Security-Policy in `public/_headers` enforces this; do not loosen it.
6. **Landscape only.** Portrait shows a "turn the device" page and pauses the game. Design for 4:3 (iPad) to
   about 2:1 (phone); gameplay stays inside the 1280×720 stage, backgrounds bleed past it.
7. **Stars, per letter.** One play = putting the letter out once. Star 1 after 1 play, star 2 after 5, star 3 after
   10 (`src/logic/progress.ts`, saved in `localStorage` by `src/storage.ts`). After the 3rd star, the next play
   starts a new round at 0: stars are never a dead end. Stars only ever go up inside a round; nothing is taken away.
8. **Content is data.** Letters, words and later numbers and sentences live in `src/content/`, not in scene code.

## Stack and commands

Phaser 3 + TypeScript + Vite. All graphics are drawn in code (`src/gfx/textures.ts`); real artwork can replace a
texture later without touching scenes.

```bash
npm run dev        # http://localhost:5173, also on the LAN: open it on the iPad to feel the touch
npm run check      # typecheck + unit tests + production build; must pass before a merge
npm test           # unit tests only (fast, no browser)
npm run e2e        # browser tests: real touch events, iPad and iPhone landscape sizes
```

If Playwright cannot find its browser, run `CHROMIUM_PATH=/path/to/chromium npm run e2e`.

## Layout

- `src/logic/`: pure rules, no Phaser, unit-tested. `tracer.ts` decides which flames go out; `geometry.ts` parses
  glyph paths and spaces the flames. Put new rules here first.
- `src/content/`: `glyphs.ts` (stroke paths, in writing order), `voice-lines.ts` (everything the game says).
- `src/logic/progress.ts`: star thresholds and round rules; `src/storage.ts`: the saved counts.
- `src/gfx/`: `textures.ts` (every picture, drawn in code, including the bear logo), `truck.ts` (the engine: body,
  wheels, siren, cannon; used by the title screen and the level).
- `src/scenes/`: `BootScene` (title screen: Bear’s Alphabet, bear logo, engine, play button; any tap starts and unlocks audio) → `HubScene` (the fire station: two doors, "ABC" red and
  "123" blue, then a board of tiles with stars, all on one board: 26 letters in three rows of nine; back button bottom left) → `LevelScene` (one letter or number).
- `src/ui/buttons.ts`: big round buttons (back = blue, bottom left; replay = green, bottom right). They react on
  release after landing on them, so a tracing finger that slides over one does nothing.
- `src/audio/`: `sfx.ts` (Web Audio effects), `voice.ts` (recorded German line if `public/audio/de/<key>.mp3`
  exists, otherwise the browser's German voice).
- `src/config.ts`: `TUNING` (every feel knob), stage size, glyph placement. `src/layout.ts`: camera fit.
- `tests/unit` (vitest), `tests/e2e` (Playwright; `window.__abc` is a test hook that exists only in dev or with `?debug`).
- URL switches: `?mode=free` (flames go out in any order, for the youngest), `?debug` (test hook in a build),
  `?debug&level=A` or `level=7` (skip the hub and open a level; the browser tests use it).

## Gotchas

- **Phaser reuses the previous start data** when `scene.start('Hub')` gets none. Always pass an explicit object
  (`scene.start('Hub', {})`), or "back to the doors" reopens the screen you just left.
- **Never wait for speech to finish before showing something the child needs** (buttons, next steps). On phones the
  browser voice can fail silently or never report "finished".
- Content ids: letters by capital (`A`), numbers by digit (`0`..`9`). `kind` (`letters` | `numbers`) decides the hub
  door, the colour (red / blue) and the building. Spoken lines are `prompt-<id>` and `name-<id>` in `voice-lines.ts`;
  a unit test fails if a glyph is missing one.

## Code style

Readable, not clever: normal formatting, names that say what they mean, a short comment where the *why* is not
obvious. Times use elapsed milliseconds, never frame counts (the game runs at different frame rates).
Keep scene code thin; rules go in `src/logic/` with a test.

## Voice

German, slow, warm. Lines are keyed in `src/content/voice-lines.ts`; the file `public/audio/de/<key>.mp3` wins over
the speech fallback. Letter *sounds* (/b/, not "Be") matter later for words, and browser speech says them badly,
so recorded or generated files are needed from the words phase on. `scripts/generate-voice.py` (edge-tts, free, no key) makes the files from `voice-lines.ts`; it must be run on a
machine with internet access (the build container could not reach the speech service) and every file listened to once.
For bare letter sounds, plan on Azure Speech or Google Cloud TTS with SSML phonemes.

## Handwriting

The child learns **upper and lower case** (cursive was the plan). Stroke paths are hand-authored, in writing order
and writing direction. The capital `A` is the standard three strokes (two slanted lines meeting at a point, then the
crossbar), as the owner described it. Before adding more letters, confirm which German school script
(Schulausgangsschrift, Lateinische Ausgangsschrift, Vereinfachte Ausgangsschrift, Grundschrift) will be taught and
check each letter against a sample sheet of it. See [docs/handwriting.md](docs/handwriting.md).

## Deployment

A static site on Cloudflare Workers, same pattern as Gangway but with no Worker code, no database and no login:
`wrangler.jsonc` builds (`npm run build`) and serves `dist/`. Worker name `bearalphabet` (must match the name in wrangler.jsonc); the public address is
`bear-alphabet.bears-studio.com`, a Custom Domain on that Worker (chosen by the owner). Pull requests get a preview at
`https://<branch-with-dashes>-bearalphabet.bears-studio.workers.dev` once Cloudflare's "Workers Builds" check is green.
The saved-progress key is still `feuerwehr-abc:v2` (the old name): renaming it would erase the child's stars.
The studio site (`NobitaMVQ/Bears-Studio`) needs a page and a privacy page for this game before it is linked there;
its privacy text must say the game collects nothing.

## Roadmap

1. **Letter A, one level** (done): engine arrives, trace the A in order, wet blue letter, lit windows, stars after 1, 5 and 10 plays.
2. **Hub** (done): fire station with two doors, tiles with stars, back buttons.
3. **Numbers 0–9, tracing** (done). Next for numbers: count the flames out loud (quantity), then simple sums within 5,
   then 10 (fire going out *is* subtraction).
4. **Capitals A–Z** (done, standard print capitals in teaching order). Next: lowercase, and Ä Ö Ü ß, which need the
   school script (see Handwriting); they appear in the hub automatically.
5. Words: beginning sounds, then short words built from letters. 6. Short sentences (3–4 words) read aloud with
   highlighted words. 7. Parent corner (hold to open): level, tolerance, progress.
The bear exists as the logo on the title screen (a bear in a fire helmet); as a character that moves in the levels it is
still to come, the engine carries the game for now.

## Working here

Develop on a branch; `main` is what gets deployed. Check the result on a real iPad when a change affects touch
feel: the headless browser here runs slowly (software rendering), so tests wait on state, not on time.
