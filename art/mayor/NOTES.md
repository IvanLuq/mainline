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
| `s6_poses` | every pose and expression keyed on its own frame, with a marker |
| `s7_render` | `renders/full-*.png`, `renders/head-*.png` |
| `s8_save` | `mayor.blend` |

- **Live Blender** (MCP, safe mode): send `common.py` followed by one step per call, in order. `show()` frames the step's work from the cameras' angle, in Material Preview with the scene's light, with the 3D cursor hidden.
- **Headless**: run `blender -b --python build.py -- --render --save`. Both modes run the same text.
- **Check sheet**: `python3 checksheet.py` writes `renders/check-sheet.png`, with every picture over white and over #0f1419. It also prints the edge alpha and the figure's box for each picture.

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

Each pose is a frame on the timeline, named by a marker:

| Scene | Frames | Markers |
|---|---|---|
| `Mayor Hedley` | 1–7 | wave, point, explain, think, cheer, ribbon, oops |
| `Mayor Hedley head` | 11–14 | smile, think, oops, cheer |

Go to a frame to see its pose. The bones, the face parts and the props carry constant keys. Gloves, mouths, eyes and props are switched by keyed visibility.

**Rendering a frame from a script**: call `goto(frame)` (in `common.py`), which sets every scene to that frame. A render reads the pose data that the open scene last evaluated, so the two scenes must agree.

## Adding a pose

1. In `parts/s6_poses.py`, add `('name', {...})` to `POSES`. It gets the next frame and a marker. Each entry gives:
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
2. Run step 6 again (live: `common.py` + `s6_poses.py`; headless: `build.py`). It rekeys every pose and prints each one's left, right, top and bottom in the frame. Keep left, right and top inside 0.04–0.96.
3. Render the new pose. Live: `s7_render.py` with `ONLY = ['full-name']`. Headless: `build.py -- --render`.
4. Run `python3 checksheet.py` and look at the sheet.
5. Before the game can use the picture, `tools/mayor.py` must list the new name.

To add a portrait expression, add its face to `FACES` and its name to `HEADS`.

## Changes from the brief, and why

- **Logo on the cap badge**: the brief's style list says "no logos", but its update asks for the game's own logo as the badge. The update wins. It is the logo's shapes only, with no letters.
- **The contact shadow is painted, not a shadow catcher.** A catcher would take the key light's real shadow, which falls behind him and changes with every pose (the raised arms, the paddle, the map). The painted ellipse stays the same in all seven pictures, so they swap without the ground jumping. It also fades to alpha 0 well inside the frame.
- **Camera height**: the camera looks 8° down at a point a little above the waist (z 0.30). On that ray, 1.62 m away, the lens sits at z 0.53, level with the cap. A camera at waist height, looking down 8°, would aim below the floor and push the figure to the top of the frame.
- **The figure stands 46% across, not centred**: he faces right, and the point, explain and ribbon poses reach toward the right edge. That leaves those arms 5% from it.
- **Proportions**: 2.3 heads to the crown, 2.6 counting the cap. The brief's "about 2.4" sits between the two.
- **Think**: the far glove is a fist propping the chin, so the face stays clear; an open glove there covered the mouth. The near arm crosses under it, but the chibi arms are too short for that hand to reach the other elbow.
- **Ribbon**: two short pieces of red ribbon fall from the gap between the blades, twisting as they fall. The blades point 42° above level, so the pose stays inside the frame.
