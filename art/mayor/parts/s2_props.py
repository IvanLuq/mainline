# Step 2d, shapes: the props, each in its own space with its handle along local Z through the point a fist holds
# (PROP_GRIP). A signal paddle (green face, red back), a rolled-out map (three lines and their stations, no text),
# big ceremonial scissors with brass handles, and the red ribbon they have just cut, falling in two pieces.

co = bpy.data.collections['Hedley']
sc = bpy.data.scenes[SCN]
RX = Matrix.Rotation(R(90), 4, 'X')        # local Z -> -Y
RXB = Matrix.Rotation(R(-90), 4, 'X')      # local Z -> +Y

# ---- the signal paddle: the green face looks toward -Y ----
bm = bmesh.new()
tube(bm, [(0, 0, -0.035), (0, 0, 0.080)], 0.0075, seg=16)
v = torus(bm, 0.0082, 0.0038, Matrix.Translation((0, 0, 0.074)), 16, 8)
setmat(v, 4)
zc = 0.080 + 0.056
v = cyl(bm, 0.056, 0.0044, (0, 0, zc), 48, RX)
setmat(v, 1)
v = cyl(bm, 0.056, 0.0044, (0, 0, zc), 48, RXB)
setmat(v, 2)
v = torus(bm, 0.0565, 0.0047, Matrix.Translation((0, 0, zc)) @ RX, 48, 10)
setmat(v, 3)
to_mesh(bm, remesh('Paddle'), 50)

# ---- the map: rolled at the top (the end a fist holds) and at the bottom; it hangs along -X, printed on +Y ----
Z0, Z1, V0, V1 = 0.022, 0.172, 0.008, 0.118


def sheet(u, v, off=0.0):
    return Vector((-v, 0.006 * math.sin(math.pi * (v - V0) / (V1 - V0)) + off, u))


bm = bmesh.new()
NU, NW = 10, 12
Fr = [[bm.verts.new(sheet(Z0 + (Z1 - Z0) * i / NU, V0 + (V1 - V0) * k / NW, 0.0006)) for k in range(NW + 1)]
      for i in range(NU + 1)]
Bk = [[bm.verts.new(sheet(Z0 + (Z1 - Z0) * i / NU, V0 + (V1 - V0) * k / NW, -0.0006)) for k in range(NW + 1)]
      for i in range(NU + 1)]
fs = []
for i in range(NU):
    for k in range(NW):
        fs.append(bm.faces.new((Fr[i][k], Fr[i + 1][k], Fr[i + 1][k + 1], Fr[i][k + 1])))
        fs.append(bm.faces.new((Bk[i][k + 1], Bk[i + 1][k + 1], Bk[i + 1][k], Bk[i][k])))
    for k in (0, NW):
        fs.append(bm.faces.new((Fr[i][k], Bk[i][k], Bk[i + 1][k], Fr[i + 1][k])))
for i in (0, NU):
    for k in range(NW):
        fs.append(bm.faces.new((Fr[i][k], Fr[i][k + 1], Bk[i][k + 1], Bk[i][k])))
bmesh.ops.recalc_face_normals(bm, faces=fs)
for x in (0.0, -(V1 + 0.004)):   # the paper rolls, white, on brass-knobbed rods
    v = tube(bm, [(x, 0, Z0), (x, 0, Z1)], 0.0085, seg=20)
    setmat(v, 1)
v = tube(bm, [(0, 0, -0.016), (0, 0, Z1 + 0.010)], 0.0052, seg=14)
setmat(v, 2)
for x, z in ((0.0, Z1 + 0.012), (-(V1 + 0.004), Z0 - 0.006), (-(V1 + 0.004), Z1 + 0.006)):
    v = ellipsoid(bm, (0.0078, 0.0078, 0.0078), Matrix.Translation((x, 0, z)), 16, 8)
    setmat(v, 2)


