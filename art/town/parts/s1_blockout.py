# Step 1, blockout: a clean scene, named materials in clay, the base (plinth, harbour, hub, tracks, stations, lots,
# roads) and every building and landmark as a plain volume on its lot, so the skyline can be judged first.

# ---- start from nothing (only what this build made) ----
win = bpy.context.window
keep = next((s for s in bpy.data.scenes if s.name != SCENE), None) or bpy.data.scenes.new('Scene')
if win:
    win.scene = keep
old = bpy.data.scenes.get(SCENE)
if old:
    bpy.data.scenes.remove(old)
for blocks in (bpy.data.objects, bpy.data.collections, bpy.data.meshes, bpy.data.curves, bpy.data.materials,
               bpy.data.lights, bpy.data.cameras, bpy.data.worlds):
    for b in list(blocks):
        if b.name.startswith('Town '):
            blocks.remove(b)

# ---- materials: named now, in clay; step 3 gives them their colours ----
for n in list(PAL) + ['Glow', 'Halo']:
    m = bpy.data.materials.new('Town ' + n)
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = lin(CLAY)
    bsdf.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)

# ---- the scene and its collections ----
sc = bpy.data.scenes.new(SCENE)
if win:
    win.scene = sc
top = sc.collection
BASE = coll('Town Base', top)
BLD = coll('Town Buildings', top)
LMK = coll('Town Landmarks', top)
SITE = coll('Town Site', top)
PINC = coll('Town Pin', top)
HALLC = coll('Town Hall', top)

LZ = PT + LH          # where buildings stand
WX0, WY0, WX1, WY1 = WATER
WZ = PT - 0.009       # water surface
FZ = PT - 0.022       # basin floor


def mesh(name, slots):
    me = bpy.data.meshes.new(name)
    for s in slots:
        me.materials.append(M(s))
    return me


# ---- plinth: a rounded slab with a harbour basin cut into its back-left corner ----
outline = rrect(W, D, PR, 10)
inw = [(x < WX1 and y > WY0) for x, y in outline]
land, basin, done = [], [], False
for p, inside in zip(outline, inw):
    if inside:
        basin.append(p)
        if not done:
            land += [(WX1, D / 2), (WX1, WY0), (-W / 2, WY0)]
            done = True
    else:
        land.append(p)
water = [(-W / 2, WY0), (WX1, WY0), (WX1, D / 2)] + basin

bm = bmesh.new()
v = prism(bm, land, PT)
bm.normal_update()
for f in faces_of(v):
    f.material_index = 0 if f.normal.z > 0.9 else 1
es = [e for e in bm.edges if min(q.co.z for q in e.verts) > PT - 1e-6 and e.calc_face_angle(0) > R(60)]
bmesh.ops.bevel(bm, geom=es, offset=0.012, segments=4, profile=0.5, affect='EDGES', clamp_overlap=True, material=0)
v = prism(bm, water, FZ)
setmat(v, 1)
put(BASE, 'Town Plinth', to_mesh(bm, mesh('Town Plinth', ['Top', 'Side'])))

# water surface, and a low breakwater along the outer edge of the basin
bm = bmesh.new()
prism(bm, water, WZ - FZ, FZ)
put(BASE, 'Town Water', to_mesh(bm, mesh('Town Water', ['Water'])))

cx, cy = -W / 2 + PR, D / 2 - PR
outer = [(WX1, D / 2)] + basin + [(-W / 2, WY0)]


def inward(p, t=0.032):
    x, y = p
    if x <= cx and y >= cy:   # on the corner arc
        k = (PR - t) / PR
        return (cx + (x - cx) * k, cy + (y - cy) * k)
    return (x, y - t) if y > cy else (x + t, y)


inner = [inward(p) for p in outer]
bm = bmesh.new()
n = len(outer)
L = [[bm.verts.new((p[0], p[1], z)) for p in pts] for pts, z in
     ((outer, FZ), (outer, PT - 0.003), (inner, PT - 0.003), (inner, FZ))]
for k in range(3):
    A, B = L[k], L[k + 1]
    for i in range(n - 1):
        bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
