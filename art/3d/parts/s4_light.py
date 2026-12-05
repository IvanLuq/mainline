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


def fit(sc, cam, margin=0.07, D=None):
    """Place the camera on VIEWDIR so the diorama fills the 16:10 frame, centred with lens shift."""
    sc.view_layers[0].update()
    pts = [ob.matrix_world @ Vector(c) for ob in sc.objects
           if ob.type in ('MESH', 'CURVE') and not ob.name.startswith('ML ') for c in ob.bound_box]
    lo = Vector([min(v[i] for v in pts) for i in range(3)])
    hi = Vector([max(v[i] for v in pts) for i in range(3)])
    c = (lo + hi) / 2
    f = -VIEWDIR
    r = f.cross(Vector((0, 0, 1))).normalized()
    u = r.cross(f)
    tx = 18 / 85
    ty = tx * 1000 / 1600
    fixed = D is not None
    D = D or 3.0
    for it in range(1 if fixed else 8):
        X = [(p - c).dot(r) / (D - (p - c).dot(VIEWDIR)) for p in pts]
        Y = [(p - c).dot(u) / (D - (p - c).dot(VIEWDIR)) for p in pts]
        hx, hy = (max(X) - min(X)) / 2, (max(Y) - min(Y)) / 2
        if not fixed:
            D *= max(hx / (tx * (1 - margin)), hy / (ty * (1 - margin)))
    X = [(p - c).dot(r) / (D - (p - c).dot(VIEWDIR)) for p in pts]
    Y = [(p - c).dot(u) / (D - (p - c).dot(VIEWDIR)) for p in pts]
    cd = cam.data
    cd.shift_x = (max(X) + min(X)) / 2 / (2 * tx)
    cd.shift_y = (max(Y) + min(Y)) / 2 / (2 * tx)
    cam.location = c + VIEWDIR * D
    cam.rotation_euler = VIEWDIR.to_track_quat('Z', 'Y').to_euler()
    return D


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

show(bpy.data.scenes['02-commits'])
print('light done')
