# Step 10, the loops' frames: each loop rendered frame by frame as the stills are (the same cameras, light, exposure,
# shadow and Cycles settings), into renders/anim/full-<pose>/0001.png ... and renders/anim/head-<expression>/0001.png
# .... Frame 0001 is the still; the frame after the last is 0001 again, so it is not rendered. A fixed seed (the noise
# pattern stays put from frame to frame) and the denoiser keep the frames from shimmering.
# ONLY = ['full-wave', ...] renders just those loops; FRAMES = [1, 24] just those frames of each.
# With MOVES = False in s9_anim.py (the game's loops: he only blinks) frames 1-6 are the still and the blink, and every
# later frame is the still again, so only those six are rendered; FRAMES = None renders every frame (MOVES = True).

ONLY = None
FRAMES = [1, 2, 3, 4, 5, 6]
stop_play()
sc = bpy.data.scenes[SCN]
hs = bpy.data.scenes[SCN_HEAD]
done = []
for s, pre in ((sc, 'full-'), (hs, 'head-')):
    s.cycles.seed = 0
    s.cycles.use_animated_seed = False
    s.render.use_persistent_data = True
    loops = s['loops']
    for f0, name in sorted([(mk.frame, mk.name) for mk in s.timeline_markers]):
        tag = pre + name
        if ONLY and tag not in ONLY:
            continue
        for n in range(1, loops[name] + 1):
            if FRAMES and n not in FRAMES:
                continue
            goto(f0 + n - 1)
            s.render.filepath = OUT + 'renders/anim/' + tag + '/' + str(n).zfill(4) + '.png'
            bpy.ops.render.render(write_still=True, scene=s.name)
        done.append(tag)
goto(sc.frame_start)
print('rendered', done)
