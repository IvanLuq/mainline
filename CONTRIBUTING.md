# Contributing to Mainline

Thanks for helping. Mainline teaches Git to people who have never used it, so clear words matter as much as working code.

## Ways to help

- **Report a problem:** open an issue with what you did, what you expected and what happened. For a station, give its code (like `B4`) and the commands you typed.
- **Fix wording:** a brief, a hint, a lesson or a Field guide card that confused you is worth an issue or a pull request.
- **Add content:** a level, a lesson, a Field guide card or a quiz question (the README's "Adding a level" and "Adding quiz questions or guide cards" show the format).
- **Translate:** the texts live in `js/levels*.js`, `js/lessons.js`, `js/content.js`, `js/story.js` and `js/modes.js`.

## Get it running

There is nothing to install: no framework, no bundler, no dependencies.

- Open `index.html` by double-click, or run `npm start` and open http://localhost:8000.
- The tests need [Node.js](https://nodejs.org) 22 or later, and the interface tests need Google Chrome (or set `CHROME=/path/to/a/chromium-based/browser`).

## Before you open a pull request

```sh
npm test          # the engine: every level's solution, Git's edge cases, 900 puzzles, the lessons, the Town Hall's story, Ask Hedley
npm run test:ui   # every level played through the real interface in headless Chrome
npm run build     # stamps index.html's links with file hashes; commit index.html afterwards
```

Both test commands run on GitHub for every pull request. `npm run build` also writes `dist/mainline.html`, the whole game in one file. It is not kept in git: it is attached to each [release](https://github.com/IvanLuq/mainline/releases).

## The rules that keep the game working

`CLAUDE.md` has the full list (it is written for Claude Code, but it is the best map of the code for anyone). The short version:

- **No dependencies.** Classic scripts load in the order of `index.html` and share `window.ML`. The game must keep opening from `file://` by double-click.
- **The engine stays DOM-free** (`core`, `repo`, `history`, `inspect`, `remote`, `world`, `gh`, `levels*`, `runner`, `puzzles`, `content`, `lessons`, `story`, `ask`), because the tests load it in Node.
- **Determinism:** no `Date.now()` or `Math.random()` in the engine. Time comes from the game's virtual clock, and every player action goes through `UI.record(step)`, so undo can replay it.
- **Theory first:** a new level needs its lesson and two-question warm-up in `js/lessons.js`, or `npm test` fails. A lesson teaches the idea and never gives away the exercise's solution.
- **Real Git:** messages match real Git and `gh` output where possible. Lines the game adds start with `(Mainline: …)`.
- **Design:** signal red `#e4002b` means HEAD and nothing else; Barlow Semi Condensed for headings, Barlow for text, JetBrains Mono for code; no text under 13 px; controls at least 40–44 px tall; check both the light and the dark theme, and widths of 1180, 860, 600 and 360 px; no emoji icons; never the browser's `alert`, `confirm` or `prompt`; escape any text that goes into HTML.
- **GitHub:** name it, but don't imitate its look or logo.

## Writing for the game

Plain English, short sentences, second person. Briefs say what is happening and what to do. Hints go from a nudge to the exact command. Goals are statements the game can check. Mayor Hedley speaks in the first person, plainly.

## Art and video

The pictures are rendered in Blender from scripts in `art/` (see `art/README.md`). The videos in `assets/video/` come ready-made: their source is not in this repository.

## Licence

By contributing, you agree that your contribution is released under the [MIT licence](LICENSE), like the rest of the project.
