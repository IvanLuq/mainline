# Set A, step 1, blockout: the new kit pieces as plain volumes (new materials in clay) and the ten new
# dioramas laid out (07-16). Runs after s1-s4: the first six and their kit stay as they are.

# ---- start from nothing (only what this set made) ----
win = bpy.context.window
if win and win.scene.name in SCENES_A + ['00-kit-more']:
    win.scene = bpy.data.scenes['00-kit']
for blocks in (bpy.data.objects, bpy.data.scenes, bpy.data.collections, bpy.data.meshes, bpy.data.curves,
               bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for b in list(blocks):
        if ours_a(b.name):
            blocks.remove(b)

# ---- new materials: named now, in clay; step 3 gives them their colours ----
for n in PAL_A:
    m = bpy.data.materials.new('M ' + n)
    bsdf = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = lin(CLAY)
    bsdf.inputs['Roughness'].default_value = 0.7
    m.diffuse_color = lin(CLAY)
    if n in ('Glass', 'Scan'):
        bsdf.inputs['Alpha'].default_value = 0.0


# ---- the new kit, as plain volumes at their real size ----
def blockout_a(n, bm):
    if n == 'Signal': cyl(bm, 0.005, 0.15); box(bm, 0.034, 0.022, 0.066, (0, 0, 0.15))
    elif n == 'BarrierPost': box(bm, 0.026, 0.026, 0.062)
    elif n == 'BarrierArm': box(bm, 0.17, 0.008, 0.012, (0.085, 0, -0.006))
    elif n == 'Canopy':
        for sx in (-1, 1):
            for sy in (-1, 1):
                cyl(bm, 0.004, 0.17, (sx * 0.085, sy * 0.065, 0), seg=12)
        box(bm, 0.19, 0.17, 0.01, (0, 0, 0.17))
    elif n == 'BufferStop': box(bm, 0.03, 0.06, 0.026, (0.015, 0, 0))
    elif n == 'Crane':
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(bm, 0.014, 0.014, 0.30, (sx * 0.045, sy * 0.25, 0))
        box(bm, 0.06, 0.53, 0.024, (0, 0, 0.276))
    elif n == 'Hoist': box(bm, 0.064, 0.04, 0.018); box(bm, 0.07, 0.024, 0.112, (0, 0, -0.112))
    elif n == 'LampPost': cyl(bm, 0.004, 0.15, seg=12); sphere(bm, 0.018, (0, 0, 0.168))
    elif n == 'Magnifier': ring(bm, 0.068, 0.084, 0.014, -0.007)
    elif n == 'StarPole': cyl(bm, 0.005, 0.30, seg=12); box(bm, 0.09, 0.012, 0.086, (0, 0, 0.297))
    elif n == 'GiftBox': box(bm, 0.056, 0.056, 0.046)
    elif n == 'Booth': box(bm, 0.09, 0.075, 0.095)
    elif n == 'TickLamp': cyl(bm, 0.003, 0.022, seg=12); cyl(bm, 0.022, 0.012, (0, 0.006, 0.044), rot=Matrix.Rotation(R(90), 4, 'X'))
    elif n == 'Gantry':
        for sy in (-1, 1):
            box(bm, 0.022, 0.022, 0.20, (0, sy * 0.125, 0))
        box(bm, 0.032, 0.29, 0.034, (0, 0, 0.20))
    elif n == 'Scan': box(bm, 0.001, 0.22, 0.20)


for n, slots in SLOTS_A.items():
    me = bpy.data.meshes.new('KIT ' + n)
    for s in slots:
        me.materials.append(M(s))
    bm = bmesh.new()
    blockout_a(n, bm)
    to_mesh(bm, me)
    me.use_fake_user = True

# ---- 07 rebase: main moved on two stations; the green branch is lifted off (a ghost stays) and set down
#      again from the end of main ----
sc, co = scene('07-rebase')
put(co, '07 Plinth', plinth('07 Plinth', 1.44, 0.50, PT), (0.12, 0.01, 0))
B = [(-0.50 + 0.2 * i, 0.13) for i in range(5)]
Go = [(-0.06, -0.11), (0.14, -0.11)]
Gn = [(0.54, -0.11), (0.74, -0.11)]
track(co, '07 Track blue', [B[0], B[-1]], 'Blue')
ghost(track(co, '07 Track ghost', bez(B[1], (-0.23, 0.06), (-0.16, -0.11), Go[0]) + [Go[1]], 'Ghost', z=TZ - 0.0002))
for k in (1, 2):
    ghost(bpy.data.objects[f'07 Track ghost cap {k}'])
track(co, '07 Track green', bez(B[4], (0.37, 0.06), (0.44, -0.11), Gn[0]) + [Gn[1]], 'Green', z=TZ - 0.0002)
stations(co, '07 blue', B)
for i, (x, y) in enumerate(Go):
    ghost(put(co, f'07 ghost Station {i + 1}', ME('Station'), (x, y, PT)))
put(co, '07 green Station 1', ME('Station'), (Gn[0][0], Gn[0][1], PT))
put(co, '07 green Station 2', ME('Station'), (Gn[1][0], Gn[1][1], PT + 0.11), rot=(R(-7), R(5), 0))
for i, x in enumerate((0.235, 0.29, 0.345)):
    put(co, f'07 Chevron {i + 1}', ME('Chevron'), (x, -0.11, PT), mats={0: 'Green'}).scale = (1.25, 1.25, 1)

# ---- 08 conflict: blue and green meet at a junction; a signal shows amber, a barrier is down,
#      a blue and a green crate wait ----
sc, co = scene('08-conflict')
put(co, '08 Plinth', plinth('08 Plinth', 1.0, 0.46, PT))
J = (0.20, 0.0)
Bp = [(-0.38, 0.10), (-0.14, 0.10)]
Gp = [(-0.38, -0.10), (-0.14, -0.10)]
cb = (Bp[1], (0.0, 0.10), (0.08, 0.04), J)
cg = (Gp[1], (0.0, -0.10), (0.08, -0.04), J)
track(co, '08 Track blue', [Bp[0]] + bez(*cb) + [(0.43, 0.0)], 'Blue')
track(co, '08 Track green', [Gp[0]] + bez(*cg), 'Green', z=TZ - 0.0002)
stations(co, '08 blue', Bp)
stations(co, '08 green', Gp)
put(co, '08 Junction', ME('Junction'), (J[0], J[1], PT))
post = put(co, '08 Barrier post', ME('BarrierPost'), (0.345, -0.085, PT), rz=R(90))
put(co, '08 Barrier arm', ME('BarrierArm'), (0, -0.017, 0.05), parent=post)
put(co, '08 Signal', ME('Signal'), (0.25, 0.13, PT), rz=AZ).scale = (1.35, 1.35, 1.35)
for nm, c, colour in (('blue', cb, 'Blue'), ('green', cg, 'Green')):
    (x, y), a = bezat(*c, 0.40)
    wagon(co, f'08 Wagon {nm}', x, y, PT + 0.010, rz=a, crate=colour)

# ---- 09 stash: a dead-end siding beside main; a wagon with an open crate parked under a canopy ----
sc, co = scene('09-stash')
put(co, '09 Plinth', plinth('09 Plinth', 1.0, 0.46, PT))
B = [(-0.38, 0.10), (-0.13, 0.10), (0.12, 0.10), (0.37, 0.10)]
track(co, '09 Track blue', [B[0], B[-1]], 'Blue')
track(co, '09 Track siding', bez(B[1], (-0.05, 0.10), (0.0, -0.10), (0.10, -0.10)) + [(0.33, -0.10)], 'Amber',
      z=TZ - 0.0002)
stations(co, '09 blue', B)
put(co, '09 Buffer stop', ME('BufferStop'), (0.352, -0.10, PT))
w = wagon(co, '09 Wagon', 0.22, -0.10, PT + 0.010, crate='Amber', kind='CrateOpen')
put(co, '09 Sheet', ME('SheetChanged'), (0.0, 0.004, 0.024 + 0.052), rot=(R(78), 0, R(-14)), parent=w)
put(co, '09 Canopy', ME('Canopy'), (0.22, -0.065, PT))

# ---- 10 reset: five stations, HEAD on the third; the last two and their track are ghosts ----
sc, co = scene('10-reset')
put(co, '10 Plinth', plinth('10 Plinth', 1.24, 0.38, PT))
xs = [-0.48, -0.24, 0.0, 0.24, 0.48]
track(co, '10 Track blue', [(xs[0], 0), (xs[2], 0)], 'Blue')
ghost(track(co, '10 Track ghost', [(xs[2], 0), (xs[4], 0)], 'Ghost', z=TZ - 0.0002))
for k in (1, 2):
    ghost(bpy.data.objects[f'10 Track ghost cap {k}'])
stations(co, '10', [(x, 0) for x in xs[:3]], crate='Blue')
for i, x in enumerate(xs[3:]):
    ghost(put(co, f'10 ghost Station {i + 4}', ME('Station'), (x, 0, PT)))
    ghost(put(co, f'10 ghost Crate {i + 4}', ME('Crate'), (x, 0, PT + ST)))
head(co, '10', xs[2], 0, PT + ST + CH)

# ---- 11 cherry-pick: a yellow gantry crane carries a copy of the green line's middle crate across to the
#      new station at the end of blue ----
sc, co = scene('11-cherry-pick')
put(co, '11 Plinth', plinth('11 Plinth', 0.98, 0.64, PT), (-0.06, 0, 0))
B = [(-0.42, 0.14), (-0.18, 0.14), (0.06, 0.14)]
G = [(-0.18, -0.14), (0.06, -0.14), (0.30, -0.14)]
track(co, '11 Track blue', [B[0], B[2]], 'Blue')
track(co, '11 Track green', bez(B[0], (-0.35, 0.07), (-0.28, -0.14), G[0]) + G[1:], 'Green', z=TZ - 0.0002)
stations(co, '11 blue', B)
stations(co, '11 green', G, crate='Green')
CH_H = 0.30
put(co, '11 Crane', ME('Crane'), (0.06, 0.0, PT))
put(co, '11 Hoist', ME('Hoist'), (0.06, 0.0, PT + CH_H))
put(co, '11 Crate copy', ME('Crate'), (0.06, 0.0, PT + CH_H - 0.112 - CH), mats={0: 'Green'})

# ---- 12 bisect: eight stations with a lamp each, four green then four amber; a magnifying glass hovers
#      over the boundary ----
sc, co = scene('12-bisect')
put(co, '12 Plinth', plinth('12 Plinth', 1.66, 0.40, PT))
xs = [-0.70 + 0.2 * i for i in range(8)]
track(co, '12 Track blue', [(xs[0], -0.02), (xs[-1], -0.02)], 'Blue')
stations(co, '12', [(x, -0.02) for x in xs])
for i, x in enumerate(xs):
    put(co, f'12 Lamp {i + 1}', ME('LampPost'), (x + 0.07, 0.085, PT), mats={2: 'LampGreen' if i < 4 else 'LampAmber'})
put(co, '12 Magnifier', ME('Magnifier'), (0.0, -0.03, PT + 0.16), rot=(R(-50), 0, AZ)).scale = (1.2, 1.2, 1.2)

# ---- 13 tags: the end of a line; a tall pole with a gold star marks the last station, a gift box on it ----
sc, co = scene('13-tags')
put(co, '13 Plinth', plinth('13 Plinth', 0.86, 0.40, PT), (0.03, 0.02, 0))
xs = [-0.28, -0.04, 0.20]
track(co, '13 Track blue', [(-0.36, 0), (xs[-1], 0)], 'Blue')
stations(co, '13', [(x, 0) for x in xs[:2]], crate='Blue')
stations(co, '13 last', [(xs[2], 0)])
put(co, '13 Gift box', ME('GiftBox'), (xs[2], 0, PT + ST), rz=R(-12))
put(co, '13 Star pole', ME('StarPole'), (xs[2] + 0.10, 0.075, PT), rz=AZ)

# ---- 14 pull request: green about to join blue; an inspector's booth with a raised barrier and a lit
#      green tick lamp ----
sc, co = scene('14-pull-request')
put(co, '14 Plinth', plinth('14 Plinth', 1.06, 0.52, PT), (0, 0.01, 0))
B = [(-0.40, 0.15), (-0.16, 0.15), (0.12, 0.15), (0.38, 0.15)]
G = [(-0.40, -0.12), (-0.16, -0.12)]
cg = (G[1], (-0.04, -0.12), (0.04, 0.0), B[2])
track(co, '14 Track blue', [B[0], B[-1]], 'Blue')
track(co, '14 Track green', [G[0]] + bez(*cg), 'Green', z=TZ - 0.0002)
stations(co, '14 blue', B)
stations(co, '14 green', G)
(x, y), a = bezat(*cg, 0.60)
post = put(co, '14 Barrier post', ME('BarrierPost'), (x + 0.045 * math.sin(a), y - 0.045 * math.cos(a), PT),
           rz=a + R(90))
put(co, '14 Barrier arm', ME('BarrierArm'), (0, -0.017, 0.05), rot=(0, R(-78), 0), parent=post)
put(co, '14 Booth', ME('Booth'), (0.22, -0.13, PT), rz=AZ)
put(co, '14 Tick lamp', ME('TickLamp'), (0.22, -0.13, PT + 0.100), rz=AZ)

# ---- 15 fork: the central station twice, magenta on the left, a smaller teal copy on the right, a wagon
#      with a crate on the bridge between ----
sc, co = scene('15-fork')
put(co, '15 Plinth left', plinth('15 Plinth left', 0.62, 0.50, RT), (-0.43, 0.05, 0))
put(co, '15 Plinth right', plinth('15 Plinth right', 0.50, 0.42, RT), (0.45, 0.05, 0))
put(co, '15 Building left', ME('Building'), (-0.43, 0.20, RT))
put(co, '15 Building right', ME('Building'), (0.45, 0.17, RT), mats={1: 'Teal'}).scale = (0.72, 0.72, 0.72)
L = [(-0.62, -0.07), (-0.43, -0.07), (-0.24, -0.07)]
Rr = [(0.30, -0.07), (0.45, -0.07), (0.60, -0.07)]
track(co, '15 Track left', [L[0], L[2]], 'Blue', z=RT + 0.005)
track(co, '15 Track right', [Rr[0], Rr[2]], 'Blue', z=RT + 0.005)
track(co, '15 Track bridge', [L[2], Rr[0]], 'Magenta', z=RT + 0.0048)
stations(co, '15 left', L, z=RT)
stations(co, '15 right', Rr, z=RT)
bm = bmesh.new()
box(bm, 0.36, 0.10, 0.03, (0.04, -0.07, RT - 0.0305))
for sx in (-1, 1):
    box(bm, 0.03, 0.06, RT - 0.03, (0.04 + sx * 0.06, -0.07, 0))
bm.normal_update()
for f in bm.faces:
    f.material_index = 0 if f.normal.z > 0.5 and f.calc_center_median().z > RT - 0.01 else 1
me = bpy.data.meshes.new('15 Bridge')
me.materials.append(M('Top'))
me.materials.append(M('Side'))
put(co, '15 Bridge', to_mesh(bm, me))
wagon(co, '15 Wagon', 0.04, -0.07, RT + 0.010, crate='Blue')

# ---- 16 ci: a short train of crates passes under a gantry of green lamps and a faint scanning plane ----
sc, co = scene('16-ci')
put(co, '16 Plinth', plinth('16 Plinth', 1.10, 0.42, PT))
track(co, '16 Track blue', [(-0.42, 0), (0.42, 0)], 'Blue')
stations(co, '16', [(-0.42, 0), (0.42, 0)])
put(co, '16 Gantry', ME('Gantry'), (0.10, 0, PT))
put(co, '16 Scan', ME('Scan'), (0.10, 0, PT)).visible_shadow = False
for i, x in enumerate((0.11, 0.0, -0.11)):
    wagon(co, f'16 Wagon {i + 1}', x, 0, PT + 0.010, crate='Blue')

# ---- the new kit on its own, for reuse ----
sc, co = scene('00-kit-more')
x = 0.0
for n in SLOTS_A:
    w = {'Crane': 0.16, 'Canopy': 0.24, 'Gantry': 0.10, 'Scan': 0.06}.get(n, 0.12)
    x += w / 2
    put(co, '0K ' + n, ME(n), (x, 0, 0.30 if n == 'Hoist' else (0.12 if n == 'Magnifier' else 0)),
        rot=(0, 0, AZ) if n in ('Signal', 'StarPole', 'Booth', 'TickLamp') else None)
    x += w / 2

show(bpy.data.scenes['00-kit-more'], 2.6)
print('set A blockout done:', [s.name for s in bpy.data.scenes])
