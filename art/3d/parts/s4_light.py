# Step 4, light: one studio linked into every diorama, a soft world, a shadow catcher, a fitted camera each.

st = bpy.data.collections.new('ML Studio')


def area(name, loc, power, size, target=(0, 0, 0.1)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'DISK'
    ld.size = size
    ld.energy = power
    ob = bpy.data.objects.new(name, ld)
    st.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return ob


area('ML Key', (-1.4, -1.7, 2.4), 80, 2.0)
area('ML Fill', (2.2, -0.9, 1.1), 22, 1.8)
area('ML Rim', (0.6, 2.4, 1.7), 45, 1.6)

bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=4.0)
me = bpy.data.meshes.new('ML Catcher')
bm.to_mesh(me)
bm.free()
cat = bpy.data.objects.new('ML Catcher', me)
st.objects.link(cat)
cat.is_shadow_catcher = True
cat.hide_viewport = True

wd = bpy.data.worlds.new('ML World')
if wd.node_tree is None:
    wd.use_nodes = True
bg = next(nd for nd in wd.node_tree.nodes if nd.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.92, 0.94, 0.97, 1)
bg.inputs['Strength'].default_value = 0.12

pr = bpy.context.preferences
ad = pr.addons.get('cycles')
cp = ad.preferences
cp.compute_device_type = 'METAL'
cp.refresh_devices()
for d in cp.devices:
    d.use = d.type != 'CPU'


for name in SCENES:
    sc = bpy.data.scenes[name]
    sc.world = wd
    sc.collection.children.link(st)
    r = sc.render
    r.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = 160
    sc.cycles.use_denoising = True
    sc.cycles.denoising_use_gpu = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 1000, 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    r.filepath = OUT + 'renders/' + name + '.png'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    cd = bpy.data.cameras.new('CAM ' + name)
    cd.lens = 85
    cd.sensor_width = 36
    cd.clip_start = 0.01
    cam = bpy.data.objects.new('CAM ' + name, cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    # 02-04 share one distance, so the kit is the same size in all three pictures
    print(name, 'camera distance', round(fit(sc, cam, D=2.93 if name[:2] in ('02', '03', '04') else None), 3))
    if name == '04-merge':
        # 04's still was framed before its HEAD ring and halo grew (k = 1.4): keep that framing, so a rebuild
        # gives the same picture as renders/04-merge.png and its loop (BRIEF-2, set B) starts from it.
        cd.shift_x, cd.shift_y = 0.00615145917981863, -0.08677981048822403
        cam.location = (1.2000577449798584, -2.0785610675811768, 1.8115791082382202)

show(bpy.data.scenes['02-commits'])
print('light done')
