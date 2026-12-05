# Step 4, light: the dioramas' studio (key, fill, rim: the same powers, sizes and distances, so the same exposure),
# turned to this camera, plus a second rim so the dark parts stand off a slate page; their dim world; a hidden floor
# for bounce light; the soft contact shadow; the two cameras and the render settings, Cycles as the dioramas.

sc = bpy.data.scenes[SCN]
co = bpy.data.collections['Hedley']
st = bpy.data.collections.new('Studio')
sc.collection.children.link(st)
C = Vector((0.0, 0.0, 0.28))


def area(name, az, el, dist, power, size):
    """A disc light az degrees round from the camera's side (+ toward the frame's right), el up, aimed at the mayor."""
    a, e = R(CAM_AZ + az), R(el)
    loc = C + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'DISK'
    ld.size = size
    ld.energy = power
    ob = bpy.data.objects.new(name, ld)
    st.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (C - loc).to_track_quat('-Z', 'Y').to_euler()
    return ob


area('Key', -32, 47, 3.26, 80, 2.0)      # upper left of the camera, as on the dioramas
area('Fill', 70, 22, 2.6, 22, 1.8)       # the other side, at about a quarter
area('Rim', 160, 35, 3.0, 45, 1.6)       # behind, upper right
area('Rim 2', -150, 28, 3.0, 30, 1.6)    # behind, upper left: an edge on the dark parts

wd = bpy.data.worlds.new('Mayor World')
if wd.node_tree is None:
    wd.use_nodes = True
bg = next(nd for nd in wd.node_tree.nodes if nd.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.92, 0.94, 0.97, 1)
bg.inputs['Strength'].default_value = 0.12

# a floor no camera sees: it only bounces light
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3.0)
me = new_mesh('Floor', ['Bounce'])
bm.to_mesh(me)
bm.free()
fl = bpy.data.objects.new('Floor', me)
st.objects.link(fl)
fl.visible_camera = False
fl.visible_shadow = False
fl.hide_viewport = True

# the contact shadow: one wide soft ellipse under both feet and a darker one under each shoe
sh = bpy.data.collections.new('Shadow')
sc.collection.children.link(sh)
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=1.0)
me = new_mesh('Shadow disc', ['Shadow'])
bm.to_mesh(me)
bm.free()
for name, at, size, alpha in (('Shadow', (0.012, 0.012, 0.0004), (0.175, 0.125), 0.6),
                              ('Shadow L', (FEET + 0.004, -0.012, 0.0006), (0.052, 0.072), 0.62),
                              ('Shadow R', (-FEET - 0.004, -0.012, 0.0008), (0.052, 0.072), 0.62)):
    ob = bpy.data.objects.new(name, me)
    sh.objects.link(ob)
    ob.location = at
    ob.scale = (size[0], size[1], 1.0)
    ob.color = (0, 0, 0, alpha)
    ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = ob.visible_volume_scatter = False
    ob.visible_shadow = False

pr = bpy.context.preferences
ad = pr.addons.get('cycles')
if ad:
    cp = ad.preferences
    try:
        cp.compute_device_type = 'METAL'
        cp.refresh_devices()
        for d in cp.devices:
            d.use = d.type != 'CPU'
    except TypeError:
        pass


def project(cam, p):
    """Where p falls in the camera's picture, in units of the picture's longer side, from its centre (no shift)."""
    q = cam.matrix_world.inverted() @ Vector(p)
    k = LENS / 36.0
    return Vector((k * q.x / -q.z, k * q.y / -q.z))


def camera(s, name, aim, dist, w, h):
    s.world = wd
    r = s.render
    r.engine = 'CYCLES'
    s.cycles.device = 'GPU'
    s.cycles.samples = 160
    s.cycles.use_denoising = True
    s.cycles.denoising_use_gpu = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.color_depth = '8'
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    cd = bpy.data.cameras.new(name)
    cd.lens = LENS
    cd.sensor_width = 36
    cd.sensor_fit = 'AUTO'
    cd.clip_start = 0.05
    cam = bpy.data.objects.new(name, cd)
    s.collection.objects.link(cam)
    s.camera = cam
    vd = view_dir()
    cam.location = aim + vd * dist
    cam.rotation_euler = vd.to_track_quat('Z', 'Y').to_euler()
    s.view_layers[0].update()
    return cam


# the full figure: 800 x 1000, the ground between the feet 94% down and 46% across
cam = camera(sc, 'Camera full', FULL_AIM, FULL_D, 800, 1000)
cd = cam.data
feet = project(cam, (0.0, -0.012, 0.0))
cd.shift_y = feet.y + (FULL_FEET - 0.5)
cd.shift_x = feet.x + (0.5 - FULL_X) * 800 / 1000

# the portraits: a scene of their own sharing the mayor and the studio, 384 x 384, cap top 6% from the top
hs = bpy.data.scenes.new(SCN_HEAD)
hs.collection.children.link(co)
hs.collection.children.link(st)
hs.frame_start, hs.frame_end = 11, 14
cam = camera(hs, 'Camera head', HEAD_AIM, HEAD_D, 384, 384)
pts = []
for n in ('Cap', 'Cap peak', 'Head', 'Ears', 'Hair'):
    ob = bpy.data.objects[n]
    me = ob.data
    mw = ob.matrix_world
    pts += [project(cam, mw @ v.co) for v in me.vertices]
cd = cam.data
cd.shift_y = max(p.y for p in pts) - (0.5 - HEAD_TOP)
cd.shift_x = (max(p.x for p in pts) + min(p.x for p in pts)) / 2

show(sc, None, 1.1)
print('light done; head shift', round(cd.shift_x, 4), round(cd.shift_y, 4))
