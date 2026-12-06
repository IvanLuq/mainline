# How the art was made

Every picture in the game is a render from Blender, made by scripts that build each scene from nothing. Nothing is drawn by hand, so any picture can be changed and rendered again.

| Folder | What it makes | Goes to | Converted by |
|---|---|---|---|
| `3d/` | The dioramas (the primer, the chapter intros, the Field guide cards), their four-second loops, and the badge medals | `assets/3d/`, `assets/badges/` | `tools/art3d.py` |
| `town/` | Mainline City on the home screen: the base, a building per station, a landmark per line, the crane and the pin | `assets/town/`, `js/town-data.js` | `tools/town.py` |
| `map/` | The play screen's map pieces: a station per line colour, the junction and the HEAD pin | `assets/map/` | `tools/map.py` |
| `mayor/` | Mayor Hedley: his poses, his portraits and their loops | `assets/mayor/` | `tools/mayor.py` |

Each folder has:

- **`BRIEF.md`**: the design brief the pictures were made from (what each one shows, the camera, the colours, the rules).
- **`NOTES.md`**: how it was built: the measurements, the cameras, the light, how to add a picture, and where the result differs from the brief and why.
- **The `.blend` file** and **`build.py` with `parts/`**: the step scripts. `blender -b --python build.py` rebuilds the scene from nothing (see each `NOTES.md` for its options, such as `--render`).
- **`renders/`**: what Blender writes. It is not kept in git. Run the folder's tool in `tools/` to turn the renders into the game's WebP files, then `npm run build`.

The scripts write into `~/GitLearn/art/<folder>/` (`OUT` in `parts/common.py`). If your copy of the repository lives elsewhere, change `OUT` first.

The rules every picture follows: a transparent background; no text, letters or numbers; it reads on white `#ffffff` and on slate `#0f1419`; each line keeps its colour; and signal red `#e4002b` is only ever HEAD, the pin.

The one-minute videos in `assets/video/` come ready-made. They were made in a separate video project that is not part of this repository.
