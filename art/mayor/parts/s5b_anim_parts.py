# Step 5b, the parts that move in the loops: the scissors in two halves that open and snip about their screw, the
# eyes' highlights on their own (they go out in a blink), the ribbon's flutter as two shape keys (a wave running down each piece), the talking mouth on a frame of its own so it
# can open and close, the head and the arms keeping their size when the body breathes, and the contact shadow's
# size and strength kept for the hop to shrink. Every part is checked first, so the step can run again.

co = bpy.data.collections['Hedley']
rig = bpy.data.objects['Rig']
TAU = 2.0 * math.pi


def islands(bm):
    """The vertices of each separate piece of a mesh."""
    seen = set()
    out = []
    for v in bm.verts:
        if v.index in seen:
            continue
        seen.add(v.index)
        stack, isl = [v], []
        while stack:
            q = stack.pop()
            isl.append(q)
            for e in q.link_edges:
                o = e.other_vert(q)
                if o.index not in seen:
                    seen.add(o.index)
                    stack.append(o)
        out.append(isl)
    return out


# ---- the scissors: each half (blade, shank and ring) lies in its own plane; the lower one becomes 'Scissors B' ----
sa = bpy.data.objects['Scissors']
if bpy.data.objects.get('Scissors B') is None:
    src = sa.data
    bm = bmesh.new()
    bm.from_mesh(src)
    low = set()
    for isl in islands(bm):
        if sum(q.co.z for q in isl) / len(isl) < -0.0005:   # the screw, in the middle, stays with the upper half
            low |= {q.index for q in isl}
    bm.free()
    halves = []
    for keep_low in (False, True):
        bm = bmesh.new()
        bm.from_mesh(src)
        bmesh.ops.delete(bm, geom=[q for q in bm.verts if (q.index in low) != keep_low], context='VERTS')
        halves.append(bm)
    halves[0].to_mesh(src)
    halves[0].free()
    me = new_mesh('Scissors B', PROP_MATS['Scissors'])
    halves[1].to_mesh(me)
    halves[1].free()
    sb = obj(co, 'Scissors B', me)
    sb.parent = rig
    sb.parent_type = 'BONE'
    sb.parent_bone = sa.parent_bone
    sb.matrix_parent_inverse = sa.matrix_parent_inverse.copy()
    sb.matrix_basis = sa.matrix_basis.copy()
    sb.hide_viewport = sa.hide_viewport
    sb.hide_render = sa.hide_render

# ---- the eyes' white highlights as an object of their own, so they go out while the eyes are shut ----
ey = bpy.data.objects['Eyes']
if bpy.data.objects.get('Eye glints') is None:
    parts = []
    for white in (False, True):
        bm = bmesh.new()
        bm.from_mesh(ey.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.material_index == 1) != white], context='FACES')
        parts.append(bm)
    parts[0].to_mesh(ey.data)
    parts[0].free()
    me = new_mesh('Eye glints', ['Ink', 'White'])
    parts[1].to_mesh(me)
    parts[1].free()
    gl = obj(co, 'Eye glints', me)
    gl.parent = rig
    gl.parent_type = 'BONE'
    gl.parent_bone = ey.parent_bone
    gl.matrix_parent_inverse = ey.matrix_parent_inverse.copy()
    gl.matrix_basis = unflat(ey['rest'])
    gl['rest'] = ey['rest']

# ---- the ribbon's flutter: shape keys a and b hold a wave along each piece a quarter-turn apart, so a = cos t,
# b = -sin t sends the wave from the cut to the free end; 0 and 0 is the ribbon as it hangs ----
rb = bpy.data.objects['Ribbon']
me = rb.data
if me.shape_keys is None:
    rb.shape_key_add(name='Basis', from_mix=False)
    ka = rb.shape_key_add(name='Flutter a', from_mix=False)
    kb = rb.shape_key_add(name='Flutter b', from_mix=False)
    vs = me.vertices
    rows = len(vs) // 4              # the strips are rows of four corners, piece after piece (s2_props)
    per = rows // 2
    A, B = [], []
    for r in range(rows):
        q = [vs[4 * r + k].co.copy() for k in range(4)]
        piece = r // per
        s = (r % per) / (per - 1)          # 0 at the cut, 1 at the free end
        nrm = (q[3] - q[0]).normalized()   # out of the ribbon's face
        wid = (q[1] - q[0]).normalized()   # across it
        amp = 0.010 * s ** 1.3
        ph = TAU * 1.1 * s + 1.9 * piece
        da = nrm * (amp * math.sin(ph)) + wid * (0.35 * amp * math.cos(ph))
        db = nrm * (amp * math.cos(ph)) - wid * (0.35 * amp * math.sin(ph))
        for k in range(4):
            A += list(q[k] + da)
            B += list(q[k] + db)
    ka.data.foreach_set('co', A)
    kb.data.foreach_set('co', B)
    for k in (ka, kb):
        k.slider_min = -1.0
    me.update()

# ---- the talking mouth on a frame at the mouth, so it can close up toward its top lip ----
mt = bpy.data.objects['Mouth talk']
if 'rest' not in mt:
    p, n = head_pt(0.0, MOUTH_Z)
    F = frame(p, n)
    mt.data.transform(F.inverted())
    mt.matrix_basis = F
    mt['rest'] = flat(F)

# ---- breathing scales the body bone; the head and the arms don't take its scale ----
ids = [i.identifier for i in bpy.types.Bone.bl_rna.properties['inherit_scale'].enum_items]
for n in ('head', 'upper_arm.L', 'upper_arm.R'):
    rig.data.bones[n].inherit_scale = 'NONE' if 'NONE' in ids else ids[-1]

# ---- the contact shadow as it is on the ground ----
for n in ('Shadow', 'Shadow L', 'Shadow R'):
    ob = bpy.data.objects[n]
    if 'base' not in ob:
        ob['base'] = [ob.scale.x, ob.scale.y, ob.color[3]]

print('anim parts done: scissors halves', len(sa.data.vertices), len(bpy.data.objects['Scissors B'].data.vertices),
      '| ribbon keys', [k.name for k in me.shape_keys.key_blocks], '| inherit', ids)