bm.faces.new([L[k][0] for k in range(4)])
bm.faces.new([L[k][-1] for k in range(4)][::-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
bevel(bm, 0.006, 3, ang=60)
put(BASE, 'Town Breakwater', to_mesh(bm, mesh('Town Breakwater', ['Top'])))

# ---- Central Station: a big round platform, its top ringed with the seven line colours ----
HUBH = 0.026
bm = bmesh.new()
v = ring(bm, HUBR - 0.03, HUBR, HUBH - 0.002, n=96)
setmat(v, 1)
bevel(bm, 0.004, 3, verts=v)
v = cyl(bm, HUBR - 0.029, HUBH, seg=96)
bevel(bm, 0.002, 2, verts=v)
k = 0
for key, name, col, ids in LINES:
    a0 = R(90) + 2 * math.pi * k / 7 + 0.05
    a1 = R(90) + 2 * math.pi * (k + 1) / 7 - 0.05
    setmat(ring(bm, 0.115, 0.142, 0.003, HUBH, n=16, a0=a0, a1=a1), 2 + k)
    k += 1
put(BASE, 'Town Central Station', to_mesh(bm, mesh('Town Central Station', ['White', 'Ink'] + [MAT[k] for k, *_ in LINES])),
    (HUB[0], HUB[1], PT))

# ---- tracks: a rounded flat bar along each line, a round cap at its end ----
pc = bpy.data.curves.new('Town Track profile', 'CURVE')
sp = pc.splines.new('POLY')
pp = rrect(TW, TT, 0.003, 3)
sp.points.add(len(pp) - 1)
for p, q in zip(sp.points, pp):
    p.co = (q[0], q[1], 0, 1)
sp.use_cyclic_u = True
prof = bpy.data.objects.new('Town Track profile', pc)
prof.use_fake_user = True

bm = bmesh.new()
cyl(bm, TW / 2, TT, seg=24)
bevel(bm, 0.0025, 3)
capme = to_mesh(bm, bpy.data.meshes.new('Town Track cap'))

for key, name, col, ids in LINES:
    pts = P['tracks'][key]
    cu = bpy.data.curves.new('Town Track ' + key, 'CURVE')
    cu.dimensions = '3D'
    cu.twist_mode = 'Z_UP'
    s = cu.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (q[0], q[1], TZ, 1.0)
    cu.bevel_mode = 'OBJECT'
    cu.bevel_object = prof
    cu.use_fill_caps = True
    cu.materials.append(M(MAT[key]))
    put(BASE, 'Town Track ' + key, cu)
    cap = put(BASE, 'Town Track ' + key + ' end', capme.copy(), (pts[-1][0], pts[-1][1], TZ - TT / 2))
    cap.data.name = 'Town Track ' + key + ' end'
    cap.data.materials.append(M(MAT[key]))

# ---- stations: the dioramas' station, smaller: a white drum in a thick ink ring ----
bm = bmesh.new()
v = ring(bm, SR * 0.71, SR, SH - 0.002, n=48)
setmat(v, 1)
bevel(bm, 0.0025, 3, verts=v)
v = cyl(bm, SR * 0.72, SH, seg=48)
bevel(bm, 0.001, 2, verts=v)
stme = to_mesh(bm, mesh('Town Station', ['White', 'Ink']))
for s in P['stations']:
    put(BASE, 'Town Station ' + s['id'], stme, (s['pos'][0], s['pos'][1], PT))


# ---- lots: low rounded slabs, one per station and one per landmark ----
def slab(name, sx, sy, at, h=LH, r=0.026, mat='Light'):
    bm = bmesh.new()
    v = prism(bm, rrect(sx, sy, r, 5), h)
    bevel(bm, 0.0025, 2, verts=v, ang=60)
    return put(BASE, name, to_mesh(bm, mesh(name, [mat])), (at[0], at[1], PT))


for L in P['lots']:
    sx, sy = lot_xy(L)
    slab('Town Lot ' + L['id'], sx, sy, L['pos'])
for key, m in P['marks'].items():
    sx, sy = m['size']
    if key == 'remote':   # the ship's berth: a pontoon frame on the water
        bm = bmesh.new()
        for dx, dy, w, d in ((0, sy / 2 + 0.012, sx + 0.06, 0.024), (sx / 2 + 0.018, 0, 0.024, sy + 0.048)):
            vv = prism(bm, rrect(w, d, 0.008, 3), 0.008, WZ - 0.003)
            vv = [q for q in vv]
            bmesh.ops.translate(bm, vec=(dx, dy, 0), verts=vv)
        bevel(bm, 0.002, 2, ang=60)
        put(BASE, 'Town Lot L remote', to_mesh(bm, mesh('Town Lot L remote', ['Light'])), (m['pos'][0], m['pos'][1], 0))
    else:
        slab('Town Lot L ' + key, sx, sy, m['pos'])

# ---- roads: two avenues between the rows, flat, under the tracks ----
ya = (Y0 + DIST['basics']['off'] + 0.12 + Y1 - DIST['rewrite']['off'] - 0.135) / 2
yb = (Y1 + DIST['rewrite']['off'] + 0.135 + Y2 - DIST['remote']['off'] - 0.13) / 2
ROADS = [(-1.62, ya, SQUARE[0] + 0.02, ya), (SQUARE[2] - 0.02, ya, 1.62, ya), (-1.62, yb, -0.50, yb), (0.50, yb, 1.62, yb)]
for i, (x0, y0, x1, y1) in enumerate(ROADS):
    slab(f'Town Road {i + 1}', abs(x1 - x0) + 0.05, 0.05, ((x0 + x1) / 2, (y0 + y1) / 2), h=0.003, r=0.024)

# ---- the civic square beside the hub: the Town Hall stands on its back half, a low fountain in the plaza ----
x0, y0, x1, y1 = SQUARE
slab('Town Square', x1 - x0, y1 - y0, ((x0 + x1) / 2, (y0 + y1) / 2), h=0.004, r=0.03, mat='White')
FX, FY = (x0 + x1) / 2, (y0 + HALL[1]) / 2
bm = bmesh.new()
v = ring(bm, 0.036, 0.048, 0.014, n=48)
bevel(bm, 0.003, 3, verts=v)
setmat(cyl(bm, 0.037, 0.009, seg=48), 1)
setmat(cyl(bm, 0.008, 0.02, seg=16), 0)
put(BASE, 'Town Fountain', to_mesh(bm, mesh('Town Fountain', ['Top', 'Water'])), (FX, FY, PT + 0.004))

# ---- blockout of the buildings: one plain volume per lot, taller towards the back ----
HB = {'basics': 0.15, 'branches': 0.12, 'rewrite': 0.2, 'undo': 0.24, 'pro': 0.26, 'remote': 0.2, 'github': 0.38}
HL = {'basics': 0.36, 'branches': 0.22, 'rewrite': 0.5, 'undo': 0.55, 'pro': 0.34, 'remote': 0.26, 'github': 0.42}


def lotcoll(name, parent):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


for L in P['lots']:
    sx, sy = lot_xy(L)
    h = HB[L['line']] * (0.85 + 0.3 * ((L['n'] * 37) % 10) / 10)
    if L['id'] == 'rush-hour':
        h = 0.8
    c = lotcoll('Town Set ' + L['id'], BLD)
    bm = bmesh.new()
    box(bm, sx * 0.72, sy * 0.72, h)
    put(c, 'Town B ' + L['id'], to_mesh(bm, mesh('Town B ' + L['id'], ['Top'])), (L['pos'][0], L['pos'][1], LZ))
for key, m in P['marks'].items():
    c = lotcoll('Town Mark ' + key, LMK)
    bm = bmesh.new()
    box(bm, m['size'][0] * 0.8, m['size'][1] * 0.8, HL[key])
    z = WZ if key == 'remote' else LZ
    put(c, 'Town L ' + key, to_mesh(bm, mesh('Town L ' + key, ['Top'])), (m['pos'][0], m['pos'][1], z))

hx0, hy0, hx1, hy1 = HALL
bm = bmesh.new()
box(bm, hx1 - hx0, hy1 - hy0, 0.17, ((hx0 + hx1) / 2, (hy0 + hy1) / 2, 0))
box(bm, 0.08, 0.08, 0.36, (HALL_TOWER[0], HALL_TOWER[1], 0))
put(HALLC, 'Town Hall', to_mesh(bm, mesh('Town Hall', ['Top'])), (0, 0, PT + 0.004))

show()
print('blockout done:', len(P['lots']), 'lots,', len(P['marks']), 'landmarks,', len(sc.objects), 'objects')
