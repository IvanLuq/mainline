# Mayor Hedley: the guide of Mainline

Mainline is a browser game that teaches Git as a metro network: commits are stations, branches are coloured lines, and the red pin is HEAD, "you are here". Its home screen is Mainline City, a 3D town that grows one building per station the player clears. The town needs a mayor, and the game needs a guide: **Mayor Hedley**, head of the town hall, who welcomes the player, shows them around, gives hints, and celebrates each station cleared. ("Hedley" is a quiet pun on HEAD.)

You make the character in 3D and render a set of poses and head portraits. The game shows them as flat pictures (transparent WebP) next to speech bubbles. No 3D library runs in the page.

Build it with the vibia-video-kit plugin's 3d-modeling skill, in the live Blender, so Ivan can watch in Myrta's Blender tab. Work in steps he can follow: blockout (proportions from primitives), then shapes (head, cap, coat, hands, props), then materials and light, then the rig and the poses, then the renders. Frame what you are working on in the viewport as you go.

**Blender is busy until I tell you.** Other sessions are using the live Blender (the promo video, then the town). Until a message from the Myrta session "mainline readiness check" says Blender is free for you, do not connect to Blender or open a file in it. Read, plan and write your scripts meanwhile.

## Style

Use the same toy-diorama language as the six dioramas in ~/GitLearn/art/3d. Look at their renders in ~/GitLearn/assets/3d/*.webp. Reuse what fits from art/3d/parts/common.py and parts/s4_light.py: the palette materials, the studio light and its exposure, the shadow catcher. Copy what you reuse into this folder; never change anything in art/3d.

- Matte, soft, rounded shapes, like a vinyl toy. Bevel everything and avoid sharp creases. Strong, simple silhouettes that still read at 40 px (the smallest head portrait) and at 260 px (a full figure).
- Palette: main-line blue #0057b8, signal red #e4002b, green #00a651, ink #14161a, white #ffffff, light grey #eceef1, slate #5b6670, plus a warm brass/gold for the chain and buttons, and one warm, medium skin tone with soft rosy cheeks.
- **No text, letters, numbers or logos anywhere** (not on the cap badge, the map, the paddle or the medallion).
- It must read on a white page and on deep slate #0f1419. Use a gentle rim light so the dark parts don't sink into slate. Check every pose by compositing it over both and looking.
- Original design. Do not echo any existing mascot or character: no top hat with a moustache, no monocle, and nothing that resembles a known game, film or brand character.

## The character

A friendly, slightly round mayor who is also the network's stationmaster. Chibi proportions: about 2.4 heads tall. A big head, a round pear-shaped body, short arms and legs.

- **Head:** round and a little wider than tall. Simple features that animate well:
  - Dark oval eyes with a small white highlight, and two short eyebrows (separate small capsules, so they can tilt for expressions).
  - A small nose and rosy cheek discs.
  - The mouth is a separate shape per expression: smile, big open smile, small "o", sheepish wavy line.
  - Neat grey-white hair: sideburns and a little tuft at the back, under the cap. No moustache, no beard, no glasses.
- **Cap:** a peaked stationmaster's cap in main-line blue #0057b8, with a red #e4002b band and a short, rounded peak in ink. On the front is a small badge in the game's logo (~/GitLearn/assets/logo/mainline.svg): a red map pin holding a white line that branches, its two stops drawn as white rings, all as geometry with no letters, set in a thin brass rim. The cap is the character's silhouette, so keep it chunky.
- **Coat:** a long, rounded coat in main-line blue, with a white shirt collar showing at the neck and two rows of three brass buttons.
- **Chain of office:** a brass chain draped over the shoulders, with a round brass medallion carrying a big red dot (the HEAD marker, "you are here"). It is the mayor's signature: make it read clearly. (The pin shape is the cap badge, so the medallion stays round.)
- **Lower body:** dark slate trousers, round ink shoes, and white cartoon gloves (mittens with a thumb, plus a pointing variant with the index finger out).
- **Props** (separate objects, shown only in the poses that use them):
  - A signal paddle: a round disc on a short handle, green #00a651 on the face and red on the back.
  - A rolled-out map: a sheet with three coloured lines and white station dots, no text.
  - Big ceremonial scissors with brass handles, and a short red ribbon.

Rig it simply, so it can be posed: an armature with automatic weights, or the parts parented to bones. Use whatever the skill does best; the poses are all that matters.

## Poses: full figure

The full-figure camera:

- One camera for every pose, so the game can swap pictures without the figure jumping. The same lens, distance and height for all of them, the character in the same spot, and the feet always at the same height.
- A 3/4 view, the character turned about 25° to face the **right** of the frame, the camera a little above waist height looking slightly down (about 8°), with a long lens (70–85 mm, or orthographic).
- Frame 800 × 1000 px, transparent. The feet sit on a line 94% down the frame, and every pose fits with a margin (the raised arms of "cheer" included). Pick the scale for the tallest pose and keep it for all of them.
- A soft contact shadow under the feet: a small ellipse that fades to fully transparent well before it reaches any edge. No visible rectangle or edge anywhere in the alpha channel.

The poses, one file each:

| File | Pose | Used when |
|---|---|---|
| `full-wave.png` | Standing, one hand raised waving at the viewer, big smile. | Welcome, first visit |
| `full-point.png` | Leaning slightly, pointing with the index glove up and to the right (toward the right edge, at shoulder height), friendly smile. | The tour, "next stop" on the town |
| `full-explain.png` | Holding the rolled-out map open in front (map tilted toward the viewer), the other hand open, palm up, mouth open mid-sentence. | Level briefs, "How Git works" |
| `full-think.png` | One glove on the chin, the other arm crossed under it, eyes up and to the side, one eyebrow raised, small "o" mouth. | Hints |
| `full-cheer.png` | Both arms up, the green paddle raised high in one hand, big open smile, eyes happy (curved). | A station cleared |
| `full-ribbon.png` | Cutting a red ribbon with the big scissors, proud smile, the ribbon falling in two pieces. | A whole line finished: its landmark opens |
| `full-oops.png` | One glove scratching the back of the head under the cap, sheepish wavy smile, eyebrows tilted up in the middle. | A command Git refused |

## Head portraits

- A second camera at the same 3/4 angle, framing the head and shoulders. The cap's top sits 6% from the frame's top, and the chain's medallion shows at the bottom.
- 384 × 384 px, transparent, no shadow. The game crops these into a circle, so keep the face in the central 80%.

| File | Expression |
|---|---|
| `head-smile.png` | Friendly closed smile. The default voice of the guide. |
| `head-think.png` | Eyes up and to the side, one eyebrow raised, small "o". |
| `head-oops.png` | Eyebrows tilted up in the middle, sheepish wavy smile. |
| `head-cheer.png` | Happy curved eyes, big open smile. |

## Render

- Cycles at the dioramas' quality, with the same exposure and colour management, transparent film, PNG RGBA.
- Write the renders to `~/GitLearn/art/mayor/renders/`, with exactly the file names above.
- Make a check sheet for yourself: every picture over white and over #0f1419, side by side. Look at it, and fix anything that sinks into the slate or shows an edge.

## Deliverables (write only inside ~/GitLearn/art/mayor)

- `mayor.blend` (saved), and the scripts that rebuild it from scratch in steps (`build.py` plus `parts/…`, like art/3d). The renders aren't kept in git.
- `renders/` with the 7 full figures and 4 heads.
- A short `NOTES.md`: the measurements, the camera settings, and how to add a new pose later.

Don't commit anything. When you finish, report the paths and anything you changed from this brief, and why.
