# Mainline: 3D dioramas that explain Git

Mainline is a browser game that teaches Git as a metro network: commits are stations, branches are coloured lines, HEAD is a red "you are here" marker, GitHub is a shared central station. These dioramas go in the game's new "How Git works" intro (one picture per idea, with a caption the game writes itself) and later in a promo video. They must read as one set: the same kit of pieces, the same scale, the same camera angle and the same light.

## Look

- Clean, toy-like, stylised dioramas, each on its own rounded-square plinth: light warm grey top `#eceef1`, darker side `#5b6670`.
- Soft studio light, gentle contact shadows.
- A 3/4 view from about 35° up with a long lens (about 85 mm), so it feels almost isometric. The same camera angle for all five.
- **Transparent background** (Film › Transparent): the game shows them on white in light mode and on deep slate `#0f1419` in dark mode, so check that they read on both.
- Colours only from the game's palette:
  - main line blue `#0057b8`
  - branch line green `#00a651`
  - HEAD signal red `#e4002b`
  - remote teal `#00a0b0`
  - shared-server magenta `#e4007c`
  - amber `#f39200` for "changed"
  - near-black `#14161a` for small details
  - white stations
- No text, letters, numbers or logos anywhere (the game writes its own captions), and nothing that looks like GitHub's branding.

## Kit (build once, reuse)

- **Station:** a short white cylinder with a thick dark ring, like a metro-map station dot.
- **Track:** a rounded flat bar following the line, in the line's colour.
- **Crate:** a closed cargo crate (a commit's saved snapshot) that sits on a station.
- **File:** a paper sheet with a folded corner and 2–3 grey lines.
- **Flag:** a small flag on a pole in a line's colour (a branch name).
- **HEAD marker:** a red map pin standing on a station, with a softly glowing red ring on the ground around it.

## The five dioramas

Each is its own scene (or collection) with its own named camera.

1. **three-areas.** One long plinth with three zones, left to right:
   - a workbench with three loose paper sheets, one with an amber edge (the working folder);
   - a loading platform where two sheets go into an open crate (the staging area);
   - a station on a blue track holding the closed crate (the commit).

   Floor chevrons point from each zone to the next.
2. **commits.** One blue line with four stations, each with a closed crate on it. The HEAD pin is on the last one.
3. **branch.** A blue line of three stations. A green line curves smoothly out of the second station and has two stations. A blue flag stands at the blue tip and a green flag at the green tip. The HEAD pin is on the green tip.
4. **merge.** The blue and green lines run side by side and join into one bigger junction station, whose ring is half blue, half green. The HEAD pin is there.
5. **remote.**
   - A small plinth on the left (your computer) with a short blue line of three stations.
   - A bigger, raised plinth on the right (the shared server): a simple central-station building with a magenta roof stripe, and its own line of three stations.
   - A teal track ramp joins them. A small wagon carrying a crate goes up to the server (push), and floor chevrons come back down on a second lane (pull).

If time allows, a sixth: **06-network**, a wide hero diorama of a small network (three lines, several stations, the HEAD pin, a wagon on the move) for the promo video's opening shot.

## How to work

- Build it in the live Blender, in steps the person can watch in Myrta's Blender tab: blockout, then shapes, then materials and light, framing what you work on.
- Render each camera at 1600×1000 PNG with alpha to `~/GitLearn/art/3d/renders/`:
  - `01-three-areas.png`
  - `02-commits.png`
  - `03-branch.png`
  - `04-merge.png`
  - `05-remote.png`
  - `06-network.png`, if you make it
- Save the scene as `~/GitLearn/art/3d/mainline-dioramas.blend` so the promo video can reuse it.
- Another Claude session is editing the game's code in `~/GitLearn` at the same time. Write only inside `~/GitLearn/art/3d`, and do not commit or push anything.
- When done, list the files you made and say anything that did not turn out as asked.
