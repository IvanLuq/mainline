# Step 1, blockout: clean the last build, the mayor's scene, the named materials (in clay), and the mayor as plain
# volumes at full size in the rest pose. The props stand beside the figure for scale.

assert not bpy.data.filepath or bpy.data.filepath.endswith('mayor.blend'), 'open art/mayor/mayor.blend or a new file first'

# ---- start from nothing: this file holds only the mayor ----
win = bpy.context.window
keep = bpy.data.scenes.get('Scene')
if keep is None:
    keep = bpy.data.scenes.new('Scene')
if win:
    win.scene = keep
for blocks in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights,
               bpy.data.cameras, bpy.data.armatures, bpy.data.actions, bpy.data.collections, bpy.data.worlds):
    for b in list(blocks):
        blocks.remove(b)
for s in list(bpy.data.scenes):
    if s.name != 'Scene':
        bpy.data.scenes.remove(s)

# ---- materials: named now, in clay; step 3 gives them their colours ----
for n in MATS:
    m = bpy.data.materials.new(n)
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(CLAY)
    b.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)

sc = bpy.data.scenes.new(SCN)
sc.frame_start, sc.frame_end = 1, 7
co = bpy.data.collections.new('Hedley')
sc.collection.children.link(co)
if win:
    win.scene = sc

# ---- head and cap ----
bm = bmesh.new()
ellipsoid(bm, HR, Matrix.Translation(HC), 32, 16)
obj(co, 'Head', to_mesh(bm, new_mesh('Head', ['Skin'])))

bm = bmesh.new()
v = cyl(bm, 0.122, 0.118, (0, 0, 0.440), 32)
bmesh.ops.scale(bm, vec=(1, YS_CAP, 1), verts=v)
bmesh.ops.transform(bm, matrix=CAPM, verts=v)
obj(co, 'Cap', to_mesh(bm, new_mesh('Cap', ['Red', 'Blue']), 40))

bm = bmesh.new()
v = box(bm, 0.18, 0.045, 0.007, (0, -0.122, 0.437))
bmesh.ops.transform(bm, matrix=CAPM, verts=v)
obj(co, 'Cap peak', to_mesh(bm, new_mesh('Cap peak', ['Ink']), 40))

# ---- body: the pear-shaped coat, sleeves in the rest pose, gloves, legs and shoes ----
bm = bmesh.new()
lathe(bm, COAT, 16, YS, True)
obj(co, 'Coat', to_mesh(bm, new_mesh('Coat', ['Blue']), 40))

for side in 'LR':
    s = 1 if side == 'L' else -1
    A = rest_arm(side)
    bm = bmesh.new()
    tube(bm, [A['S'], A['W']], SLV[0], SLV[1], 16)
    obj(co, 'Sleeve ' + side, to_mesh(bm, new_mesh('Sleeve ' + side, ['Blue'])))
    bm = bmesh.new()
    ellipsoid(bm, (0.028, 0.028, 0.028), Matrix.Translation(A['W'] + A['d'] * 0.03), 16, 8)
    obj(co, 'Glove ' + side, to_mesh(bm, new_mesh('Glove ' + side, ['White'])))
    bm = bmesh.new()
    tube(bm, [(s * FEET, -0.004, 0.034), (s * FEET, -0.004, 0.098)], 0.0235)
    obj(co, 'Leg ' + side, to_mesh(bm, new_mesh('Leg ' + side, ['Slate'])))
    bm = bmesh.new()
    ellipsoid(bm, (0.031, 0.049, 0.027), Matrix.Translation((s * FEET, -0.016, 0.027)), 16, 8)
    obj(co, 'Shoe ' + side, to_mesh(bm, new_mesh('Shoe ' + side, ['Ink'])))

p, n = coat_front(0.0, MEDAL_Z, 0.002)
bm = bmesh.new()
cyl(bm, 0.022, 0.008, seg=24)
obj(co, 'Medallion', to_mesh(bm, new_mesh('Medallion', ['Red', 'White', 'Brass']), 40), frame(p, n))

# ---- props beside the figure ----
rx = Matrix.Rotation(R(90), 4, 'X')
bm = bmesh.new()
tube(bm, [(0, 0, -0.035), (0, 0, 0.075)], 0.0075, seg=12)
cyl(bm, 0.056, 0.012, (0, 0.006, 0.135), 32, rx)
obj(co, 'Paddle', to_mesh(bm, new_mesh('Paddle', PROP_MATS['Paddle']), 40), prop_show('Paddle'))

bm = bmesh.new()
box(bm, 0.115, 0.002, 0.15, (-0.0575, 0, 0.025))
tube(bm, [(0, 0, -0.015), (0, 0, 0.18)], 0.008, seg=12)
obj(co, 'Map', to_mesh(bm, new_mesh('Map', PROP_MATS['Map']), 40), prop_show('Map'))

bm = bmesh.new()
for a, z in ((13, 0.002), (-13, -0.002)):
    v = box(bm, 0.2, 0.014, 0.003, (0.04, 0, z - 0.0015))
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(R(a), 3, 'Z'), verts=v)
obj(co, 'Scissors', to_mesh(bm, new_mesh('Scissors', PROP_MATS['Scissors']), 40), prop_show('Scissors'))

show(sc)
print('blockout done')
