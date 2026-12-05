# Step 4, light and cameras: the dioramas' studio (art/3d/parts/s4_light.py: same lights, world, exposure,
# Standard view transform), linked into every scene; one orthographic camera per sprite, aimed at its anchor.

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

# name: canvas (px), the anchor point the camera aims at, and where that anchor lands (px from top-left)
SPRITES = {
    'stn': (192, 192, (0, 0, SH), (96, 96)),
    'jct': (192, 192, (0, 0, JH), (96, 96)),
    'pin': (192, 288, (0, 0, 0), (96, 240)),
    'track-preview': (704, 256, (0, 0, SH), (352, 128)),
}
for name in SCENES:
    sc = bpy.data.scenes[name]
    sc.world = wd
    sc.collection.children.link(st)
    r = sc.render
    r.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = 256
    sc.cycles.use_denoising = True
    sc.cycles.denoising_use_gpu = True
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    if name not in SPRITES:
        continue
    w, h, aim, (ax, ay) = SPRITES[name]
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.filepath = OUT + 'renders/' + name + '.png'
    cd = bpy.data.cameras.new('CAM ' + name)
    cd.type = 'ORTHO'
    cd.sensor_fit = 'AUTO'
    big = max(w, h)
    cd.ortho_scale = big / PX            # 4 render px per CSS px, the same scale for every sprite
    cd.shift_x = (w / 2 - ax) / big      # the anchor lands on its pixel
    cd.shift_y = (ay - h / 2) / big
    cd.clip_start = 0.01
    cd.clip_end = 10
    cam = bpy.data.objects.new('CAM ' + name, cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = Vector(aim) + VIEWDIR * 2.0
    cam.rotation_euler = VIEWDIR.to_track_quat('Z', 'Y').to_euler()
    print(name, w, 'x', h, 'ortho', round(cd.ortho_scale, 5), 'shift', round(cd.shift_x, 5), round(cd.shift_y, 5))

show(bpy.data.scenes['map-kit'])
print('light done')
