# Step 1, blockout: clean the last build, materials (in clay), the kit as plain volumes, the six dioramas laid out.

# ---- start from nothing (only what this build made) ----
win = bpy.context.window
keep = next((s for s in bpy.data.scenes if s.name not in SCENES), None) or bpy.data.scenes.new('Scene')
if win:
    win.scene = keep
for blocks in (bpy.data.objects, bpy.data.scenes, bpy.data.collections, bpy.data.meshes, bpy.data.curves,
               bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.worlds):
    for b in list(blocks):
        if b.name in SCENES or b.name.startswith(('KIT ', 'M ', 'ML ', 'CAM ', '0')):
            blocks.remove(b)

# ---- materials: named now, in clay; step 3 gives them their colours ----
for n in list(PAL) + ['Glow', 'Halo']:
    m = bpy.data.materials.new('M ' + n)
    bsdf = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = lin(CLAY)
    bsdf.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)
    if n == 'Halo':
        bsdf.inputs['Alpha'].default_value = 0.0

# ---- the kit, as plain volumes at their real size ----
SLOTS = {'Station': ['White', 'Ink'], 'Junction': ['White', 'Blue', 'Green'], 'Crate': ['Blue'],
         'CrateOpen': ['Blue'], 'Lid': ['Blue'], 'Sheet': ['White', 'Side', 'Amber', 'Top'],
         'SheetChanged': ['White', 'Side', 'Amber', 'Top'], 'Flag': ['Ink', 'Blue'], 'Pin': ['Red', 'White'],
         'GlowRing': ['Glow'], 'Halo': ['Halo'], 'Chevron': ['Side'], 'Bench': ['Side', 'Ink'],
         'Platform': ['White', 'Side', 'Ink'], 'Wagon': ['White', 'Ink'], 'Building': ['White', 'Magenta', 'Ink'],
         'Pillar': ['Side'], 'TrackCap': ['Blue']}
CHEV = [(0.022, 0), (-0.004, 0.028), (-0.018, 0.028), (0.008, 0), (-0.018, -0.028), (-0.004, -0.028)]


def blockout(n, bm):
    if n == 'Station': cyl(bm, 0.055, ST)
    elif n == 'Junction': cyl(bm, 0.08, ST)
    elif n in ('Crate', 'CrateOpen'): box(bm, 0.06, 0.06, CH)
    elif n == 'Lid': box(bm, 0.06, 0.06, 0.008)
    elif n.startswith('Sheet'): box(bm, 0.07, 0.095, 0.0015)
    elif n == 'Flag': cyl(bm, 0.004, 0.17); box(bm, 0.074, 0.002, 0.048, (0.041, 0, 0.118))
    elif n == 'Pin': cyl(bm, 0.001, 0.11, r2=0.03); sphere(bm, 0.04, (0, 0, 0.11))
    elif n == 'GlowRing': ring(bm, 0.064, 0.078, 0.002, 0.0008)
    elif n == 'Halo': cyl(bm, 0.15, 0.0004, (0, 0, 0.0004))
    elif n == 'Chevron': prism(bm, CHEV, 0.0025)
    elif n == 'Bench': box(bm, 0.26, 0.15, 0.07)
    elif n == 'Platform': box(bm, 0.24, 0.18, 0.028)
    elif n == 'Wagon': box(bm, 0.086, 0.06, 0.024)
    elif n == 'Building': box(bm, 0.34, 0.13, 0.13)
    elif n == 'Pillar': cyl(bm, 0.018, 1.0)
    elif n == 'TrackCap': cyl(bm, 0.018, 0.010)


for n, slots in SLOTS.items():
    me = bpy.data.meshes.new('KIT ' + n)
    for s in slots:
        me.materials.append(M(s))
    bm = bmesh.new()
    blockout(n, bm)
    to_mesh(bm, me)
    me.use_fake_user = True

