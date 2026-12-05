# Step 6, poses: every pose and expression keyed as a still on the first frame of its loop (posing.py gives the
# layout: full poses from frame 101 in scene 'Mayor Hedley', portraits from 1101 in scene 'Mayor Hedley head'), each
# named by a marker, so the saved file shows a pose by going to its marker. Step 9 then fills in the loops.

stop_play()
for ow in owners():
    if ow.animation_data:
        ow.animation_data_clear()
sc.timeline_markers.clear()
hs.timeline_markers.clear()

for i, (name, spec) in enumerate(POSES):
    apply(spec)
    key(first(i))
    sc.timeline_markers.new(name, frame=first(i))
for i, name in enumerate(HEADS):
    apply({'face': FACES[name]})
    key(first(i, True))
    hs.timeline_markers.new(name, frame=first(i, True))
hold_keys()
span()

for i, (name, spec) in enumerate(POSES):
    print('full', name, 'left right top bottom:', extents(sc, first(i)))
for i, name in enumerate(HEADS):
    print('head', name, 'left right top bottom:', extents(hs, first(i, True)))
watch(sc, first(0), first(0), False)
print('poses done')
