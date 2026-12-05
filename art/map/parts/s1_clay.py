# Step 1, clay: start from nothing, materials (in clay), the map pieces as plain volumes, the scenes.

# ---- start from nothing (only what this build made) ----
win = bpy.context.window
keep = next((s for s in bpy.data.scenes if s.name not in SCENES), None) or bpy.data.scenes.new('Scene')
if win:
    win.scene = keep
for blocks in (bpy.data.objects, bpy.data.scenes, bpy.data.collections, bpy.data.meshes,
               bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.worlds):
    for b in list(blocks):
        if b.name in SCENES or b.name.startswith(('KIT ', 'M ', 'ML ', 'CAM ', 'MAP ')):
            blocks.remove(b)

# ---- materials: named now, in clay; step 3 gives them their colours ----
for n in list(PAL) + ['Line ' + h for h in LINES] + ['Shadow']:
    m = bpy.data.materials.new('M ' + n)
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(CLAY)
    b.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)
    if n == 'Shadow':
        b.inputs['Alpha'].default_value = 0.0

# ---- the pieces, as plain volumes at their real size ----
SLOTS = {'Station': ['White', 'Line 0057b8'], 'Junction': ['White', 'Ink'], 'Pin': ['Red', 'White'],
         'Track': ['Line 0057b8'], 'ShadowStation': ['Shadow'], 'ShadowJunction': ['Shadow'],
         'ShadowTrack': ['Shadow']}


def clay(n, bm):
    if n == 'Station': cyl(bm, SR, SH)
    elif n == 'Junction': cyl(bm, JR, JH)
    elif n == 'Pin': cyl(bm, 0.001, ZC, r2=PR * 0.8); sphere(bm, PR, (0, 0, ZC))
    elif n == 'Track': box(bm, TGAP, TW, TT)
    else: cyl(bm, 0.01, 0.0002)   # shadows: made in step 2


for n, slots in SLOTS.items():
    me = bpy.data.meshes.new('KIT ' + n)
    for s in slots:
        me.materials.append(M(s))
    bm = bmesh.new()
    clay(n, bm)
    to_mesh(bm, me)
    me.use_fake_user = True


def scene(name):
    sc = bpy.data.scenes.new(name)
    co = bpy.data.collections.new(name)
    sc.collection.children.link(co)
    return sc, co


def station(co, name, x, y, colour='0057b8'):
    put(co, name, ME('Station'), (x, y, 0), mats={1: 'Line ' + colour})
    put(co, name + ' shadow', ME('ShadowStation'), (x, y, 0))


# ---- map-kit: every piece laid out, to watch and to reuse ----
sc, co = scene('map-kit')
for i, h in enumerate(LINES):
    station(co, 'MAP Station ' + h, (i % 6 - 2.5) * 0.16, 0.34 - (i // 6) * 0.17, h)
put(co, 'MAP Junction', ME('Junction'), (-0.26, -0.07, 0))
put(co, 'MAP Junction shadow', ME('ShadowJunction'), (-0.26, -0.07, 0))
station(co, 'MAP Station pin', 0.26, -0.07)
put(co, 'MAP Pin', ME('Pin'), (0.26, -0.07, SH))
put(co, 'MAP Track', ME('Track'), (0, -0.36, 0))
put(co, 'MAP Track shadow', ME('ShadowTrack'), (0, -0.36, 0))
station(co, 'MAP Track station 1', -TGAP / 2, -0.36)
station(co, 'MAP Track station 2', TGAP / 2, -0.36)

# ---- one scene per sprite, the piece at the origin ----
sc, co = scene('stn')
station(co, 'MAP stn Station', 0, 0)
sc, co = scene('jct')
put(co, 'MAP jct Junction', ME('Junction'))
put(co, 'MAP jct Junction shadow', ME('ShadowJunction'))
sc, co = scene('pin')
put(co, 'MAP pin Pin', ME('Pin'))
sc, co = scene('track-preview')
put(co, 'MAP tp Track', ME('Track'))
put(co, 'MAP tp Track shadow', ME('ShadowTrack'))
station(co, 'MAP tp Station 1', -TGAP / 2, 0)
station(co, 'MAP tp Station 2', TGAP / 2, 0)

show(bpy.data.scenes['map-kit'])
print('clay done:', [s.name for s in bpy.data.scenes])