pc = bpy.data.curves.new('KIT TrackProfile', 'CURVE')
sp = pc.splines.new('POLY')
pp = rrect(0.036, 0.010, 0.004, 3)
sp.points.add(len(pp) - 1)
for p, q in zip(sp.points, pp):
    p.co = (q[0], q[1], 0, 1)
sp.use_cyclic_u = True
bpy.data.objects.new('KIT TrackProfile', pc).use_fake_user = True


# ---- diorama helpers ----
def scene(name):
    sc = bpy.data.scenes.new(name)
    co = bpy.data.collections.new(name)
    sc.collection.children.link(co)
    return sc, co


def plinth(name, w, d, h, r=0.07):
    bm = bmesh.new()
    prism(bm, rrect(w, d, r), h)
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.9 else 1
    es = [e for e in bm.edges if min(v.co.z for v in e.verts) > h - 1e-6 and e.calc_face_angle(0) > R(60)]
    bmesh.ops.bevel(bm, geom=es, offset=0.008, segments=4, profile=0.5, affect='EDGES', clamp_overlap=True, material=0)
    me = bpy.data.meshes.new(name)
    me.materials.append(M('Top'))
    me.materials.append(M('Side'))
    return to_mesh(bm, me)


def stations(co, p, pts, z=PT, crate=None):
    for i, (x, y) in enumerate(pts):
        put(co, f'{p} Station {i + 1}', ME('Station'), (x, y, z))
        if crate:
            put(co, f'{p} Crate {i + 1}', ME('Crate'), (x, y, z + ST), mats={0: crate})


def head(co, p, x, y, zpin, zfloor=PT, k=1.0):
    put(co, p + ' HEAD pin', ME('Pin'), (x, y, zpin), rz=AZ)
    put(co, p + ' HEAD ring', ME('GlowRing'), (x, y, zfloor)).scale = (k, k, 1)
    put(co, p + ' HEAD halo', ME('Halo'), (x, y, zfloor)).scale = (k, k, 1)


def flag(co, name, x, y, colour, z=PT):
    put(co, name, ME('Flag'), (x, y, z), mats={1: colour})


# ---- 01 three areas: working folder, staging area, commit ----
sc, co = scene('01-three-areas')
put(co, '01 Plinth', plinth('01 Plinth', 1.30, 0.38, PT))
bx = -0.40
put(co, '01 Bench', ME('Bench'), (bx, 0.02, PT))
for i, (dx, dy, a, kind) in enumerate(((-0.08, 0.0, 12, 'Sheet'), (0.0, 0.014, -5, 'Sheet'),
                                       (0.08, -0.004, 16, 'SheetChanged'))):
    put(co, f'01 Sheet {i + 1}', ME(kind), (bx + dx, 0.02 + dy, PT + 0.07 + 0.0003 * i), rz=R(a))
PZ = PT + 0.028
put(co, '01 Platform', ME('Platform'), (0, 0, PT))
put(co, '01 Crate open', ME('CrateOpen'), (0.025, 0, PZ), rz=R(-8))
put(co, '01 Lid', ME('Lid'), (-0.04, 0.004, PZ + 0.002), rot=(R(4), R(-72), R(-8)))
put(co, '01 Sheet 4', ME('Sheet'), (0.025, 0.004, PZ + 0.052), rot=(R(78), 0, R(-14)))
put(co, '01 Sheet 5', ME('Sheet'), (-0.075, -0.01, PZ + 0.105), rot=(R(30), R(-38), R(12)))
track(co, '01 Track blue', [(0.27, 0), (0.56, 0)], 'Blue')
stations(co, '01', [(0.40, 0)], crate='Blue')
for i, x in enumerate((-0.215, -0.175, 0.175, 0.215)):
    put(co, f'01 Chevron {i + 1}', ME('Chevron'), (x, 0, PT))

