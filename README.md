# Mainline: learn Git and GitHub by running the network

A browser game that teaches Git and GitHub through real commands. Every commit is a station, every branch a coloured line, and the red marker is HEAD ("you are here"). You type `git` and `gh` commands into a terminal and the map redraws live.

**[Play it in your browser: ivanluq.github.io/mainline](https://ivanluq.github.io/mainline/)** · free, no sign-up, nothing to install.

https://github.com/user-attachments/assets/cc66a4fb-b759-4185-9bec-3a2977de74f9

There is no server and no install. It is plain HTML, CSS and JavaScript with its fonts included, so it runs offline, and it is open source under the [MIT licence](LICENSE).

## What's in it

- **47 levels on 7 lines**
  - Snapshots: init, config, add, commit, diff, restore, .gitignore, log, mv/rm.
  - Branches: switch, fast-forward and three-way merges, conflicts, branch cleanup, detached HEAD, `HEAD~2` and `main^2`.
  - Rewriting history: amend, rebase, rebase conflicts, interactive squash and drop, cherry-pick.
  - Undo & rescue: reset `--soft` and `--hard`, revert, stash, reflog.
  - Pro toolkit: bisect, blame, aliases and tags.
  - Remotes: clone, push, fetch and pull, rejected pushes, upstreams, `remote add`, `--force-with-lease`.
  - GitHub collaboration: issues, pull requests, code review, merge strategies, failing CI, forks, syncing a fork, releases, and a final "rush hour" level.
- **A simulated GitHub**
  - Hosted repositories with issues and pull requests.
  - CI runs that take a few seconds, and teammates who review, approve and push.
  - Protected branches, forks, releases, and the three merge methods.
  - A `gh` command line.
- **Theory first, then practice**
  - The first station of each line opens with its chapter: what this part of Git is for, a 3D picture of it, what you will be able to do, and the stations ahead.
  - Every station starts with a short lesson (the idea, a metro picture of it, its commands, what to watch on screen) and a two-question warm-up with instant feedback, then the exercise. The Theory button opens it again at any time.
  - The now bar at the top of the terminal keeps the goal you are on in view, with your moves against par. Once the station is clear it offers the next one, so you can close the clear ticket, look at what you built, and go on from there.
- **A play screen you can arrange:** drag the terminal's top edge to make it taller or shorter (the arrow keys work on it too, and a double-click resets it). The game remembers the height.
- **Night run, the bonus star:** a cleared station can be replayed from memory. It starts the station again, but the run you finished is kept: **Leave the night run** brings it back. The map and the Files panel go dark and there are no hints: you look around with `git status` and `git log`, as on a real terminal. Clear it within par for a night star and extra xp.
- **A coach for newcomers**
  - On the first visit, a one-minute welcome video, then Mayor Hedley's four-page guide: what Mainline is, how a station works, what else the network has, and how your progress is kept. "How Mainline works" on the home page opens it again.
  - A one-minute "How Git works" primer, illustrated with 3D dioramas rendered in Blender.
  - A four-stop tour of the play screen the first time you board a station.
  - After every command, a plain-English line saying what changed ("Staged index.html…", "New junction station…"), and why a refused command was refused. `explain off` hides them.
  - The goal to work on now is marked, commands in hints are one click from the terminal, and the files panel explains its markers.
- **One-minute videos:** a welcome that plays on your first visit, before Mayor Hedley's guide, and a short narrated ride for each line, where Hedley explains its idea and its commands on an animated map. A line's ride plays by itself the first time you board its first station, before the chapter (skip it any time); the chapter intro and the line's section in the Field guide offer it again, and the first page of Hedley's guide offers the welcome. Every video has captions.
- **Mainline City:** the home screen is a 3D town that grows as you play. Every station you clear raises its building beside its line, a whole line cleared raises its district's landmark, and a crane with the red pin marks the next stop. Click any lot to board its station. Click the Town Hall in the middle for Mayor Hedley's story of the city: a chapter for each landmark, opened when you finish its line.
- **Stations open in order:** the first station of every line is open; each next one opens when you clear the one before it. A locked station shows a padlock, and boarding it tells you which station opens it.
- **Mayor Hedley:** the mayor of Mainline City is your guide. He stands still and blinks now and then (no blinking if your system asks for reduced motion). He welcomes you, shows you around, reads you each brief, thinks through the hints with you, cheers every station you clear and cuts the ribbon when a whole line is finished.
- **Ask Hedley:** the Ask button in the top bar opens a panel where you ask about Git, GitHub or the game in your own words. Hedley answers from the Field guide, the lessons and his notes on the game, with the commands to try (a click puts one in the terminal), the common mistake and links to the cards he used. "X vs Y" questions get a side-by-side answer, and a follow-up ("how do I get it back?") stays on the last answer's topic. On a station he talks about its idea, never its solution. It all runs offline in the browser: no model, no server. In the terminal, `ask <question>` (or `hedley <question>`) prints his short answer.
- **Freight yard:** endless seeded puzzles. You rearrange branches until they match a target drawing, at four difficulty levels.
- **Rapid fire:** a 60-second quiz with 126 questions. Answering several in a row raises a multiplier up to ×4. There is also an untimed practice mode.
- **Field guide:** 67 concept cards with before/after diagrams and the most common mistake for each, plus a reference of 81 commands. The cards are grouped by line, and each line's name opens its section: what the line is for, its one-minute video, what you'll be able to do, and its concepts.
- **Watch it:** a Field guide card with a demo plays it like a short clip. The commands are typed one at a time with Git's real output, the map grows station by station and Mayor Hedley says what each step changed. It has play/pause, step back and forward, restart, a step bar, speed, and keys (Space, the arrows, Escape). It plays in a world of its own, so your game and progress are never touched. A station's lesson offers the clip of its idea, unless that clip would give away the exercise's solution. With reduced motion it waits for you and types nothing.
- **Sandbox:** free play with a GitHub repository. Buttons make a teammate push or open a pull request.
- **The finale:** clear every station and Mayor Hedley opens Mainline City: your totals, what you can now do on each line, a graduation ticket with your name that you can save as a picture, and where to go next, with real Git and in the game.
- **Progress**
  - Stars per level against par. Commands that only look around (`status`, `log`, `diff`…) are free.
  - XP, ranks and badges.
  - Undo, restart, hints and a solution you can reveal.
  - Saved in the browser as you play (localStorage, key `mainline.v1`), with no account and nothing sent anywhere.
  - A save code carries it to another device or browser, or keeps a backup: **Your progress** on the home page copies one and loads one. Loading merges, keeping the better result for every station, so a code never takes progress away. It doesn't carry the station you are on.
  - **Start over**, under Your progress, clears this browser's progress after asking, and the game opens as on a first visit. It can't be undone, so the dialog offers to copy your save code first.

## Run it

Pick one:

1. **Play online** at [ivanluq.github.io/mainline](https://ivanluq.github.io/mainline/).
2. **Download the single file** from the [latest release](https://github.com/IvanLuq/mainline/releases/latest/download/mainline.html) and double-click it. The whole game is in that one file, pictures and fonts included, so you can copy it anywhere and play offline. Only the one-minute videos are left out: it says where to watch them.
3. **From a clone:** double-click `index.html`, or run `npm start` (or `python3 -m http.server 8000`) in the folder and open http://localhost:8000. Use this while you change the code.

Progress is saved per address, so the website, the single file and your local copy each keep their own. A save code (**Your progress** on the home page) moves it between them.

**Updating keeps your progress.** The website updates itself. For the single file, download the new one and open it: in Chrome and Edge every copy of the file on your computer shares the same progress, so the new one carries on where you were, even under another name. Other browsers may keep each file apart, so copy your save code from the old copy first and load it in the new one. Updates never rename a station, and a save from any earlier version loads in a later one (the tests check both).

## Host your own copy

Mainline is a static site, which makes it a good first GitHub Pages project. Fork the repository, then on github.com go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and Save. After a minute your copy is live at `https://<your-username>.github.io/mainline/`, and every later push to main republishes it.

## Contributing

Bug reports, clearer wording, new levels and translations are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it covers the tests and the rules that keep the game working. [CLAUDE.md](CLAUDE.md) is the full map of the code. It is written for Claude Code, so `claude` run in this folder already knows the architecture and the test commands.

## Tests

The tests need Node.js 22 or later, and nothing else to install.

```sh
npm test          # plays all 47 level solutions in the engine, checks Git's edge cases against real Git's answers, 900 generated puzzles, every lesson and warm-up and the Town Hall's story, and asks Hedley 194 questions
npm run test:ui   # plays every level through the real interface in headless Google Chrome
npm run build     # stamps index.html's links with file hashes and writes dist/mainline.html, the single file
```

`npm run test:ui` looks for Chrome at `/Applications/Google Chrome.app` on a Mac and `google-chrome` elsewhere. Set `CHROME=/path/to/browser` to use another Chromium-based browser. Both test commands run on GitHub for every push and pull request. `dist/` is not kept in git: the single file is attached to each release instead.

## How it is built

Plain scripts that load in order and share one global, `window.ML`. There is no framework and no build step; the single-file version is just these files inlined.

| File | What it does |
|---|---|
| `js/core.js` | Helpers: hashing, line diff (LCS), three-way merge with conflict markers, shell tokenizer, argument parser, output lines, dates, the cast (Maya, Sam, Priya, Leo, Rosa). |
| `js/repo.js` | The `Repo` class: objects, staging area, working tree, refs, HEAD, `status`, `add`, `rm`, `mv`, `restore`, `commit`, `branch`, `switch`, `checkout`. |
| `js/history.js` | `merge`, `rebase` (with `-i`), `cherry-pick`, `revert`, `reset`, `stash`, `tag`. |
| `js/inspect.js` | `log` (with `--graph`), `diff`, `show`, `reflog`, `shortlog`, `ls-files`, `rev-parse`, `describe`, `clean`, `blame`, `bisect`, `config`. |
| `js/remote.js` | `fetch`, `pull`, `push`, `remote`, and the simulated GitHub: hosted repos, PRs, CI runs, reviews, branch protection, forks, releases. |
| `js/world.js` | `World` (folders of repos, clock, timers, toasts) and `Shell` (`ls`, `cat`, `echo >`, `cd`, `edit`, `npm test`, aliases, `&&`). |
| `js/gh.js` | The `gh` CLI: auth, repo, issue, pr, release, run, workflow, browse. |
| `js/levels1.js`, `js/levels2.js` | The 47 levels, and `ML.goalCtx`, the helpers goals are written with. |
| `js/runner.js` | `ML.boot`, `ML.check`, `ML.step`, shared by the game and the tests. |
| `js/puzzles.js` | Freight yard puzzle generator (seeded, so a puzzle number always rebuilds the same puzzle). |
| `js/content.js` | `BL_CONTENT`: the field guide cards, the quiz questions, the command reference. |
| `js/lessons.js` | `ML.CHAPTERS` (one intro per line) and `ML.LESSONS` (one lesson and two-question warm-up per station). |
| `js/story.js` | `ML.STORY`, the story of Mainline City told in the Town Hall (a prologue, a chapter per line, an epilogue), and `ML.storyState(profile)`: which chapters are open and read. |
| `js/ask.js` | `ML.ask(question, { levelId, prev })`, Ask Hedley's answers: a BM25 search over the field guide, the command reference, the lessons, the chapter intros and a hand-written FAQ about the game, with Git-aware words, a table of ways to ask, other words for each card and for everyday words, typo correction, "X vs Y" comparisons, follow-ups and an honest "I don't know" for questions that are not about Git. Never indexes a level's hints or solution. |
| `js/graph.js` | Draws a repository as a transit map in SVG, animating between states. |
| `js/modes.js` | The network map, freight yard menu, rapid fire and field guide screens, and the home page's Your progress panel with the save code and Start over. |
| `js/app.js` | The play screen: terminal, mission and goals, files and GitHub panels, modals (editor, commit message, rebase todo), stars and XP, saving, undo, screen links, start-up. |
| `js/town.js` | Mainline City: lays the town's pictures over each other, raises new buildings, the crane and pin on the next lot, lot buttons and their cards, and the Town Hall's button with its flag while a chapter waits to be read. |
| `js/town-data.js` | Where each town picture goes, generated by `tools/town.py`. |
| `js/hall.js` | The Town Hall: clicking it in the town opens Mayor Hedley's story of the city, a chapter list beside the chapter, with the line's landmark as its picture; a locked chapter shows its teaser and boards its line's next station. |
| `js/coach.js` | The coach, Mayor Hedley: the plain-English explanation after each step (a snapshot of the world before and after it), the tour of the play screen, Hedley's guide (the welcome) and the "How Git works" primer. |
| `js/finale.js` | The finale once every station is cleared: the city complete, the seven lines' outcomes, the graduation ticket (drawn on a canvas, saved as PNG) and the next steps. |
| `js/theory.js` | Theory first: the chapter intro, each station's lesson and warm-up, the now bar above the terminal, and the night run with its night star. |
| `js/watch.js` | Watch it: plays a Field guide card's demo step by step in its own world (map, terminal, Hedley's caption, controls), from the card and from a lesson's learn page. |
| `js/rides.js` | The one-minute videos (`assets/video/<name>.mp4`, captions `.vtt`, poster `.jpg`): the welcome on the first visit (`UI.welcomeRide`), each line's ride on the first boarding of its first station (`UI.introRide`), and the line sections of the Field guide (`UI.rideCard`). Optional: a missing video says where to watch it, or steps aside when it was meant to start by itself. |
| `js/askpanel.js` | Ask Hedley's panel (a drawer, a sheet on phones) and the terminal's `ask` and `hedley` commands. |
| `assets/3d/` | The 3D dioramas, WebP with transparency: the welcome's and the primer's (`01`–`06`), and one per idea for the chapter intros, the Field guide cards and the lessons (`07-rebase` … `16-ci`; which card shows which is `ML.CARD_ART` in `coach.js`). |
| `assets/town/` | The town's pictures: the base and one sprite per building, landmark, crane and pin, cut to their boxes. |
| `art/town/` | The town's source: `mainline-town.blend`, the scripts that rebuild it, `layout.json` (every lot's place on screen) and `BRIEF.md`. Renders go to `art/town/renders/` (not in git). |
| `assets/logo/` | The logo (`mainline.svg`, the HEAD pin), the home-screen icon and the link-preview image (`og.png`, 1200×630). |
| `assets/mayor/` | Mayor Hedley's poses (`full-*.webp`) and portraits (`head-*.webp`), each with its animated loop (`*-loop.webp`). |
| `art/mayor/` | Hedley's source: `mayor.blend`, the scripts that rebuild it and `BRIEF.md`. Renders go to `art/mayor/renders/` (not in git). |
| `tools/mayor.py` | Turns Hedley's renders and animation frames into `assets/mayor/`. |
| `tools/art3d.py` | Turns the diorama renders (`art/3d/renders`) into `assets/3d/`, their animation frames into looping `*-loop.webp`, and the badge medals into `assets/badges/`. |
| `assets/map/` | The play screen map's 3D pieces: a station per line colour (`stn-<hex>.webp`), the junction (`jct.webp`) and the HEAD pin (`pin.webp`). |
| `art/map/` | Their source: `map.blend`, the scripts that rebuild it and `BRIEF.md` (camera, sizes and anchor points). `tools/map.py` turns the renders into `assets/map/`. |
| `tools/town.py` | Turns the town's renders and layout into `assets/town/` and `js/town-data.js`. |
| `art/3d/` | Their source: `mainline-dioramas.blend` (one scene and camera per picture, a shared kit of stations, crates, flags and the HEAD pin), `build.py` and `parts/`, which rebuild it from nothing in Blender, and `BRIEF.md`. Renders go to `art/3d/renders/` (not in git). |
| `css/app.css` | All styles. Light and dark themes via `light-dark()`. Layouts for desktop, 860 px and 600 px. |
| `css/fonts.css` | The fonts, served from `assets/fonts/` with their licence texts, so nothing is fetched from a font service. |
| `assets/video/` | The one-minute videos, ready-made: the welcome and one ride per line, each an mp4, its captions (`.vtt`, turned into `js/ride-captions.js` by `tools/captions.mjs`) and a poster. |
| `.github/workflows/test.yml` | Runs `npm test` and `npm run test:ui` on GitHub for every push and pull request. |

### Mechanics worth knowing

- **Virtual clock.** The game world runs on `w.fakeNow`, not the real clock. It moves only while the play screen is open, in 400 ms ticks. CI runs and teammates' actions are scheduled on that clock.
- **Undo is replay.** Every step is recorded with its clock time: a command line, a file save, a rebase todo plan, or a sandbox event. Undo rebuilds the level from scratch and replays every step but the last, which is exact. Reloading the page restores a game the same way.
- **Par and stars.** Par is counted by playing the official solution off screen. Look-only commands and failed commands do not count as moves. Stars: 3 if moves ≤ par + 1, 2 if ≤ 2 × par + 2, otherwise 1. Showing the solution caps the level at 1 star.
- **XP and ranks.** A level gives 100 + 40 per star (300 base for the final level), and only an improvement on your best counts again. Ranks: Passenger 0, Ticket inspector 400, Conductor 1,200, Driver 2,400, Signaller 4,000, Dispatcher 6,000, Network controller 8,500.
- **Screen links:** `#network`, `#freight-yard`, `#rapid-fire`, `#field-guide`, `#sandbox`, `#play`.

### Adding a level

Add an `L({...})` block in `js/levels1.js` or `js/levels2.js` (levels are sorted by line), then a short map label in `UI.TOPIC` in `js/modes.js`:

```js
L({ id: 'my-level', line: 'branches', title: 'Short station name',
  brief: `<p>What is going on and what to do, in HTML.</p>`,
  setup(w) { const r = H.site(w); /* build the starting repos and GitHub state */ },
  goals: [['Goal text the player sees', g => g.branch() === 'main' && g.clean()]],
  hints: ['First nudge', 'Stronger nudge with <code>a command</code>'],
  solution: ['git switch main'],     // strings, { write, text }, { plan: [[action, msg]] }, { wait: true }, or g => 'command'
  learn: ['branches'] });            // field guide card ids shown under the mission
```

Optional fields: `cwd` (default `~/website`), `start` (folder the shell starts in), `hooks` (react to `prCreated`, `prUpdated`, `prComment`, `prMerged`, `pushed`, `ciDone`, `reviewed`, `issueCreated`, `release`), `test` (what `npm test` does in that level), `watch` (runs before each goal check), `boss`.

Then give it a lesson in `js/lessons.js`: `{ idea: '<p>…</p>', analogy, commands: [[command, what it does]], watch, warmup: [{ q, choices: [3], answer: index, explain }, …two] }`. Text fields may hold only `<p>`, `<b>` and `<code>`.

Run `npm test` afterwards. It fails if the solution does not reach every goal, or if the level has no complete lesson.

### Adding quiz questions or guide cards

In `js/content.js`:

- **Quiz question:** `{ type: 'choice', line, tier: 1-3, q, choices: [4], answer: index, explain }` or `{ type: 'type', line, tier, q, accept: ['every accepted spelling'], explain }`.
- **Card:** `{ id, line, title, summary, body: '<p>HTML</p>', commands: [...], pitfall, demo: { before: [commands], after: [commands] } }`. The demo runs in a fresh repository and is drawn as two small maps.

## Known limits

- It is a simulation. Pipes (`|`), `git submodule`, `git worktree`, `git lfs` and some rare flags are not simulated; the terminal says so when you try them, and the field guide still explains them. Editors open as the game's own text box.
- Progress lives in one browser on one device.
- Hashes look real but are computed by the game, not by Git.

## Ideas for next steps

- Levels for `git worktree`, `git switch --detach`, `restore --source` and signed commits.
- A daily freight yard puzzle (seed from the date) with a shared leaderboard.
- Translations (the texts live in `js/levels*.js`, `js/lessons.js`, `js/content.js`, `js/story.js` and `js/modes.js`).

## Licence and credits

Mainline is released under the [MIT licence](LICENSE): the code, the texts and the 3D pictures. Two things keep their own terms: the fonts (SIL Open Font License) and the narration in the videos (ElevenLabs' terms), as below.

- **Code and text:** written with Claude. No third-party code.
- **Fonts:** Barlow, Barlow Semi Condensed and JetBrains Mono, under the SIL Open Font License 1.1. They are served with the game from `assets/fonts/`, where their licence texts are.
- **3D pictures:** rendered in Blender from the scripts in `art/` (see [art/README.md](art/README.md)).
- **Videos:** they come ready-made in `assets/video/`; the video project they were made in is not part of this repository. Mayor Hedley's voice was made with [ElevenLabs](https://elevenlabs.io) (the voice "George"), for this free, non-commercial game; reusing the narration elsewhere falls under ElevenLabs' terms, not the MIT licence. The music and sound effects were generated by a script, with no samples.
