# Step 5, render: the 12 station colours (one station, its line material swapped), the junction, the pin,
# and the track preview, as PNG RGBA in renders/.

ob = bpy.data.objects['MAP stn Station']
for h in LINES:
    ob.material_slots[1].material = M('Line ' + h)
    bpy.data.scenes['stn'].render.filepath = OUT + 'renders/stn-' + h + '.png'
    bpy.ops.render.render(write_still=True, scene='stn')
ob.material_slots[1].material = M('Line 0057b8')
bpy.data.scenes['stn'].render.filepath = OUT + 'renders/stn-0057b8.png'
for name, f in (('jct', 'jct.png'), ('pin', 'pin.png'), ('track-preview', 'track-preview.png')):
    bpy.data.scenes[name].render.filepath = OUT + 'renders/' + f
    bpy.ops.render.render(write_still=True, scene=name)
print('rendered', len(LINES) + 3, 'sprites')