# ---- 02 commits: four stations, four crates, HEAD on the last ----
sc, co = scene('02-commits')
put(co, '02 Plinth', plinth('02 Plinth', 1.06, 0.40, PT))
xs = [-0.36, -0.12, 0.12, 0.36]
track(co, '02 Track blue', [(xs[0], 0), (xs[-1], 0)], 'Blue')
stations(co, '02', [(x, 0) for x in xs], crate='Blue')
head(co, '02', xs[-1], 0, PT + ST + CH)

# ---- 03 branch: green curves out of the second blue station ----
sc, co = scene('03-branch')
put(co, '03 Plinth', plinth('03 Plinth', 1.06, 0.50, PT))
B = [(-0.40, 0.10), (-0.16, 0.10), (0.08, 0.10)]
G = [(0.10, -0.12), (0.34, -0.12)]
track(co, '03 Track blue', [B[0], B[2]], 'Blue')
track(co, '03 Track green', bez(B[1], (-0.09, 0.03), (0.0, -0.12), G[0]) + [G[1]], 'Green', z=TZ - 0.0002)
stations(co, '03 blue', B)
stations(co, '03 green', G)
flag(co, '03 Flag blue', B[2][0] + 0.085, B[2][1] + 0.03, 'Blue')
flag(co, '03 Flag green', G[1][0] + 0.085, G[1][1] + 0.03, 'Green')
head(co, '03', G[1][0], G[1][1], PT + ST)

# ---- 04 merge: blue and green side by side, joining at a junction ----
sc, co = scene('04-merge')
put(co, '04 Plinth', plinth('04 Plinth', 1.0, 0.46, PT))
J = (0.30, 0.0)
Bp = [(-0.36, 0.09), (-0.12, 0.09)]
Gp = [(-0.36, -0.09), (-0.12, -0.09)]
track(co, '04 Track blue', [Bp[0]] + bez(Bp[1], (0.05, 0.09), (0.17, 0.05), J), 'Blue')
track(co, '04 Track green', [Gp[0]] + bez(Gp[1], (0.05, -0.09), (0.17, -0.05), J), 'Green', z=TZ - 0.0002)
stations(co, '04 blue', Bp)
stations(co, '04 green', Gp)
put(co, '04 Junction', ME('Junction'), (J[0], J[1], PT))
head(co, '04', J[0], J[1], PT + ST, k=1.4)

# ---- 05 remote: your computer, a ramp, the shared server ----
sc, co = scene('05-remote')
RT = 0.17
put(co, '05 Plinth local', plinth('05 Plinth local', 0.58, 0.36, PT), (-0.51, 0, 0))
put(co, '05 Plinth server', plinth('05 Plinth server', 0.70, 0.54, RT), (0.43, 0.07, 0))
L = [(-0.72, 0.04), (-0.52, 0.04), (-0.32, 0.04)]
S = [(0.24, 0.04), (0.44, 0.04), (0.64, 0.04)]
track(co, '05 Track local', [L[0], L[2]], 'Blue')
track(co, '05 Track server', [S[0], S[2]], 'Blue', z=RT + 0.005)
stations(co, '05 local', L)
stations(co, '05 server', S, z=RT)
put(co, '05 Building', ME('Building'), (0.44, 0.225, RT))
x0, x1, y0, y1, th = -0.22, 0.08, -0.15, 0.10, 0.03
SL = math.atan2(RT - PT, x1 - x0)


def rampz(x):
    return PT + (RT - PT) * (x - x0) / (x1 - x0)


bm = bmesh.new()
vs = box(bm, 1, 1, 1, (0, 0, -0.5))
for v in vs:
    hi = v.co.x > 0
    v.co = Vector((x1 if hi else x0, y1 if v.co.y > 0 else y0, (RT if hi else PT) - (0 if v.co.z > 0 else th)))
bm.normal_update()
for f in bm.faces:
    f.material_index = 0 if f.normal.z > 0.5 else 1
