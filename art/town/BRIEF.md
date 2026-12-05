# Mainline City: the town on the game's home screen

Mainline is a browser game that teaches Git as a metro network (commits are stations, branches are lines, the red pin is HEAD, "you are here"). Its home screen gets a 3D town that is built as the player advances: an empty town with its metro lines at the start, and one new building for every station (level) cleared. The game assembles the town in the page from pictures you render here, so the pictures must line up exactly. No 3D library runs in the page.

Build it with the vibia-video-kit plugin's 3d-modeling skill, in the live Blender, so Ivan can watch in Myrta's Blender tab: blockout first (plinth, districts, tracks, lots), then the shapes (the building kit), then materials and light, then the renders. Frame what you are working on in the viewport as you go.

**Blender is busy until I tell you.** Another session (the promo video) is using the live Blender right now. Until a message from the Myrta session "mainline readiness check" says Blender is free, do not connect to Blender or open a file in it: read, plan and write your scripts meanwhile.

## Style

The same toy-diorama language as the six dioramas in ~/GitLearn/art/3d (look at its renders, and reuse what fits from parts/common.py and parts/s4_light.py: measures, the kit of stations, crates, flags and the HEAD pin, the palette materials, the studio light and its exposure, the shadow catcher). Copy what you reuse into this folder; never change anything in art/3d.

