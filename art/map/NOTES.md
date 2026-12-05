# Map sprites: notes

Built in `map.blend` from `build.py` + `parts/` (kit, palette, light and exposure copied from `art/3d`).
Renders are PNG RGBA in `renders/`. Render pixels are 4× CSS pixels: divide every pixel figure by 4 for CSS.

## Camera (one for every sprite)

- Orthographic, **elevation 60°**, **azimuth 0**: it looks straight into the map from the front, so a line that
  runs left to right stays horizontal. A station's top reads as an ellipse 0.866 as tall as wide.
- Scale: **945.45 render px per metre** (the dioramas' station top, 0.11 m, is 104 px). Ortho scale is the
  canvas's longest side divided by that:
  - 192 × 192 (stations, junction): ortho scale **0.20308 m**
  - 192 × 288 (pin): **0.30462 m**
  - 704 × 256 (track preview): **0.74462 m**
- Each camera is aimed at its sprite's anchor point in 3D (a station's top-face centre, the pin's tip), and the
  shift puts that point on its pixel: stations and junction shift 0, 0; pin shift_x 0, **shift_y 0.33333**
  (96 px of 288); track preview shift 0, 0.
- Light, world, exposure and colour management as the dioramas: three area lights (key 80 W, fill 22 W,
  rim 45 W), world 0.12, Cycles, view transform Standard, look None.

## Anchors (pixel from the top-left of the PNG)

| Sprite | Canvas | Anchor | Measured |
|---|---|---|---|
| `stn-<hex>.png` (12) | 192 × 192 | top-face centre **(96, 96)** | top 104 px wide; side about 15 px below the top's front edge; white top centred at (95.9, 96.6); alpha is 0 for 25 px from every edge |
| `jct.png` | 192 × 192 | top-face centre **(96, 96)** | top 136 px wide (white lip included); side about 17 px; alpha is 0 for 9 px from every edge |
| `pin.png` | 192 × 288 | pin tip **(96, 240)** | 145 px from tip to head top (rows 96 to 240), head 104 px wide; no shadow |
| `track-preview.png` | 704 × 256 | midway between the two station tops **(352, 128)** | station top centres at (120, 128) and (584, 128), 464 px (116 CSS px) apart |

## Track bar (from `track-preview.png`, the column halfway between the stations)

The bar is 36 px wide (9 CSS px) and 10 mm tall, rounded like the dioramas' track. Seen from 60°, a
left-to-right bar's top shows 0.87 of its width. Its colours, from the far edge down, in render px:

- **Top face**, about 26 px tall (6.5 CSS px): `#3464bc` in the middle. It runs as a soft gradient from `#5476c0`
  at the far edge to `#215cb9` at the near edge (the base colour is `#0057b8`). A one-colour fill: `#3464bc`.
  A 2 px highlight, `#3a66b9`, runs along the near rounded edge.
- **Side face**, about **4 px** (1 CSS px) below the top: `#1751a6` → `#144a99` → `#183f81`; one colour: `#154c9e`
  (about 85% of the line colour's channel values).
- **Shadow**: black `#000000`, opacity **0.41** right at the foot of the side, easing out (quadratic) to 0 over
  **11 px** (about 2.75 CSS px). No sideways offset; it starts at the bar's foot. A fainter band (opacity up to
  0.14, 6 px) peeks out above the far edge.

## Contact shadow under stations and the junction

A modelled soft shadow, not a light's shadow, so it ends at exactly zero inside the canvas: black, opacity 0.42
at the base outline, easing out to 0 over 13.5 mm (about 13 px across, 11 px down), centred under the piece,
no offset. The same shadow sits under the track in the preview.

## Changes from the brief, and why

- **"Azimuth 0" read as looking straight into the map from the front**, perpendicular to a left-to-right line:
  that is what keeps such a line horizontal in every sprite.
- **The pin is taller than the dioramas' pin** (its head centre 0.19 m up, not 0.11 m) so that, foreshortened by
  the 60° camera, it shows 144 px tall with a 104 px head. Its tip is rounded by 3 mm, and its white eye is turned
  toward the camera so it reads as a circle, not an ellipse.
- **The junction's white lip** is 3 px on the top and also rounds over the top edge, so on slate it draws a thin
  white outline around the top with the dark side below it.
- **Station side about 15 px** rather than 16: the height gives 16 px, and the rounded top edge takes about 1 px.
- **The contact shadow is tight** (13.5 mm, about 3 CSS px) so the junction's shadow still ends 9 px from the edge.
  Stations keep 25 px of clear alpha.
