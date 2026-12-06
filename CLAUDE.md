# Mainline (Git learning game): notes for Claude

Read README.md first: features, file map, mechanics, level format.

## Commands

- `npm test`: engine tests (all 47 level solutions reach their goals, 900 puzzles are solvable, every level has a complete lesson, Ask Hedley answers its 87 questions from the right source). Run after any engine, level, puzzle, content or lesson change.
- `npm run test:ui`: plays every level through the real interface in headless Chrome. Run after any change to `js/app.js`, `js/modes.js`, `js/graph.js`, `js/coach.js`, `js/theory.js`, `js/watch.js`, `js/rides.js`, `js/askpanel.js`, `js/finale.js`, `js/town.js` or `index.html`.
- `node tests/ask.test.js` with `V=1` prints every Ask Hedley answer; `ML.ask._debug(question)` shows how a question was read and the four best documents.
- `npm run build`: stamps `index.html`'s stylesheet and script links with a hash of each file (`app.css?v=…`, so a browser never runs new scripts with an old cached stylesheet), then regenerates `dist/mainline.html` (single-file build), with every `assets/…` picture a script names inlined as a data URL. Run before committing, or the stamps and the single file go stale.
- `python3 tools/town.py`: after rendering the town in `art/town`, cuts its pictures into `assets/town/` and regenerates `js/town-data.js` (needs Pillow and cwebp).
- `python3 tools/mayor.py`: after rendering Mayor Hedley in `art/mayor`, turns his poses and portraits into `assets/mayor/*.webp`, and his animation frames (`renders/anim/<name>/`) into looping `*-loop.webp`.
- `python3 tools/map.py`: after rendering the map pieces in `art/map`, turns them into `assets/map/*.webp` (stations, junction, HEAD pin).
- `node tools/captions.mjs`: after the videos in `assets/video/` change, turns their `.vtt` captions into `js/ride-captions.js` (a browser will not load a `.vtt` from `file://`).
- `python3 tools/art3d.py`: after rendering in `art/3d`, turns new dioramas into `assets/3d/*.webp` (`--all` redoes every one), their frames (`renders/anim/<name>/`) into `*-loop.webp`, and the badge medals into `assets/badges/`.
- `node tests/levels.test.js <levelId>` with `V=1` prints the full terminal transcript of one level.

## Architecture rules

- No framework, no bundler, no dependencies. Classic scripts load in the order listed in `index.html` and share `window.ML`. Keep it that way: the game must open from `file://` by double-click.
- The engine (`core`, `repo`, `history`, `inspect`, `remote`, `world`, `gh`, `levels*`, `runner`, `puzzles`, `content`, `lessons`, `ask`) must stay DOM-free: tests load it in Node through `tests/load.js`.
- The UI (`graph.js`, `modes.js`, `app.js`, `coach.js`, `theory.js`, `watch.js`, `rides.js`, `askpanel.js`, `finale.js`, `town.js`) talks to the engine only through `ML.boot`, `ML.check`, `ML.step`, `w.shell.run`, `w.shell.write`, `w.shell.plan`, `w.pump`, and the world objects it draws.
- Determinism matters. Hashes come from content plus a sequence number, and time comes from the virtual clock (`w.fakeNow` in the game, `instant` mode in tests). Do not add `Date.now()` or `Math.random()` to the engine (`World.now()` is the one place time is read), or undo and restore stop reproducing the same state. Puzzles use their own seeded generator.
- Every player action that changes the world must go through `UI.record(step)` so undo and restore can replay it.
- The game brings back the station you were on, and draws the screen it was on, while `app.js` loads, before the scripts after it. A later script that wraps `UI.start` (like `theory.js`) must also catch up with `UI.restored` when it loads, and one that draws on a screen (like `town.js` on the map) must draw once when it loads if that screen is showing.
- Stations open one at a time along their line (`UI.locked` in `modes.js`); `UI.start` refuses a locked station and shows `UI.lockedNote`. Anything that boards a station goes through `UI.start`, so the rule holds everywhere.
- Messages should match real Git and gh output where possible. Lines added by the game itself start with `(Mainline: …)`.
- Theory comes before practice (`js/theory.js`). A line's first station opens with its chapter (`ML.CHAPTERS`), and every station's first boarding with its lesson and two-question warm-up (`ML.LESSONS` in `js/lessons.js`); the Theory button reopens it. A new level needs its lesson, or `npm test` fails. Lessons teach the idea and the key command; they never give away the exercise's full solution.
- The night run replays a cleared station with the map, the Files panel, hints and the coach's explanations off; clearing it within par sets `done[id].night`, the bonus star. Anything that rewrites `done[id]` keeps `night`. Starting it keeps the run the player had (`S.dayRun`, saved with the session as `sess.day`), and Leave the night run replays it back.
- Ask Hedley (`js/ask.js`) answers only from the Field guide, the command reference, the lessons, the chapter intros and its own FAQ about the game: never a level's brief, hints or solution, and on a station only that station's idea. A new FAQ note must be true to the code. A new card answers to its own title, or `npm test` fails; a question it gets wrong is fixed in its table of ways to ask (`INTENTS`) and then added to `tests/ask.test.js`.
- `js/coach.js` explains each step by comparing a snapshot of the world before and after it (`UI.snap`, `UI.explainStep`). It only reads the world. A new kind of change gets its sentence there, checked against every level with the solutions played through the interface.
- The one-minute rides (`js/rides.js`) are optional video files in `assets/video/` (made in `~/videos/mainline-explainers`, Remotion): the build inlines only their posters, so the single file shows where to watch them instead. Keep each under 5 MB, with captions.
- Watch it (`js/watch.js`) plays a card's `demo` in a world of its own (`ML.boot` with the card's salt, rebuilt from the start for every step, so stepping back is exact). It never touches `S.w`, `S.history` or the profile and never calls `UI.record`. A lesson offers its card's clip only when the clip doesn't contain every move of the station's solution (`UI.lessonClip`). A new card with a `demo` gets a clip by itself; `npm run test:ui` plays every clip to the end.