- Matte, rounded, chunky shapes that read at small size: each building shows at about 60 to 120 px wide on a laptop screen. Strong silhouettes, no fine detail that turns to noise.
- Bodies in the neutral whites and greys (#eceef1, #d6dadf, #5b6670); each building's accent (roof, awnings, window frames) in its line's colour, so a district reads as its line at a glance.
- Palette only: ink #14161a, signal red #e4002b (HEAD only), line colours: Snapshots #0057b8, Branches #00a651, Rewriting history #8e3fa8, Undo & rescue #f39200, Pro toolkit #7a5c3e, Remotes #00a0b0, GitHub collaboration #e4007c. Water, if any, a calm teal-grey; trees a muted green.
- No text, letters, numbers, logos or signs anywhere. Nothing that imitates GitHub (no cat, no octopus, no its-logo shapes).
- It must read on a white page and on deep slate #0f1419 (transparent background).

## The town

One plinth, a rounded square slab like the dioramas' (top #eceef1, sides #5b6670), a little wider than deep. On it, seven districts, one per line, each with its line's track in its colour running past its stations in order (1, 2, 3…), and a building lot beside every station. Progress runs from front to back: the first lines sit nearest the camera, the advanced ones further back, and buildings grow taller with the districts, so the skyline rises as the player advances.

- A low **Central Station** hub in the middle where the lines meet (part of the base).
- **Snapshots** (front, 9 lots): the old town. Small one- or two-floor houses and shops, gabled roofs in blue: a photo studio, an archive, a post office…
- **Branches** (front, 8 lots): the garden district. Greenhouses, pavilions, trees around them, a small rail yard where the green track forks.
- **Rewriting history** (middle, 6 lots): workshops and a print shop with purple roofs.
- **Undo & rescue** (middle, 5 lots): a fire station, a rescue tower, a lost-and-found depot, orange accents.
- **Pro toolkit** (middle-back, 3 lots): a library, an observatory dome, a tool works, brown accents.
- **Remotes** (back, 7 lots): a harbour along water at the back edge of the plinth: warehouses, a ferry terminal, dock cranes, teal accents.
- **GitHub collaboration** (back, 9 lots): downtown, the tallest buildings: offices, a meeting hall, a town hall; its last lot (G9, the final challenge) is the biggest building of the town, a stadium or a tower. Magenta accents (like the roof stripe of the server building in the 05-remote diorama).
- One **landmark** per district, on a lot of its own (not one of the 47), shown when the whole line is cleared: for example a clock tower (Rewriting), a lighthouse (Undo), a big greenhouse (Branches), a cargo ship at the pier (Remotes), a grand station hall (GitHub)… your call, one per line, clearly bigger than the district's buildings.

Every building is different (footprint, height, roof, details); a parametric kit per district is fine. Each building carries its own small extras (a tree, a bench, a lamp) on its own lot.

**The base must stay low.** The game draws the buildings over the base picture, so anything on the base that stands in front of a lot would be painted over. Keep the base flat: tracks, platforms, roads, water, lot slabs, nothing taller than a station platform, except along the back edge where nothing can stand behind it. Trees belong to the buildings' lots, not to the base.

## The stations, in order, per line

## Snapshots (basics, #0057b8, 9)
- S1 init: Open the line
- S2 identity: Tell Git who you are
- S3 stage: Board the platform
- S4 first-commit: First departure
- S5 diff: Spot the difference
- S6 restore: Wrong platform
- S7 ignore: No ticket, no ride
- S8 history: Read the timetable
- S9 mv-rm: Rename the stops
## Branches (branches, #00a651, 8)
- B1 branch: A new line
- B2 branch-commit: Two tracks
- B3 ff-merge: Straight through
- B4 three-way: The junction
- B5 conflict: Signal failure
- B6 branch-cleanup: Depot clean-up
- B7 detached: Off the map
- B8 relative: Counting stations
## Rewriting history (rewrite, #8e3fa8, 6)
- R1 amend: Fix the last stop
- R2 rebase: Re-route the line
- R3 rebase-conflict: Re-route around a jam
- R4 squash: Tidy timetable
- R5 drop: Skip a station
- R6 cherry-pick: Borrow one carriage
## Undo & rescue (undo, #f39200, 5)
- U1 reset-soft: Back up, keep the cargo
- U2 reset-hard: Scrap the experiment
- U3 revert: Undo in public
- U4 stash: Park it on a siding
- U5 reflog: Lost and found
## Pro toolkit (pro, #7a5c3e, 3)
- P1 bisect: Binary search for a bug
- P2 blame: Who changed this line?
- P3 alias-tag: Shortcuts and milestones
## Remotes (remote, #00a0b0, 7)
- O1 clone: Copy the network
- O2 push: Send it to origin
- O3 fetch-pull: Check the arrivals board
- O4 rejected: Platform occupied
- O5 upstream: Publish a new line
- O6 remote-add: Connect an existing project
- O7 force-lease: Force, carefully
## GitHub collaboration (github, #e4007c, 9)
- G1 issue: Report a fault
- G2 pull-request: Your first pull request
- G3 review: Code review
- G4 strategies: Three ways to join
- G5 ci-fail: Red signal
- G6 fork: Contribute to open source
- G7 sync-fork: Keep your fork fresh
- G8 release: Opening day
- G9 rush-hour: Rush hour [final challenge]

## Camera

The dioramas' angle (35° up, 30° to the right of front, 85 mm), framed so the whole plinth fits a 2400×1500 frame with a margin. Leave the top-left corner of the frame empty (about 40% of the width and 25% of the height): the page puts its title there.

## What to render (all 2400×1500 PNG with transparency, Cycles, the same camera, into ~/GitLearn/art/town/renders/)

- base.png: the town with no buildings, no landmarks, no crane, no pin: the plinth, the tracks and stations of all seven lines, roads, water, the Central Station, and the 47 lots plus 7 landmark lots as empty slabs.
- b-<level id>.png, one per station (47 files, e.g. b-init.png, b-rush-hour.png): only that building with its lot's extras and its own shadow on the ground (shadow catcher), everything else hidden, so the picture is transparent except for that building and its shadow. Same camera, same frame: do not crop.
- l-<line id>.png, one per line (7 files: l-basics.png, l-branches.png, l-rewrite.png, l-undo.png, l-pro.png, l-remote.png, l-github.png): the landmark alone, the same way.
- crane.png: a small construction site (scaffold and a crane, red-and-white or ink-and-white, no text) standing on the lot of S1 (init), alone, the same way.
- pin.png: the red HEAD pin with its glowing ring, standing on the lot of S1 (init), alone, the same way.

Sprites can use fewer samples than the base (denoise on); keep the exposure identical.

## layout.json (in ~/GitLearn/art/town/)

The screen position of every lot, from the same camera (bpy_extras.object_utils.world_to_camera_view; pixel x = u × 2400, y = (1 − v) × 1500, origin top-left):

    {
      "size": [2400, 1500],
      "lots": { "<level id>": { "line": "<line id>", "anchor": [x, y], "depth": d }, … all 47 },
      "landmarks": { "<line id>": { "anchor": [x, y], "depth": d }, … all 7 },
      "crane": { "lot": "init", "anchor": [x, y] },
      "pin": { "lot": "init", "anchor": [x, y] }
    }

anchor: the centre of the lot at ground level; depth: the distance from the camera to that point (the game draws far to near).

## Files

Write only inside ~/GitLearn/art/town: mainline-town.blend, build.py and parts/ (step scripts that rebuild the town from nothing, as in art/3d), renders/ and layout.json. Don't commit. When done, say what you made and where you had to choose.
