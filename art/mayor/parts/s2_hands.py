# Step 2c, shapes: white cartoon gloves, three of each hand: an open mitten with a thumb, a pointing hand (index out),
# and a fist that grips a handle. Each is built in hand space (wrist at 0, fingers along +Y, palm toward +X,
# the left thumb toward +Z) and stands on the rest pose's wrist; the right hand is the mirror image.

co = bpy.data.collections['Hedley']
sc = bpy.data.scenes[SCN]


def glove(bm, kind):
    torus(bm, 0.0222, 0.0078, Matrix.Rotation(R(-90), 4, 'X') @ Matrix.Translation((0, 0, 0.004)), 28, 12)  # cuff
    ellipsoid(bm, (0.019, 0.013, 0.019), Matrix.Translation((0, 0.012, 0)), 24, 12)                           # wrist
    if kind == 'open':
        ellipsoid(bm, (0.0128, 0.031, 0.0238), Matrix.Translation((0.001, 0.040, -0.002)), 32, 16)
        tube(bm, [(0.003, 0.022, 0.012), (0.005, 0.032, 0.024), (0.006, 0.041, 0.031)], 0.0088, 0.0080, seg=14)
    elif kind == 'point':
        ellipsoid(bm, (0.0178, 0.022, 0.021), Matrix.Translation((0, 0.033, 0)), 32, 16)
        tube(bm, [(0.0, 0.046, 0.009), (0.0, 0.063, 0.009), (0.0, 0.080, 0.009)], 0.0083, 0.0076, seg=14)
        tube(bm, [(0.012, 0.023, 0.016), (0.016, 0.033, 0.008), (0.017, 0.040, 0.000)], 0.0078, seg=14)
    else:
        ellipsoid(bm, (0.0185, 0.022, 0.021), Matrix.Translation((0, 0.033, 0)), 32, 16)
        tube(bm, [(0.006, 0.021, 0.017), (0.013, 0.030, 0.018), (0.016, 0.039, 0.013)], 0.0078, seg=14)


for side in 'LR':
    A = rest_arm(side)
    H = A['hand']
    for kind in ('open', 'point', 'grip'):
        bm = bmesh.new()
        glove(bm, kind)
        if side == 'R':
            bmesh.ops.scale(bm, vec=(1, 1, -1), verts=bm.verts[:])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        name = 'Glove ' + side + ('' if kind == 'open' else ' ' + kind)
        me = remesh(name) if kind == 'open' else new_mesh(name, ['White'])
        ob = obj(co, name, to_mesh(bm, me, 70), H)
        ob.hide_viewport = ob.hide_render = kind != 'open'

show(sc, ['Glove L', 'Glove R', 'Sleeve L', 'Sleeve R'], 1.3)
print('hands done')
