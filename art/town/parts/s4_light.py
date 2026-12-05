# Step 4, light and camera: the dioramas' studio scaled up to the town (2.4x in size, 5.76x in power, so the light
# falls the same), a soft world, a shadow catcher under the plinth, Cycles on the GPU, and one camera fitted so the
# whole plinth fills 2400 x 1500 with a margin and leaves the top-left corner (40 % x 25 %) empty for the title.

S = 2.4
st = coll('Town Studio', town().collection)
for ob in list(st.objects):
    bpy.data.objects.remove(ob)


def area(name, loc, power, size, target=(0, 0, 0.1 * S)):
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'AREA')
    ld.shape = 'DISK'
    ld.size = size
    ld.energy = power
    ob = bpy.data.objects.new(name, ld)
    st.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return ob


area('Town Studio Key', (-1.4 * S, -1.7 * S, 2.4 * S), 80 * S * S, 2.0 * S)
area('Town Studio Fill', (2.2 * S, -0.9 * S, 1.1 * S), 22 * S * S, 1.8 * S)
area('Town Studio Rim', (0.6 * S, 2.4 * S, 1.7 * S), 45 * S * S, 1.6 * S)

old = bpy.data.meshes.get('Town Studio Catcher')
if old:
    bpy.data.meshes.remove(old)
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=10.0)
me = bpy.data.meshes.new('Town Studio Catcher')
bm.to_mesh(me)
bm.free()
cat = bpy.data.objects.new('Town Studio Catcher', me)
st.objects.link(cat)
cat.is_shadow_catcher = True
cat.hide_viewport = True

sc = town()
wd = bpy.data.worlds.get('Town World') or bpy.data.worlds.new('Town World')
if wd.node_tree is None:
    wd.use_nodes = True
bg = next(nd for nd in wd.node_tree.nodes if nd.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.92, 0.94, 0.97, 1)
bg.inputs['Strength'].default_value = 0.12
sc.world = wd

pr = bpy.context.preferences
ad = pr.addons.get('cycles')
cp = ad.preferences
try:
    cp.compute_device_type = 'METAL'
except TypeError:
    pass
cp.refresh_devices()
for dv in cp.devices:
    dv.use = dv.type != 'CPU'

r = sc.render
try:
    r.engine = 'CYCLES'
except TypeError as e:
    print('engine', e)
sc.cycles.device = 'GPU'
sc.cycles.samples = 128
sc.cycles.use_denoising = True
sc.cycles.denoising_use_gpu = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 2400, 1500, 100
r.film_transparent = True
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
r.image_settings.color_depth = '8'
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'
sc.view_settings.exposure = 0.0
sc.view_settings.gamma = 1.0

# ---- the camera: the dioramas' angle, fitted to the whole town with the title corner kept clear ----
FW, FH = 2400, 1500
TX = 18 / 85
K = (FW / 2) / TX
TITLE = (0.40 * FW, 0.25 * FH)
MX, MY = 0.035 * FW, 0.045 * FH
C0 = Vector((0, 0, PT / 2))
F = -VIEWDIR
RR = F.cross(Vector((0, 0, 1))).normalized()
UU = RR.cross(F)


def cam_points():
    sc.view_layers[0].update()
    pts = []
    for ob in sc.objects:
        if ob.type not in ('MESH', 'CURVE') or ob.name.startswith('Town Studio'):
            continue
        if ob.name in ('Town Plinth', 'Town Water', 'Town Breakwater'):
            pts += [ob.matrix_world @ v.co for v in ob.data.vertices]
        else:
            pts += [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    return pts


def project(pts, dist):
    eye = C0 + VIEWDIR * dist
    xs, ys = [], []
    for p in pts:
        q = p - eye
        z = q.dot(F)
        xs.append(K * q.dot(RR) / z)
        ys.append(-K * q.dot(UU) / z)
    return xs, ys


def solve(pts):
    for i in range(400):
        dist = 9.0 + 0.02 * i
        xs, ys = project(pts, dist)
        ox0, ox1 = MX - min(xs) - FW / 2, FW - MX - max(xs) - FW / 2
        oy0, oy1 = MY - min(ys) - FH / 2, FH - MY - max(ys) - FH / 2
        if ox0 > ox1 or oy0 > oy1:
            continue
        best = None
        for a in range(21):
            for b in range(21):
                ox = ox0 + (ox1 - ox0) * a / 20
                oy = oy0 + (oy1 - oy0) * b / 20
                clear = min(max(FW / 2 + x + ox - TITLE[0], FH / 2 + y + oy - TITLE[1]) for x, y in zip(xs, ys))
                if best is None or clear > best[0]:
                    best = (clear, ox, oy)
        if best[0] > 12:
            return dist, best
    return None


pts = cam_points()
dist, (clear, ox, oy) = solve(pts)
cd = bpy.data.cameras.get('Town Camera') or bpy.data.cameras.new('Town Camera')
cd.lens = 85
cd.sensor_fit = 'HORIZONTAL'
cd.sensor_width = 36
cd.clip_start = 0.05
cd.clip_end = 100
cd.shift_x = -ox / FW
cd.shift_y = oy / FW
cam = bpy.data.objects.get('Town Camera') or bpy.data.objects.new('Town Camera', cd)
if cam.name not in st.objects:
    st.objects.link(cam)
cam.location = C0 + VIEWDIR * dist
cam.rotation_euler = VIEWDIR.to_track_quat('Z', 'Y').to_euler()
sc.camera = cam
xs, ys = project(pts, dist)
print('camera: %.2f m from the centre, shift %.4f %.4f, title clearance %d px, town spans x %d..%d y %d..%d px'
      % (dist, cd.shift_x, cd.shift_y, clear, FW / 2 + min(xs) + ox, FW / 2 + max(xs) + ox,
         FH / 2 + min(ys) + oy, FH / 2 + max(ys) + oy))
show()
print('light and camera done')