## Design rules

- The idea is a transit map. Signal red `#e4002b` is HEAD and "you are here". Main line blue is `#0057b8`. Line colours: basics `#0057b8`, branches `#00a651`, rewrite `#8e3fa8`, undo `#f39200`, pro `#7a5c3e`, remote `#00a0b0`, github `#e4007c`.
- Fonts: Barlow Semi Condensed for headings, Barlow for text, JetBrains Mono for the terminal and code.
- Light and dark themes come from `light-dark()` variables in `css/app.css`. Check both.
- No text below 13 px, controls at least 40–44 px tall, nothing wider than a 360 px screen. Layout breakpoints are 1180, 860 and 600 px.
- No emoji icons. No imitation of GitHub's branding: name only, own design.
- The logo is the HEAD pin (`assets/logo/mainline.svg`): a red #e4002b map pin holding a white line that branches, its two stops drawn as station rings. The same mark is inline in the top bar and, URL-encoded, the favicon in `index.html`: change all three together. The wordmark is plain "Mainline" in Barlow Semi Condensed; only big uses (the welcome, the link preview, the video) give the first i the red HEAD dot (`UI.wordmark()`).
- Never use the browser's dialogs (`alert`, `confirm`, `prompt`): the game has its own modal (`UI.modal`).
- The 3D pictures live in `assets/3d/` (WebP with transparency, made from `art/3d/mainline-dioramas.blend`). They must read on white and on deep slate, carry no text, and the game must still work if one is missing (the primer hides a picture that fails to load).
- The town on the home screen (`js/town.js`) is pictures rendered from `art/town/mainline-town.blend` with one camera, laid over each other far to near at the places `js/town-data.js` gives. Keep the base picture low (nothing on it may stand in front of a lot), render every sprite in place on the full frame, and regenerate the data with `tools/town.py`. Without its data or its base picture the town hides and the home screen falls back to its plain header.
- The play screen's map (`js/graph.js`) stands 3D pieces on its stations: sprites rendered from `art/map/map.blend` with one camera (front, 60° up, orthographic, 4 px per CSS px), each placed by its anchor (the station's top-face centre; the pin's tip). A new line colour in `PALETTE` needs its station sprite. Each sprite is defined once in a hidden SVG and placed with `<use>`; a station whose sprite is missing is drawn flat, so the map works without them. Tracks are SVG: raised (a darker side face and a soft shadow) where they are built locally, flat where they are only on the remote or unreachable.
- Mayor Hedley (`art/mayor`) is the coach's face: full figures where there is room (welcome, town, a cleared station) and round portraits beside his words (tour, brief, hints, the coach's lines in the terminal), all from `UI.hedley`, `UI.hedHead` and `UI.hedSay` in `coach.js`. Every pose is rendered with the same camera, so poses swap without the figure jumping. Each pose and portrait has a seamless loop whose first frame is the still; the game plays the loop unless the player asks for reduced motion or the loop fails to load, and the terminal's portraits stay still. His pictures are optional: the words must make sense without them. He speaks in the first person, in the same plain voice; the game's own lines in the terminal still start with `(Mainline: …)`.
- The finale (`js/finale.js`) opens from the clear ticket of the station that completes the network (and from the home page and the last station's now bar afterwards). Its graduation ticket is drawn on a canvas with shapes and text only, never a picture, so a canvas loaded from `file://` is never tainted and the PNG can always be saved. The day the network was finished is `profile.complete`; the name on the ticket is `profile.ticket`.
- Progress lives in the browser (`mainline.v1`). The save code (`UI.saveCode`, `UI.readSaveCode`, `UI.mergeSave` in `js/modes.js`) carries the profile: a new profile field goes in `SAVE_KEYS`, gets its shape checked in `cleanSave` (a code comes from outside) and its merge rule in `UI.mergeSave`, which must never lose progress. Fields that belong to the device (`termH`, `explain`, `town`) stay out.
- Escape any text that goes into HTML (`esc()` in `app.js` and `modes.js`).

## Content voice

Plain English, short sentences, second person. Briefs say what is happening and what to do; hints escalate from a nudge to the exact command; goals are checkable statements.
