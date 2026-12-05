# Step 8, save: art/mayor/mayor.blend, showing the first pose.

sc = bpy.data.scenes[SCN]
win = bpy.context.window
if win:
    win.scene = sc
startup = bpy.data.scenes.get('Scene')
if startup is not None and len(startup.objects) == 0 and len(bpy.data.scenes) > 1:
    bpy.data.scenes.remove(startup)
goto(1)
hs = bpy.data.scenes[SCN_HEAD]
hs.frame_current = 11
bpy.ops.wm.save_as_mainfile(filepath=OUT + 'mayor.blend')
print('saved', bpy.data.filepath)
