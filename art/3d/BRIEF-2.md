# More 3D for Mainline: new dioramas, animated loops, badge medals

You built the dioramas in this folder (`BRIEF.md`, `mainline-dioramas.blend`, `build.py` and `parts/`). This brief adds three sets of work, with the same kit, palette, studio light, exposure and colour management. Work in the live Blender so Ivan can watch it in Myrta's Blender tab. Build in steps he can follow (blockout, then shapes, then materials and light), and frame what you're working on in the viewport.

Do them in this order: A, then B, then C. Each set is useful on its own, so finish and report a set before starting the next.

Rules for everything below (as in `BRIEF.md`):
- Transparent background, no text, letters, numbers or logos anywhere.
- Every picture must read on white `#ffffff` and on slate `#0f1419`.
- Line colours: main/basics `#0057b8`, branches `#00a651`, rewrite `#8e3fa8`, undo `#f39200`, pro `#7a5c3e`, remote `#00a0b0`, GitHub `#e4007c`. Red `#e4002b` is HEAD (the pin), and nothing else is red.

Add the new scenes to `mainline-dioramas.blend` (one scene per picture, its own camera), and extend `build.py` and `parts/` so they rebuild from nothing. Write renders only under `art/3d/renders/` (not kept in git). Don't commit anything.

## A. Ten new concept dioramas (stills)

Same camera rules as the first six (35° up, 30° right of front, 85 mm, distance fitted), same plinth. 1600 × 1000 PNG RGBA, into `art/3d/renders/`. Each one shows one Git idea the game teaches, as a small transit scene:

| File | Idea | Scene |
|---|---|---|
| `07-rebase.png` | `git rebase`: replay your commits on top of the latest main | The blue main line has moved on by two stations. The green branch's two stations are being lifted off their old place (a faint ghost of the old green curve stays) and set down again as a new green curve that starts from the end of main. |
| `08-conflict.png` | a merge conflict | A blue and a green line meet at a junction. At the junction stands a signal post with its red-and-amber lamp lit (amber lit, not red, since red is HEAD) and a small barrier across the track. Two crates of different colours wait in front of it. |
| `09-stash.png` | `git stash`: park unfinished work | A main line with stations, and a short dead-end siding beside it where a small wagon with an open crate is parked under a little canopy. |
| `10-reset.png` | `git reset`: move a branch back | A line of five stations. The red pin stands on the third. The last two stations and their track are ghosts: pale grey, semi-transparent, like the game's "unreachable" stations. |
| `11-cherry-pick.png` | `git cherry-pick`: copy one commit | A green branch with three stations, each holding a crate. A small yellow gantry crane lifts the middle crate across to the end of the parallel blue line, where a new station waits for it. |
| `12-bisect.png` | `git bisect`: find the commit that broke it | A long line of eight stations with a lamp post beside each. The first four lamps glow green, the last four glow amber, and a big magnifying-glass ring hovers over the boundary between them. |
| `13-tags.png` | tags and releases | The end of a line, its last station marked by a tall pole with a gold star on top (a release marker), and a small gift box (a release package) on the platform. |
| `14-pull-request.png` | a pull request with review | A green branch about to join the blue main line. Just before the join stands an inspector's booth with a raised barrier and a green tick lamp lit on it. |
| `15-fork.png` | forking a project | Two copies of the central station building from `05-remote` side by side, the left in magenta, the right smaller in teal, with a wagon carrying a crate on a bridge between them. |
| `16-ci.png` | automated checks (CI) | A short train of crates passing under a gantry over the track. The gantry has a row of lamps, all lit green, and a faint scanning plane of light. |

Check each one on white and on slate before moving on. Then report the list back.

## B. Animated loops of the six "How Git works" pictures

The game's "How Git works" primer shows `01`–`06` as stills. Give each a short, calm, looping animation, to play in its place (the game falls back to the still).

- 4 seconds at 24 fps (96 frames), **seamless**: the last frame leads straight back into the first, so animate cycles (moving things leave on one side and come back in on the other, or do a motion and undo it).
- **The first frame must be the still exactly.** The game shows it first and swaps the loop in.
- Same camera as each still. Render 960 × 600 PNG RGBA frames to `art/3d/renders/anim/<name>/0001.png` … `0096.png`, where `<name>` is the still's name without `.png`, for example `02-commits`. Cycles at modest samples with denoising is fine. Keep the motion small: these sit beside text.
- What moves:
  - `01-three-areas`: a page drifts from the workbench into the open crate on the platform, the lid closes, then opens again.
  - `02-commits`: a small train glides along the line from the first station to the last and loops; the pin's ring glows softly.
  - `03-branch`: the pin hops from the blue line to the end of the green line and back; the green flag waves.
  - `04-merge`: the junction's glow ring pulses; a train runs in from the green line and leaves along the blue.
  - `05-remote`: the wagon carries a crate up the ramp to the central station and comes back down empty.
  - `06-network`: two small trains run around their lines; the pin's ring glows.

## C. Badge medals

The game has 14 badges. Make one round enamel medal for each: a coin with a raised rim, an enamel face in the badge colour, and a small raised 3D symbol from the kit in the middle (white or gold). No ribbon, no text. Same light; camera straight on, about 15° up, orthographic. 512 × 512 PNG RGBA into `art/3d/renders/badges/<id>.png`, the medal filling about 80% of the frame.

| id | Badge | Colour | Symbol |
|---|---|---|---|
| `first` | First station | `#0057b8` | a single station puck |
| `basics` | Snapshot taker | `#0057b8` | a sealed crate |
| `branches` | Line builder | `#00a651` | a track that forks in two (Y) |
| `rewrite` | Time tailor | `#8e3fa8` | a pair of scissors over a track |
| `undo` | Safety net | `#f39200` | a lifebuoy ring |
| `pro` | Detective | `#7a5c3e` | a magnifying glass |
| `remote` | Long-distance | `#00a0b0` | a small wagon on a ramp |
| `github` | Collaborator | `#e4007c` | two station pucks joined by a track |
| `perfect` | Perfectionist | `#e4002b` | three stars in a row (gold) |
| `quiz` | Quick draw | `#14161a` | a lightning bolt (gold) |
| `streak` | On a roll | `#14161a` | a wheel |
| `yard` | Yard master | `#5b6670` | a stack of two crates |
| `night` | Night owl | `#2b3a8f` | a crescent moon (gold) |
| `all` | Network controller | `#e4002b` | the HEAD map pin (white with a red eye, since the face is red) |

Also render one **locked** medal, `art/3d/renders/badges/locked.png`: the same coin in flat pale grey with a small padlock symbol.

## When you finish each set

Report back to the Myrta session "mainline readiness check" (machine macbook-pro-3, pane %64) with the file paths, anything you changed from this brief and why, and a check sheet path showing the set on white and on slate.
