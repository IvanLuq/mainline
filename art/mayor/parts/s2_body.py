# Step 2b, shapes: the long pear-shaped coat, its white shirt collar, two rows of brass buttons, the chain of office
# with its round brass medallion and big red dot, sleeves with round shoulders, slate trousers, round ink shoes.

co = bpy.data.collections['Hedley']
sc = bpy.data.scenes[SCN]

bm = bmesh.new()
lathe(bm, PROF, 72, YS, True)
to_mesh(bm, remesh('Coat'), 70)

# the shirt collar: two rounded points under the chin
bm = bmesh.new()
for s in (1, -1):
    p, n = coat_front(s * 0.018, 0.274, 0.0012)
    old = set(bm.verts)
    v = prism(bm, hull([(-0.010 * s, 0.006, 0.003), (0.014 * s, 0.005, 0.003), (0.010 * s, -0.017, 0.0042)], 16), 0.0038,
              -0.001)
    bevel(bm, 0.0013, 2, 40, v)
    bmesh.ops.transform(bm, matrix=frame(p, n), verts=[q for q in bm.verts if q not in old])
obj(co, 'Collar', to_mesh(bm, new_mesh('Collar', ['White']), 40))

bm = bmesh.new()
for x in (0.040, -0.040):
    for z in (0.118, 0.150, 0.182):
        p, n = coat_front(x, z)
        ellipsoid(bm, (0.0088, 0.0088, 0.0042), frame(p, n) @ Matrix.Translation((0, 0, 0.0012)), 24, 12)
obj(co, 'Buttons', to_mesh(bm, new_mesh('Buttons', ['Brass']), 80))

# ---- the chain of office: oval links, every other one standing, resting on the coat ----
dense = catmull([coat_ring(phi, z)[0] for phi, z in CHAIN_PATH], 12, closed=True)
P, N = [], []
for q in dense:
    q = Vector(q)
    p, n = coat_ring(math.degrees(math.atan2(q.x, -(q.y - belly(q.z)) / YS)), q.z, 0.0042)
    P.append(p)
    N.append(n)
L = [0.0]
for i in range(len(P)):
    L.append(L[-1] + (P[(i + 1) % len(P)] - P[i]).length)
count = int(L[-1] / 0.0105)
bm = bmesh.new()
j = 0
for k in range(count):
    at = L[-1] * k / count
    while L[j + 1] < at:
        j += 1
    t = (at - L[j]) / (L[j + 1] - L[j])
    a, b = P[j], P[(j + 1) % len(P)]
    tan = (b - a).normalized()
    nrm = N[j].lerp(N[(j + 1) % len(P)], t)
    nrm = (nrm - tan * tan.dot(nrm)).normalized()
    zax = nrm if k % 2 == 0 else tan.cross(nrm)
    mx = Matrix((tan, zax.cross(tan), zax)).transposed().to_4x4()
    mx.translation = a.lerp(b, t)
    torus(bm, 0.0046, 0.0018, mx @ Matrix.Diagonal((1.35, 1.0, 1.0, 1.0)), 16, 8)
obj(co, 'Chain', to_mesh(bm, new_mesh('Chain', ['Brass']), 80))

# the medallion: round brass with a big domed red dot (HEAD, "you are here"), and a ring to hang it from
p, n = coat_front(0.0, MEDAL_Z, 0.0035)
bm = bmesh.new()
v = cyl(bm, 0.0255, 0.0046, (0, 0, -0.0008), 48)
setmat(v, 2)
bevel(bm, 0.0015, 3, 40, v)
v = ellipsoid(bm, (0.0158, 0.0158, 0.0034), Matrix.Translation((0, 0, 0.0036)), 40, 16)
v = torus(bm, 0.0046, 0.0016, Matrix.Translation((0, 0.0300, 0.0015)) @ Matrix.Rotation(R(90), 4, 'Y'), 16, 8)
setmat(v, 2)
bmesh.ops.transform(bm, matrix=frame(p, n), verts=bm.verts[:])
to_mesh(bm, remesh('Medallion'), 40)
ob = bpy.data.objects['Medallion']
ob.matrix_basis = Matrix()

# ---- sleeves: a ball at the shoulder and at the wrist, so the joints stay round when the arm turns ----
r0, r1 = SLV
LA = UA + FA
prof = [(-r0 * math.cos(math.pi / 2 * k / 6), r0 * math.sin(math.pi / 2 * k / 6)) for k in range(7)]
prof += [(LA * i / 34, r0 + (r1 - r0) * i / 34) for i in range(1, 35)]
prof += [(LA + r1 * math.sin(math.pi / 2 * k / 6), r1 * math.cos(math.pi / 2 * k / 6)) for k in range(1, 7)]
for side in 'LR':
    A = rest_arm(side)
    d = A['d']
    q = d.to_track_quat('Z', 'Y')
    mx = q.to_matrix().to_4x4()
    mx.translation = A['S']
    bm = bmesh.new()
    lathe(bm, prof, 24, 1.0, False, mx)
    to_mesh(bm, remesh('Sleeve ' + side), 70)

# ---- legs and shoes ----
for side in 'LR':
    s = 1 if side == 'L' else -1
    bm = bmesh.new()
    tube(bm, [(s * FEET, -0.004, 0.034), (s * FEET, -0.004, 0.100)], 0.0235, 0.025, seg=24)
    to_mesh(bm, remesh('Leg ' + side), 70)
    bm = bmesh.new()
    vs = ellipsoid(bm, (0.031, 0.049, 0.030), Matrix.Translation((0, 0, 0.030)), 40, 20)
    for v in vs:
        x, y, z = v.co
        f = max(-y / 0.049, 0.0)          # a rounder, higher toe
        x *= 1 + 0.14 * f
        z = 0.030 + (z - 0.030) * (1 + 0.08 * f)
        if z < 0.008:                     # a flat sole
            z = 0.008 - (0.008 - z) * 0.25
        v.co = (x, y, z - 0.006)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((s * FEET, -0.016, 0)) @ Matrix.Rotation(R(8 * s), 4, 'Z'), verts=vs)
    to_mesh(bm, remesh('Shoe ' + side), 70)

show(sc, ['Coat', 'Collar', 'Buttons', 'Chain', 'Medallion', 'Sleeve L', 'Sleeve R', 'Leg L', 'Leg R', 'Shoe L', 'Shoe R'])
print('body done')
