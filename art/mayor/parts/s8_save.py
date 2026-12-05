# Step 8, save: art/mayor/mayor.blend, showing the first pose (the first frame of the first loop), playback off.

sc = bpy.data.scenes[SCN]
win = bpy.context.window
if win:
    win.scene = sc
startup = bpy.data.scenes.get('Scene')
if startup is not None and len(startup.objects) == 0 and len(bpy.data.scenes) > 1:
    bpy.data.scenes.remove(startup)
stop_play()
hs = bpy.data.scenes[SCN_HEAD]
for s in (sc, hs):
    s.use_preview_range = False
goto(sc.frame_start)
hs.frame_current = hs.frame_start
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'mayor.blend')
print('saved', bpy.data.filepath)