def mapline(uv, k, w=0.0058):
    pts = [sheet(u, v, 0.0011) for u, v in uv]
    tans = [(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
    vs = strip(bm, pts, [Vector((0, 1, 0)).cross(t) for t in tans], w, 0.0008)
    setmat(vs, k)


def densify(uv, n=6):
    out = []
    for a, b in zip(uv, uv[1:]):
        for i in range(n):
            out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    out.append(uv[-1])
    return out


mapline(densify([(0.034, 0.055), (0.160, 0.055)]), 3)                     # blue main line
mapline(densify([(0.062, 0.055), (0.084, 0.085), (0.160, 0.085)]), 4)     # green branch
mapline(densify([(0.112, 0.020), (0.112, 0.102)]), 5)                     # amber, crossing both
for u, v, k in ((0.040, 0.055, 1), (0.062, 0.055, 1), (0.112, 0.055, 1), (0.152, 0.055, 7), (0.112, 0.085, 1),
                (0.152, 0.085, 1), (0.112, 0.026, 1), (0.112, 0.097, 1)):
    p = sheet(u, v, 0.0011)
    vs = cyl(bm, 0.0068, 0.0009, p, 24, RXB)
    setmat(vs, 6)
    vs = cyl(bm, 0.0046 if k == 1 else 0.0052, 0.0013, p + Vector((0, 0.0008, 0)), 24, RXB)
    setmat(vs, k)
to_mesh(bm, remesh('Map'), 50)

# ---- the scissors: blades along +X opening up and down, rings round Z, held between the rings ----
bm = bmesh.new()
for up in (1, -1):
    z = 0.0018 * up
    old = set(bm.verts)
    v = prism(bm, hull([(-0.004, 0, 0.0095), (0.06, 0.0015 * up, 0.0072), (0.146, 0, 0.0022)], 24), 0.0032, z - 0.0016)
    bevel(bm, 0.0011, 2, 40, v)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(R(13 * up), 3, 'Z'),
                     verts=[q for q in bm.verts if q not in old])
    v = tube(bm, [(-0.004, -0.004 * up, z), (-0.024, -0.014 * up, z), (-0.038, -0.022 * up, z)], 0.0045, seg=12)
    setmat(v, 1)
    v = torus(bm, 0.0172, 0.0052, Matrix.Translation((-0.052, -0.031 * up, z)), 28, 10)
    setmat(v, 1)
v = cyl(bm, 0.0058, 0.010, (0, 0, -0.005), 24)
setmat(v, 1)
bevel(bm, 0.0012, 2, 40, v)
to_mesh(bm, remesh('Scissors'), 40)

# ---- the ribbon, just cut in the gap between the blades: two pieces, one each side of the blades, leaving the gap
# and falling apart. Built for the ribbon pose, which holds the blades RIBBON_UP above level, so 'down' and 'across'
# here are the picture's down and right in that pose. ----
bm = bmesh.new()
t = R(RIBBON_UP)
DN, AC, CUT = Vector((-math.sin(t), -math.cos(t), 0)), Vector((math.cos(t), -math.sin(t), 0)), Vector((0.100, 0, 0))
# (across, down) from the cut, and the twist in degrees: each piece starts in the gap and falls its own way
PIECES = ((1, [(-0.008, 0.004), (-0.016, 0.014), (-0.022, 0.030), (-0.024, 0.050), (-0.020, 0.070), (-0.016, 0.090),
               (-0.018, 0.108), (-0.024, 0.124)], [0, 25, 55, 70, 55, 25, 0, -10]),
          (-1, [(0.010, 0.002), (0.022, 0.008), (0.034, 0.020), (0.042, 0.036), (0.046, 0.056), (0.044, 0.076),
                (0.040, 0.094), (0.040, 0.108)], [20, 10, -15, -45, -60, -45, -20, 0]))
for zs, path, twist in PIECES:        # the front piece (zs 1) passes in front of the lower blade, the other behind it
    pts = [CUT + AC * a + DN * d + Vector((0, 0, 0.011 * zs)) for a, d in path]
    pts[0].z = 0.004 * zs
    P = catmull(pts, 4)
    tw = catmull([(i, w, 0) for i, w in enumerate(twist)], 4)
    W = [AC * math.cos(R(q[1])) + Vector((0, 0, math.sin(R(q[1])))) for q in tw]
    strip(bm, P, W, 0.020, 0.0016)
obj(co, 'Ribbon', to_mesh(bm, new_mesh('Ribbon', ['Red']), 50), prop_show('Ribbon'))

show(sc, ['Paddle', 'Map', 'Scissors', 'Ribbon'], 1.2)
print('props done')