me = bpy.data.meshes.new('05 Ramp')
me.materials.append(M('Top'))
me.materials.append(M('Side'))
put(co, '05 Ramp', to_mesh(bm, me))
px = (x0 + x1) / 2
pil = put(co, '05 Pillar', ME('Pillar'), (px, (y0 + y1) / 2, 0))
pil.scale = (1, 1, rampz(px) - th / math.cos(SL))
track(co, '05 Track push', [L[2], (x0, 0.04), (x1, 0.04, RT + 0.005), (S[0][0], 0.04, RT + 0.005)], 'Teal')
wx = x0 + (x1 - x0) * 0.55
wagon = put(co, '05 Wagon', ME('Wagon'), (wx, 0.04, rampz(wx) + 0.010), rot=(0, -SL, 0))
put(co, '05 Wagon crate', ME('Crate'), (0, 0, 0.024), mats={0: 'Blue'}, parent=wagon)
for i, t in enumerate((0.22, 0.5, 0.78)):
    x = x0 + (x1 - x0) * t
    put(co, f'05 Chevron {i + 1}', ME('Chevron'), (x, -0.09, rampz(x)), rot=(0, SL, math.pi), mats={0: 'Teal'})
put(co, '05 Chevron 4', ME('Chevron'), (0.15, -0.09, RT), rz=math.pi, mats={0: 'Teal'})
put(co, '05 Chevron 5', ME('Chevron'), (-0.29, -0.09, PT), rz=math.pi, mats={0: 'Teal'})

# ---- 06 network: three lines, a merge, a wagon on the move (hero) ----
sc, co = scene('06-network')
put(co, '06 Plinth', plinth('06 Plinth', 1.56, 0.68, PT), (0, 0.03, 0))
B = [(-0.60, 0.0), (-0.32, 0.0), (-0.04, 0.0), (0.24, 0.0)]
J = (0.56, 0.0)
G = [(-0.04, -0.22), (0.24, -0.22)]
T = [(-0.60, 0.26), (-0.32, 0.26), (-0.04, 0.26)]
track(co, '06 Track blue', [B[0], J], 'Blue')
track(co, '06 Track green', bez(B[1], (-0.23, -0.07), (-0.14, -0.22), G[0])
      + bez(G[1], (0.36, -0.22), (0.46, -0.06), J), 'Green', z=TZ - 0.0002)
track(co, '06 Track teal', [T[0]] + bez(T[2], (0.14, 0.26), (0.24, 0.14), B[3]), 'Teal', z=TZ - 0.0004)
stations(co, '06 blue', B[:3], crate='Blue')
stations(co, '06 blue end', [B[3]])
stations(co, '06 green', G, crate='Green')
stations(co, '06 teal', T)
put(co, '06 Junction', ME('Junction'), (J[0], J[1], PT))
head(co, '06', J[0], J[1], PT + ST, k=1.4)
flag(co, '06 Flag blue', J[0] + 0.11, J[1] + 0.04, 'Blue')
flag(co, '06 Flag teal', T[0][0] - 0.09, T[0][1] + 0.03, 'Teal')
wagon = put(co, '06 Wagon', ME('Wagon'), (-0.18, 0.26, PT + 0.010))
put(co, '06 Wagon crate', ME('Crate'), (0, 0, 0.024), mats={0: 'Blue'}, parent=wagon)

# ---- 00 kit: one of each piece, for reuse ----
sc, co = scene('00-kit')
x = 0.0
for n in ('Station', 'Junction', 'Crate', 'CrateOpen', 'Lid', 'Sheet', 'SheetChanged', 'Flag', 'Pin',
          'Chevron', 'Bench', 'Platform', 'Wagon', 'Building'):
    w = 0.40 if n == 'Building' else (0.30 if n in ('Bench', 'Platform') else 0.16)
    x += w / 2
    put(co, '00 ' + n, ME(n), (x, 0, 0), rz=AZ if n == 'Pin' else 0)
    x += w / 2
track(co, '00 Track', [(x + 0.05, 0), (x + 0.35, 0)], 'Blue', z=0.005)

show(bpy.data.scenes['01-three-areas'])
print('blockout done:', [s.name for s in bpy.data.scenes])
