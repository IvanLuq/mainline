# Mainline 3D: how it is built

Everything in `mainline-dioramas.blend` is made by `build.py` from the steps in `parts/` (see the list at the top
of `build.py`). Each step starts from `parts/common.py` (measures, palette, helpers). The pictures go to `renders/`;
the game's `tools/art3d.py` turns them into `assets/3d/` and `assets/badges/`.

## Rebuild and render

```sh
B=/Applications/Blender.app/Contents/MacOS/Blender
$B -b --factory-startup --python build.py -- --render --save mainline-dioramas.blend   # stills 01-16 and the badges
for s in 01-three-areas 02-commits 03-branch 04-merge 05-remote 06-network; do
  $B -b mainline-dioramas.blend -S $s --python render_loops.py                         # 96 loop frames each
done
```

In a live Blender (MCP, safe mode) send `common.py` plus one step per call, in the order of `STEPS`. Safe mode
refuses a long `elif` chain (too deeply nested): the steps use separate `if` blocks.

## The scenes

| Scenes | From | Camera | Output |
|---|---|---|---|
| `01`-`06`, `00-kit` | BRIEF.md | 35° up, 30° right, 85 mm, fitted | `renders/NN-name.png`, 1600 x 1000 |
| `07`-`16`, `00-kit-more` | BRIEF-2 set A | the same | `renders/NN-name.png`, 1600 x 1000 |
| `01`-`06` loops | BRIEF-2 set B | the same | `renders/anim/NN-name/0001-0096.png`, 960 x 600 |
| `badge-<id>` (15) | BRIEF-2 set C | straight on, 15° up, orthographic | `renders/badges/<id>.png`, 512 x 512 |

## Set A: choices the brief left open

- Red is HEAD only, so 08's signal has an amber lamp lit and a dark, unlit lamp above it, not a red one.
- 09's siding, crate and canopy trim are in the undo line's amber. 12's line is blue. 13's gift box is blue with
  a gold ribbon. 15's bridge track is magenta (the GitHub line).
- 11: cherry-pick copies, so the green middle station keeps its crate and the crane carries a copy of it.
- Ghosts (07, 10) are `#c3c9d1` at 38 % and cast no shadow. Lit lamps (08, 12, 14, 16) throw a small pool of
  their colour from a point light under each.
- New colours outside the line palette: crane yellow `#f6bd16` and gold `#e9ae2c`.

## Set B: the loops

- Frame 1 is the still: a loop's frame 1, rendered with the still's settings, matches `renders/NN-name.png` but
  for a few anti-aliased edge pixels. Everything that moves is keyed on all 96 frames from formulas that come back
  round, so 96 runs into 1.
- Trains (`KIT Train`, two white cars with a stripe in the line's colour) are small enough to vanish inside a
  station or junction: they appear and disappear there, and stop inside each station on the way.
- 01: the mid-air page drifts into the crate and sinks out of sight, the page in the crate sinks too, the lid
  swings shut and back, and the next page lifts off the bench (a copy, so the bench keeps its pages).
- 05: the wagon takes its crate to the server's first station, which takes it in; the wagon comes back down
  empty and a new crate rises out of the local line's last station onto it.
- Each HEAD ring that breathes (02, 04, 06) has its own copy of `M Glow` and `M Halo`; 10's ring is untouched.
- Blender evaluates animation only for the scene on show. `b1_loops` therefore leaves every animated object on its
  frame-1 pose, so a still rendered from any scene stays right, and `render_loops.py` is run with `-S <scene>`.
- 04's camera keeps the framing its still was rendered with (pinned in `s4_light.py`).

## Set C: the medals

- The coin (`KIT Coin`) is turned: a gold body and raised rim (`M MedalGold`), with the enamel (`M Enamel <id>`)
  inside. Each symbol is a child of its coin, in the coin's own space (x right, y up, z out of the face).
- Symbols are kit pieces or the kit's shapes as low relief: pucks for stations, flattened rods for track, the kit's
  crate, wagon, magnifier and pin. White, except the gold stars, bolt and moon; the lifebuoy has amber bands and the
  HEAD pin a red eye.
- The badge scenes use the studio's three lights and a copy of its floor that the camera can't see. The camera
  looks 15° down, so an orthographic view would otherwise show the floor and the medal's shadow on it; the hidden
  floor still bounces the same light.
- `locked`: the same coin in pale grey (`#d9dde2` face, `#c4cad1` rim) with a near-white padlock.
