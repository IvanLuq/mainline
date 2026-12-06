# Set A, step 4, light and cameras: the first six's studio (light, world, catcher) linked into each new
# diorama, the same render settings, and a camera at the same angle (35 deg up, 30 deg right, 85 mm),
# its distance fitted to the diorama.

for name in SCENES_A + ['00-kit-more']:
    sc = bpy.data.scenes[name]
    studio(sc, name)
    if name not in SCENES_A:
        continue
    cd = bpy.data.cameras.new('CAM ' + name)
    cd.lens = 85
    cd.sensor_width = 36
    cd.clip_start = 0.01
    cam = bpy.data.objects.new('CAM ' + name, cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    print(name, 'camera distance', round(fit(sc, cam), 3))

# ---- practical lights: each lit lamp throws a small pool of its colour on the plinth ----
LAMPS = {'LampPost': [((0, 0, 0.135), 0.10)], 'Signal': [((0, -0.04, 0.16), 0.06)],
         'TickLamp': [((0, -0.04, 0.04), 0.05)],
         'Gantry': [((0.04, -0.08 + 0.04 * i, 0.205), 0.02) for i in range(5)]}
for name in SCENES_A:
    co = bpy.data.collections[name]
    for ob in list(co.objects):
        kind = ob.data.name[4:] if ob.type == 'MESH' and ob.data.name.startswith('KIT ') else None
        if kind not in LAMPS:
            continue
        lit = [sl.material.name for sl in ob.material_slots if sl.material and sl.material.name.startswith('M Lamp')
               and sl.material.name != 'M LampOff']
        colour = PAL_A[lit[-1][2:]]
        for k, (loc, power) in enumerate(LAMPS[kind]):
            ld = bpy.data.lights.new(f'{ob.name} light {k + 1}', 'POINT')
            ld.color = lin(colour)[:3]
            ld.energy = power * ob.scale.x ** 2
            ld.shadow_soft_size = 0.008
            lo = bpy.data.objects.new(ld.name, ld)
            co.objects.link(lo)
            lo.location = ob.matrix_world @ Vector(loc)
print('practical lights:', sum(1 for s in SCENES_A for o in bpy.data.collections[s].objects if o.type == 'LIGHT'))

show(bpy.data.scenes['07-rebase'])
print('set A light done')
