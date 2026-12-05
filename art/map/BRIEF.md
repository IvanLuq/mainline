# Map pieces in 3D: stations, junctions and the HEAD pin

Mainline is a browser game that teaches Git as a metro network. Its play screen draws the player's repository as a map: commits are **stations**, branches are coloured **lines**, a merge is a **junction** (a station with two parents), and HEAD is the red **pin**, "you are here". The map is SVG, drawn from the repository on every command. Today its stations are flat circles. They should look like the toy pieces of the game's 3D pictures (the dioramas in `~/GitLearn/art/3d`, rendered in `~/GitLearn/assets/3d/*.webp`), so the map and those pictures read as one world.

No 3D library runs in the page. You make the pieces in Blender and render each one as a small sprite (transparent PNG). The game places a sprite on every station point of its SVG map and draws the tracks between them itself, as raised bars.

Build it with the vibia-video-kit plugin's 3d-modeling skill, in the live Blender, so Ivan can watch in Myrta's Blender tab. Work in steps he can follow: the pieces in clay, then shapes, then materials and light, then the camera and the renders. Frame what you are working on in the viewport.

## Reuse the dioramas' kit

Start from the kit in `~/GitLearn/art/3d` (`parts/common.py`, `s2_shapes.py`, `s3_materials.py`, `s4_light.py`, `KIT Station`, the HEAD pin): the same rounded, matte vinyl-toy look, the same palette materials, the same studio light, exposure and colour management. Copy what you reuse into `~/GitLearn/art/map`; never change anything in `art/3d`.

## The camera: one for every sprite

The map is drawn from straight in front, so a line that runs left to right must stay horizontal in every sprite.

- **Orthographic.** Azimuth 0: the camera looks straight ahead along the track's direction of travel, not from the side or 3/4.
- **Elevation 60°** above the ground: steep enough that a station's top reads as a near-circle (an ellipse about 0.87 as tall as wide), low enough that its side shows.
- **Scale:** 4 render pixels for every CSS pixel the game will show (the game shows each sprite at a quarter of its size, so it stays sharp on high-density screens).
- The camera is **aimed at the station's top-face centre**. That point must land on the exact pixel given below for each sprite, because the game puts that pixel on the station's point in the map. Use the camera's shift to place it, the same for every sprite of a kind.

## The pieces

All matte, softly bevelled, no sharp creases, and no text, letters or logos.

### Station: `stn-<hex>.png`, 12 colours

A short cylinder, like a metro station dot made solid: a **white top face** with a **thick ring in the line's colour** around its edge, and the **side in the same line colour**. Same proportions as the dioramas' station, but the ring and side take the line colour instead of the dark ring, so a station tells which line it is on.

- Canvas **192 × 192 px**. Top-face centre at pixel **(96, 96)**.
- Top face **104 px** across (26 CSS px). The side shows about **16 px** below the top face. The coloured ring is about a fifth of the radius.
- One file per colour, named by its hex in lowercase:
  - `0057b8`: the main line blue.
  - `00a651`, `8e3fa8`, `f39200`, `00a0b0`, `e4007c`, `7a5c3e`, `6d8a00`, `c8102e`, `3d5afe`: the branch palette.
  - `5b6670`: slate, for an unnamed line.
  - `9aa3ad`: grey, for an unreachable "ghost" station. The game also fades this one.
- A soft contact shadow under the station, fading to fully transparent at least 8 px before any edge of the canvas.

### Junction: `jct.png`

The interchange: where two lines meet after a merge. It's the dioramas' station: a **white top** with a **thick near-black `#14161a` ring and side**, a little bigger than a station. Add a thin white lip just outside the dark ring, so the dark side doesn't sink into a slate `#0f1419` page.

- Canvas **192 × 192 px**. Top-face centre at **(96, 96)**. Top face **136 px** across (34 CSS px), the side about 18 px. The same soft contact shadow.

### HEAD pin: `pin.png`

The dioramas' red `#e4002b` map pin with its white eye, standing upright. The red, softly glowing ring on the ground is not part of it: the game draws and animates that ring itself.

- Canvas **192 × 288 px**. The **tip of the pin** at pixel **(96, 240)**: the game puts it on the station's top-face centre, so the pin stands on the station.
- The pin is **144 px** tall (36 CSS px), its head about 104 px across. No shadow.

### Track preview: `track-preview.png` (for matching, not used in the game)

The game draws the tracks itself in SVG, as raised bars: a top face in the line colour with a darker side face showing below it. To make them match the sprites, render a straight `#0057b8` track bar about 9 CSS px wide (36 px), running left to right between two `0057b8` stations 116 CSS px apart, with the same camera, light and scale. Then write down in `NOTES.md`:

- the top face's colour as rendered;
- the side face's colour and how many pixels of it show;
- the shadow's colour, softness and offset.

## Check before you finish

- Make a check sheet for yourself: every sprite over white `#ffffff`, over `#f6f7f9` and over slate `#0f1419`, side by side.
- Then make a mock of the map: four stations on one blue track with the pin on the last one, and a green branch with a junction where it rejoins. Composite your own sprites at their anchor pixels, scaled down to 1/4, on `#0f1419` and on `#f6f7f9`.
- Look at both: nothing sinks into the slate, nothing shows an edge in the alpha, and the anchors line up (each station top-centred on its point, the pin's tip on its station).

## Deliverables (write only inside `~/GitLearn/art/map`)

- `map.blend` (saved), and the scripts that rebuild it from scratch in steps (`build.py` plus `parts/…`, like `art/3d`).
- `renders/`: the 12 stations, `jct.png`, `pin.png` and `track-preview.png`, PNG RGBA. Renders are not kept in git.
- A short `NOTES.md`: the camera (elevation, ortho scale, shift), each sprite's anchor pixel, and the track colours and measurements.

Don't commit anything. When you finish, report the paths and anything you changed from this brief, and why.
