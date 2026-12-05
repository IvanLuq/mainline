# Step 5, renders: one camera, one exposure. base.png is the town with no buildings (lots and landmark lots as empty
# slabs), its shadow on a catcher; every other picture is one sprite on the full frame: the base turns into a shadow
# catcher, so the sprite carries its object and the object's own shadow, and only a border around them is rendered.
# JOBS (set before this file runs) says what to render: 'base', a lot id, 'L <line>', 'crane', 'pin' or 'hall'.

REN = OUT + 'renders/'
sc = town()
FW, FH = 2400, 1500
LIGHTS = [bpy.data.objects[n].location.copy() for n in ('Town Studio Key', 'Town Studio Fill', 'Town Studio Rim')]
SPRITE_COLLS = ['Town Set ' + L['id'] for L in P['lots']] + ['Town Mark ' + k for k in P['marks']] + \
               ['Town Site', 'Town Pin', 'Town Hall']


def to_px(p):
    """World point to frame pixels, as bpy_extras.object_utils.world_to_camera_view, and its distance."""
    cam = sc.camera
    co = cam.matrix_world.normalized().inverted() @ Vector(p)
    z = -co.z
    vf = cam.data.view_frame(scene=sc)
    fr = [-(v / (v.z / z)) for v in (vf[0], vf[1], vf[2])]
    u = (co.x - fr[2].x) / (fr[1].x - fr[2].x)
    v = (co.y - fr[1].y) / (fr[0].y - fr[1].y)
    return u * FW, (1 - v) * FH, (cam.matrix_world.translation - Vector(p)).length


def job_coll(job):
    if job in ('crane',):
        return 'Town Site'
    if job == 'pin':
        return 'Town Pin'
    if job == 'hall':
        return 'Town Hall'
    if job.startswith('L '):
        return 'Town Mark ' + job[2:]
    return 'Town Set ' + job


def job_file(job):
    if job in ('base', 'crane', 'pin', 'hall'):
        return job
    if job.startswith('L '):
        return 'l-' + job[2:]
    return 'b-' + job


def set_base_catch(on):
    for ob in bpy.data.collections['Town Base'].all_objects:
        ob.is_shadow_catcher = on


def border_for(co):
    """Pixels around the collection's objects and their shadows on the ground (each light treated as a point)."""
    pts = []
    for ob in co.all_objects:
        if ob.type != 'MESH':
            continue
        for c in ob.bound_box:
            p = ob.matrix_world @ Vector(c)
            pts.append(p)
            for L in LIGHTS:
                if p.z > PT + 0.012 and L.z > p.z:
                    t = (L.z - (PT - 0.01)) / (L.z - p.z)
                    pts.append(L + (p - L) * t)
    xy = [to_px(p) for p in pts]
    m = 28
    x0 = max(0, min(a for a, b, c in xy) - m)
    x1 = min(FW, max(a for a, b, c in xy) + m)
    y0 = max(0, min(b for a, b, c in xy) - m)
    y1 = min(FH, max(b for a, b, c in xy) + m)
    return x0, x1, y0, y1


def render_job(job):
    r = sc.render
    cat = bpy.data.objects['Town Studio Catcher']
    want = job_coll(job) if job != 'base' else None
    for n in SPRITE_COLLS:
        bpy.data.collections[n].hide_render = (n != want)
    if job == 'base':
        set_base_catch(False)
        cat.hide_render = False
        r.use_border = False
        sc.cycles.samples = 128
    else:
        set_base_catch(True)
        cat.hide_render = True
        x0, x1, y0, y1 = border_for(bpy.data.collections[want])
        r.use_border = True
        r.use_crop_to_border = False
        r.border_min_x, r.border_max_x = x0 / FW, x1 / FW
        r.border_min_y, r.border_max_y = 1 - y1 / FH, 1 - y0 / FH
        sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    r.filepath = REN + job_file(job) + '.png'
    bpy.ops.render.render(write_still=True, scene=sc.name)
    return r.filepath


def restore():
    """Leave the file as the base render's settings, everything visible again in the viewport."""
    for n in SPRITE_COLLS:
        bpy.data.collections[n].hide_render = False
    set_base_catch(False)
    bpy.data.objects['Town Studio Catcher'].hide_render = False
    sc.render.use_border = False
    sc.cycles.samples = 128


for job in JOBS:
    print('rendered', render_job(job))
restore()
