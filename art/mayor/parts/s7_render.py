# Step 7, render: the seven full figures (800 x 1000) and the four portraits (384 x 384), Cycles at the dioramas'
# quality, transparent PNG, into renders/ named after the markers (full-<pose>.png, head-<expression>.png). Each
# marker is the first frame of its loop, so a still is its loop's frame 0001.
# ONLY = ['full-wave', ...] renders just those.

ONLY = None
sc = bpy.data.scenes[SCN]
hs = bpy.data.scenes[SCN_HEAD]
done = []
for s, pre in ((sc, 'full-'), (hs, 'head-')):
    for mk in s.timeline_markers:
        name = pre + mk.name
        if ONLY and name not in ONLY:
            continue
        goto(mk.frame)
        r = s.render
        r.filepath = OUT + 'renders/' + name + '.png'
        bpy.ops.render.render(write_still=True, scene=s.name)
        done.append(name)
goto(sc.frame_start)
print('rendered', done)
