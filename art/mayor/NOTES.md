# Mayor Hedley: notes

The mayor is built from nothing by scripts, in steps (like `art/3d`):

| Step | Makes |
|---|---|
| `parts/common.py` | measures, palette, cameras, and the helpers every step uses |
| `s1_blockout` | clears the file, makes scene `Mayor Hedley`, collection `Hedley`, the named materials in clay, the mayor as plain volumes |
| `s2_head` | head, ears, nose, eyes (open, and happy arcs), eyebrows, one mouth per expression, hair, cap, peak, the logo badge |
| `s2_body` | coat, collar, buttons, chain and round medallion, sleeves, legs, shoes |
| `s2_hands` | gloves: open mitten, pointing hand, gripping fist, for each hand |
| `s2_props` | paddle, map, scissors, ribbon |
| `s3_materials` | palette on matte vinyl, skin with rosy cheeks, brass, steel, the contact shadow |
| `s4_light` | the dioramas' studio plus a second rim light, world, hidden bounce floor, shadow, both cameras, Cycles settings, scene `Mayor Hedley head` |
| `s5_rig` | armature `Rig`; rigid parts parented to bones; sleeves skinned |
| `s5b_anim_parts` | the parts that move in the loops: `Scissors B` (the lower half of the scissors), `Eye glints` (the eyes' highlights), the ribbon's two flutter shape keys, the talking mouth on its own frame, the head and arms keeping their size as the body breathes, the shadow's base size |
| `s6_poses` | every pose and expression keyed as a still on the first frame of its loop, with a marker |
| `s9_anim` | every frame of every loop, keyed (the game's loops only blink: `MOVES = False`) |
| `s7_render` | `renders/full-*.png`, `renders/head-*.png` (each loop's frame 1) |
| `s10_anim_render` | `renders/anim/full-<pose>/0001.png … 0006.png` and `renders/anim/head-<expression>/0001.png … 0006.png` (the still and the blink; `FRAMES = None` renders all 48 frames, for `MOVES = True`) |
| `s8_save` | `mayor.blend` |

`parts/posing.py` holds the poses, the faces, the timeline's layout and the code that puts a pose on the rig; steps 6 and 9 run after it.

- **Live Blender** (MCP, safe mode): send `common.py` followed by one step per call, in order. `show()` frames the step's work from the cameras' angle, in Material Preview with the scene's light, with the 3D cursor hidden.
  - From step 5b on, the first part of `common.py` (down to the line `# ==== modelling ====`) is enough. Steps 6 and 9 also need `parts/posing.py` between that and the step.
  - Step 9 plays each loop in the camera view when it is keyed (`watch()` in `common.py`). Set `ONLY = ['full-wave']` in `s9_anim.py` to key one loop per call; `s10_anim_render.py` takes `ONLY` and `FRAMES` the same way.
- **Headless**: run `blender -b --python build.py -- --render --anim --save`. Both modes run the same text.
- **Old renders**: `renders/anim-moving/<tag>/0001.png … 0048.png` are the 48-frame loops with every move (`MOVES = True`), kept from before the loops became blink-only.
- **Check sheet**: `python3 checksheet.py` writes `renders/check-sheet.png`, with every picture over white and over #0f1419. It also prints the edge alpha and the figure's box for each picture.
- **Loop check**: `python3 animcheck.py [tag …]` checks the loops (see Loops below) and writes `renders/anim-check/<tag>.png`.

## Measures (metres; Z up, the mayor faces −Y, his left is +X, feet on z = 0)

- **Height**: 0.571 m to the cap top. The head is 0.24 wide and 0.22 tall (chin 0.28, crown 0.50). That makes the figure 2.3 heads to the crown, or 2.6 heads counting the cap.
- **Head**: centre (0, 0, 0.392), radii 0.120 / 0.108 / 0.110.
  - Eyes at x ±0.044, z 0.376. Brows at z 0.409. Cheeks at x ±0.071, z 0.351. Nose at z 0.358, mouth at z 0.332.
- **Cap**: z 0.42–0.57, tipped back 5°. The red band ends at z 0.4745 before the tilt. The peak is tipped 12° down.
  - Badge: the game's logo (`assets/logo/mainline.svg`) as geometry, 0.046 tall, its middle at z 0.505 on the cap's front (before the tilt), bent to the crown.
  - It has a red pin (prism 2 mm), a white branching line (tubes, flattened) and two white ring stops (tori), all in a brass rim 1.6 mm wide.
  - Logo units map to metres at 0.046/60. The pin is an arc round (32, 25.5) r 23.5 with curved sides to the tip (32, 62).
- **Coat**: a pear lathe, widest at r 0.119, z 0.135, and 0.92 as deep as it is wide.
  - Buttons at x ±0.040, z 0.118 / 0.150 / 0.182.
  - Round medallion: brass disc r 0.0255, 4.6 mm thick, centred at z 0.170 on the coat's front.
  - A big domed red dot (r 0.0158) on the disc, and a brass ring at its top where the chain holds it.
- **Arms**: shoulders at (±0.095, −0.006, 0.243). Upper arm 0.072, forearm 0.068, hand bone 0.05. At rest they hang 40° out.
- **Pivots**: body at z 0.10, neck at z 0.288. Feet at x ±0.046.
- **Palette**: the game's colours (blue #0057b8, red #e4002b, green #00a651, ink #14161a, white, grey #eceef1, slate #5b6670), plus:
  - brass #d6a23c (metallic 0.85, roughness 0.3)
  - steel #d3d8de
  - skin #cf9064, with cheeks #e8736b
  - mouth #4c1a22, tongue #e8686b, amber #f39200 (map line)

## Cameras

Both cameras use the same angle.

- **Angle**: turned 25° so the mayor faces the frame's right, looking 8° down, lens 85 mm on a 36 mm sensor.
- **`Camera full`** (800 × 1000):
  - Aims at (0, 0, 0.30), a little above the waist, from 1.62 m: location (−0.678, −1.454, 0.526), rotation (82°, 0°, −25°).
  - Shift x 0.0393, shift y 0.013. These put the ground point between the feet 94% down and 46% across.
  - The mayor sits a little left of centre, leaving room on the side he faces.
  - Every pose stays inside a 4% margin at the sides and the top. The tallest reach is cheer's paddle, 10% from the top. The toes, nearer the camera, reach 96.4% down.
- **`Camera head`** (384 × 384): aims at (0, 0, 0.40) from 1.18 m. Shift y puts the cap top 6% from the top, and shift x centres the head.
- **Contact shadow**: three soft painted discs, seen only by the camera (no shadow catcher). The shadow is linked only into the full scene, so the portraits have none.
  - One wide ellipse 0.35 × 0.25 m under both feet (strength 0.6), and one under each shoe (0.62). The strength is the object colour's alpha.
  - They fade by a smoothstep from the middle to nothing at the rim, raised to the power 1.2 (the `Shadow` material).
  - Beside the shoes this gives alpha 50–130, about the dioramas' shadows (alpha 50–60 under their slabs). The picture's edges stay at alpha 0.
- **Light**: the dioramas' key, fill and rim, with the same power, size and distance, turned to this camera, plus `Rim 2` behind on the left. The world, the Standard view transform, Cycles at 160 samples with GPU denoising, the transparent film and PNG RGBA 8 all match the dioramas.

## Poses

Each pose's still is the first frame of its loop, named by a marker:

| Scene | Frames | Markers |
|---|---|---|
| `Mayor Hedley` | 101, 201, 301 … 701 (pose *i* from 0 starts on 100 (*i* + 1) + 1) | wave, point, explain, think, cheer, ribbon, oops |
| `Mayor Hedley head` | 1101, 1201, 1301, 1401 | smile, think, oops, cheer |

Go to a marker to see its pose. Each loop runs on from there (101–148 is the wave). The bones, the face parts, the props, the shadow and the ribbon's shape keys carry a key on every frame, all held constant. Gloves, mouths, eyes, highlights and props are switched by keyed visibility.

**Rendering a frame from a script**: call `goto(frame)` (in `common.py`), which sets every scene to that frame. A render reads the pose data that the open scene last evaluated, so the two scenes must agree.

## Adding a pose

1. In `parts/posing.py`, add `('name', {...})` to `POSES` and its length to `LOOP`. It gets the next hundred on the timeline and a marker. Each entry gives:
   - `lean` and `head`: degrees about x (nod forward), y (tip toward his left) and z (turn toward his left).
   - For each arm `L` / `R`:
     - `w`: the wrist position.
     - `pole`: where the elbow bends.
     - `f`: the direction of the fingers.
     - `p`: the direction of the palm.
     - `glove`: `open`, `point` or `grip`.
     - `'rel': 'head'`: measure these on the turned head (for hands at the face).
   - Leave an arm out to keep it relaxed.
   - `face`:
     - `mouth`: `smile`, `grin`, `talk`, `o` or `wavy`.
     - `eyes`: `open` or `happy`.
     - `gaze`: (sideways, up).
     - `brows`: ((rise, tilt) right, then left). A positive tilt lifts the inner end.
   - `props`: (name, hand, rough handle direction, prop axis, where that axis points).
2. Run step 6 again (live: the first part of `common.py` + `posing.py` + `s6_poses.py`; headless: `build.py`). It rekeys every still, clears the loops, and prints each still's left, right, top and bottom in the frame. Keep left, right and top inside 0.04–0.96. Then run step 9 again, so every loop is keyed afresh (give the new pose its moves in `motion()` first: see Loops).
3. Render the new pose. Live: `s7_render.py` with `ONLY = ['full-name']`, then `s10_anim_render.py` with the same `ONLY`. Headless: `build.py -- --render --anim`.
4. Run `python3 checksheet.py` and `python3 animcheck.py full-name`, and look at the sheets.
5. Before the game can use the picture, `tools/mayor.py` must list the new name.

To add a portrait expression, add its face to `FACES`, its name to `HEADS` and its length to `HEAD_LOOP`.

## Loops

**The game's loops only blink** (`MOVES = False` in `parts/s9_anim.py`, since 6 December 2026: Ivan found the moves too busy, "it should be just closing and opening his eyes"). He holds his pose perfectly still: no breathing, tilt, nod, hop or pose moves.

- Each loop is still keyed over 48 frames at 24 fps, but only its first six frames are rendered, into `renders/anim/<tag>/0001.png … 0006.png`: full figures at 800 × 1000 and portraits at 384 × 384, with the stills' cameras, light, exposure, contact shadow and Cycles settings.
- **0001 is the still**, **0002–0006 are the blink** (the eyes 55%, 15%, 10%, 45% and 85% open; the happy eyes of cheer, ribbon and the cheer portrait squeeze instead), and frames 0007–0048 are the still again, so they are not rendered (`FRAMES = [1, 2, 3, 4, 5, 6]` in `s10_anim_render.py`).
- Only the eyes change: `python3 animcheck.py` prints the box of every pixel that differs from 0001, and the largest difference outside it.
- `tools/mayor.py` turns each one into `assets/mayor/<tag>-loop.webp`: it holds the still a few seconds between blinks, with a double blink now and then, and each loop starts its first hold at a different length.

**With every move** (`MOVES = True`), every pose and portrait moves in a seamless loop of 48 frames at 24 fps (2 s), rendered in full (`FRAMES = None`) into `renders/anim/<tag>/0001.png … 0048.png`. `tools/mayor.py` plays a 48-frame loop on twos by default (every other frame, 12 fps). The rest of this section describes those loops; the old renders are in `renders/anim-moving/`.

- **Frame 0001 is the still.** Every move in `motion()` (`parts/s9_anim.py`) is nothing at the loop's start and comes back to nothing at its end, so the frame after 0048 is 0001 again; it is not rendered twice. Step 9 prints each loop's seam (the largest difference between the pose one frame past the end and the first frame; 0 for every loop) and where the mayor reaches over all its frames.
- **Every loop**: breathing (once per loop the body swells 1.8% across and front to back and 0.6% in height, about the body bone's root at z 0.10, and rises 1.5 mm; the head and arms ride along without growing), one blink over five frames, and the head tipping ±2° to his left and right once (oops tilts its own way instead).
- **Blinks**: the open eyes close onto their middle; their highlights go out while they are more than half shut. The happy (closed) eyes of cheer and ribbon squeeze a little instead.
- **Per pose**:

| Loop | Moves |
|---|---|
| wave | the forearm and hand swing about the elbow three times, further toward his head than out; the body sways 1.2° |
| point | leans 1.2° in toward where he points and back, one 6° nod, the brows lift once |
| explain | the mouth opens and shuts six times; the open hand rises and turns twice; the map sways ±3.5° in its fist; small nods |
| think | the eyes glance across and back, the raised brow lifts higher, the fist taps the chin twice |
| cheer | both arms pump twice; the paddle waves 4 times, more toward his head than out; on each pump a 1.8 cm hop with the feet back on the line, and at the top the shadow shrinks to 73% of its size and 64% of its strength |
| ribbon | each blade opens 5° wider, they snip shut, hold, and open again; the two ribbon pieces flutter in a wave running down to their ends and settle by the end; the head dips |
| oops | the glove scratches under the cap five times; the head tilts 4° sheepishly and nods 2°, and the brows tilt up 4° more |
| head-smile, head-oops | breathing, the tilt and a blink |
| head-think | as above, and the eyes glance across and back |
| head-cheer | as above, and the head bobs twice |

- **How the moves are made**: breathing scales the body bone; the hop lifts the `Rig` object; the arms are placed by their wrists through `arm()` in `posing.py` (`dw` moves the wrist, `fore` turns the forearm about the elbow, `hand` turns the hand about the wrist); props turn about their own origin (`props`, the scissors' halves about the screw); the face uses `gaze`, `blink`, `brows` and `jaw`; the ribbon's flutter is two shape keys a quarter-wave apart, driven round a circle that shrinks to nothing.
- **No shimmer**: a fixed seed (0, not animated), 160 samples with adaptive sampling and the OpenImageDenoise denoiser, persistent data. Over each loop, the shoes and the ground beside them change by at most a few 255ths from frame to frame.
- **Rendering**: live, `s10_anim_render.py` after the first part of `common.py`. With persistent data a full frame takes about 2.5 s on this Mac, so all eleven moving loops take about 15 minutes (the blink loops, six frames each, about 2).
- **Checking**: `python3 animcheck.py` prints, for each loop:
  - the seam, against the median step between frames (about 1: the wrap is as smooth as the rest)
  - the difference between frame 0001 and the still (0: the same picture)
  - shimmer (the shoes' band for full figures, a second difference for portraits)
  - the edge alpha and the figure's box over all frames
  - for a blink loop (12 frames or fewer), the box of what differs from 0001 by more than 3/255 (patches at least 3 px across), each frame's own box, and outside it how many lone pixels change and by how much (the brass reflects the face, so a few of its pixels change by a few 255ths while the eyes are shut)
  
  It also writes a strip of frames 1, 7 … 43, 48 and 1 again (a blink loop: every frame and 1 again), over white and over #0f1419, and for a blink loop `<tag>-eyes.png`, the change box of every frame, 320 px wide.
- **Adding or changing a loop**: give the pose a branch in `motion()` (keep every offset at nothing for u = 0 and u = 1), set its length in `LOOP` or `HEAD_LOOP` (a loop must fit in its hundred frames), run step 9 with `ONLY = ['full-name']`, watch it in the viewport, then render it with step 10 and check it.

## Changes from the brief, and why

- **Logo on the cap badge**: the brief's style list says "no logos", but its update asks for the game's own logo as the badge. The update wins. It is the logo's shapes only, with no letters.
- **The contact shadow is painted, not a shadow catcher.** A catcher would take the key light's real shadow, which falls behind him and changes with every pose (the raised arms, the paddle, the map). The painted ellipse stays the same in all seven pictures, so they swap without the ground jumping. It also fades to alpha 0 well inside the frame.
- **Camera height**: the camera looks 8° down at a point a little above the waist (z 0.30). On that ray, 1.62 m away, the lens sits at z 0.53, level with the cap. A camera at waist height, looking down 8°, would aim below the floor and push the figure to the top of the frame.
- **The figure stands 46% across, not centred**: he faces right, and the point, explain and ribbon poses reach toward the right edge. That leaves those arms 5% from it.
- **Proportions**: 2.3 heads to the crown, 2.6 counting the cap. The brief's "about 2.4" sits between the two.
- **Think**: the far glove is a fist propping the chin, so the face stays clear; an open glove there covered the mouth. The near arm crosses under it, but the chibi arms are too short for that hand to reach the other elbow.
- **Ribbon**: two short pieces of red ribbon fall from the gap between the blades, twisting as they fall. The blades point 42° above level, so the pose stays inside the frame.

### The loops

- **Every loop is 48 frames** (2 s). None felt rushed, so none uses 72.
- **Happy eyes don't blink.** Cheer, ribbon and the cheer portrait already have their eyes shut in arcs, so their blink is a small squeeze of the arcs.
- **Two parts were split for the motion**: the scissors into two halves that turn about the screw, and the eyes' white highlights into `Eye glints`. A squashed highlight left a white sliver in the shut eye, so the highlights go out while the eyes are more than half shut.
- **The wave and the paddle swing further toward his head than out**: the forearm turns 15° one way and 9° the other about the elbow (the hand 9° and 5.4° more), and the paddle 12° and 4° at the wrist. A swing as wide on both sides took the glove within 3% of the left edge and the paddle within 1%.
- **The snip opens only 5° wider** before it shuts, so the blades stay inside the right margin (95.5%).
- **The portraits' cap** comes up to 5.4% from the top (cheer, bobbing, 4.7%) at the top of a breath, against 6% in the still.
- **Frame 0001 of each loop was rendered after splitting the parts**, so it differed from the first stills by a few 255ths of noise. The stills were rendered again from frame 1, so each still is its loop's first frame (they agree to 1/255, the GPU's rounding between two renders of the same frame).
