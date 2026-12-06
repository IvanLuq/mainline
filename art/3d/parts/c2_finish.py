# Set C, step 2, finish: the medals' colours (a warm gold, glossy enamel, the locked medal in flat pale grey),
# the same studio light as the dioramas, and a camera per medal: straight on, 15 degrees up, orthographic,
# the medal filling 80 % of a 512 x 512 frame.


def bsdf_c(n):
    return next(nd for nd in M(n).node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')


def paint(n, hexc, rough, metal=0.0, coat=0.0):
    b = bsdf_c(n)
    b.inputs['Base Color'].default_value = lin(hexc)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.08
    M(n).diffuse_color = lin(hexc)


paint('MedalGold', PAL_C['MedalGold'], 0.28, 0.75)
paint('LockRim', PAL_C['LockRim'], 0.5)
paint('LockMark', PAL_C['LockMark'], 0.5)
for bid, hexc in BADGES.items():
    if bid == 'locked':
        paint('Enamel ' + bid, hexc, 0.65)
    else:
        paint('Enamel ' + bid, hexc, 0.3, coat=0.35)

# The studio's three lights, and its floor hidden from the camera: an orthographic camera looking 15 degrees
# down sees the ground behind the medal, and the medal's shadow there would show; the floor still bounces the
# same light onto the medal as onto the dioramas. The same light objects, in a second collection.
lights = bpy.data.collections.new('B Studio lights')
for n in ('ML Key', 'ML Fill', 'ML Rim'):
    lights.objects.link(bpy.data.objects[n])
cat = bpy.data.objects['ML Catcher']
fl = bpy.data.objects.new('B Floor', cat.data)
lights.objects.link(fl)
fl.matrix_world = cat.matrix_world.copy()
fl.is_shadow_catcher = True
fl.visible_camera = False
fl.hide_viewport = True

UPC = Vector((0, -math.cos(R(15)), math.sin(R(15))))     # from the medal towards the camera
for bid in BADGES:
    name = 'badge-' + bid
    sc = bpy.data.scenes[name]
    studio(sc, name, 512, 512)
    sc.collection.children.unlink(bpy.data.collections['ML Studio'])
    sc.collection.children.link(lights)
    sc.render.filepath = OUT + 'renders/badges/' + bid + '.png'
    cd = bpy.data.cameras.new('CAM ' + name)
    cd.type = 'ORTHO'
    cd.ortho_scale = 0.30 / 0.80
    cd.clip_start = 0.01
    cam = bpy.data.objects.new('CAM ' + name, cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    target = Vector((0, -0.0128, ZC))
    cam.location = target + UPC * 2.0
    cam.rotation_euler = UPC.to_track_quat('Z', 'Y').to_euler()

show(bpy.data.scenes['badge-first'], k=2.2)
print('medals finished')
