# Step 2a, shapes: the head. A round head with ears; the face (dark eyes with a highlight, happy eyes, brows that tilt,
# a small nose, one mouth per expression); neat grey hair; and the peaked cap: red band, blue crown, ink peak, and a
# badge with the game's logo: a red map pin holding a white branching line with two ring stops, in a brass rim.

co = bpy.data.collections['Hedley']
sc = bpy.data.scenes[SCN]

bm = bmesh.new()
ellipsoid(bm, HR, Matrix.Translation(HC), 64, 40)
to_mesh(bm, remesh('Head'), 80)

bm = bmesh.new()
for s in (1, -1):
    p, n = head_ring(92 * s, 0.378, 0.001)
    ellipsoid(bm, (0.017, 0.025, 0.011), frame(p, n), 24, 12)
obj(co, 'Ears', to_mesh(bm, new_mesh('Ears', ['Skin']), 80))

p, n = head_pt(0.0, NOSE_Z, 0.0045)
bm = bmesh.new()
ellipsoid(bm, (0.0165, 0.0135, 0.013), frame(p, n), 24, 12)
obj(co, 'Nose', to_mesh(bm, new_mesh('Nose', ['Skin']), 80))

# ---- eyes: one object for both, so a glance moves them together ----
p0, n0 = head_pt(0.0, EYE[1])
F0 = frame(p0, n0)
bm = bmesh.new()
for s in (1, -1):
    p, n = head_pt(s * EYE[0], EYE[1])
    F = frame(p, n)
    ellipsoid(bm, (0.0115, 0.0165, 0.0055), F @ Matrix.Translation((0, 0, -0.0012)), 32, 16)
    v = ellipsoid(bm, (0.0034, 0.0034, 0.0017), F @ Matrix.Translation((-0.0036, 0.0064, 0.0034)), 16, 8)
    setmat(v, 1)
bmesh.ops.transform(bm, matrix=F0.inverted(), verts=bm.verts[:])
ob = obj(co, 'Eyes', to_mesh(bm, new_mesh('Eyes', ['Ink', 'White']), 80), F0)
ob['rest'] = flat(F0)

bm = bmesh.new()
for s in (1, -1):
    p, n = head_pt(s * EYE[0], EYE[1] - 0.002)
    F = frame(p, n)
    pts = []
    for i in range(13):
        u = -0.0125 + 0.025 * i / 12
        v = -0.0035 + 0.0105 * (1 - (u / 0.0125) ** 2)
        pts.append(F @ Vector((u, v, -(u * u + v * v) / (2 * 0.105) + 0.0016)))
    tube(bm, pts, 0.0033, seg=12)
ob = obj(co, 'Eyes happy', to_mesh(bm, new_mesh('Eyes happy', ['Ink']), 80))
ob.hide_viewport = ob.hide_render = True

# ---- brows: one each, in a frame on the face, so they can rise and tilt ----
for side in 'LR':
    s = 1 if side == 'L' else -1
    p, n = head_pt(s * BROW[0], BROW[1])
    F = frame(p, n)
    pts = []
    for i in range(11):
        u = s * (-0.0135 + 0.027 * i / 10)          # from the inner end out
        v = 0.0028 * (1 - (u / 0.0135) ** 2)
        pts.append((u, v, -(u * u + v * v) / (2 * 0.105) + 0.0022))
    bm = bmesh.new()
    tube(bm, pts, 0.0047, 0.0037, seg=12)
    ob = obj(co, 'Brow ' + side, to_mesh(bm, new_mesh('Brow ' + side, ['Grey']), 80), F)
    ob['rest'] = flat(F)


# ---- mouths, one per expression, shaped on the face ----
def face_line(bm, xz, r=0.0029, off=0.0012):
    tube(bm, [head_pt(x, z, off)[0] for x, z in xz], r, seg=12)


def face_patch(bm, xz, off=0.0008, h=0.0016, mat=0):
    top = [bm.verts.new(head_pt(x, z, off + h)[0]) for x, z in xz]
    bot = [bm.verts.new(head_pt(x, z, off - 0.0022)[0]) for x, z in xz]
    c = bm.verts.new(head_pt(sum(q[0] for q in xz) / len(xz), sum(q[1] for q in xz) / len(xz), off + h)[0])
    fs = []
    k = len(xz)
    for i in range(k):
        j = (i + 1) % k
        fs.append(bm.faces.new((c, top[i], top[j])))
        fs.append(bm.faces.new((top[j], top[i], bot[i], bot[j])))
    fs.append(bm.faces.new(bot[::-1]))
    for f in fs:
        f.material_index = mat
    bmesh.ops.recalc_face_normals(bm, faces=fs)


def d_shape(w, depth, top=0.0045, n=12):
    pts = [(-w + 2 * w * i / n, MOUTH_Z + top * ((-w + 2 * w * i / n) / w) ** 2) for i in range(n + 1)]
    for i in range(1, 2 * n):
        u = w - 2 * w * i / (2 * n)
        pts.append((u, MOUTH_Z + top - (top + depth) * math.sqrt(max(1 - (u / w) ** 2, 0.0))))
    return pts


def oval(cx, cz, rx, rz, n=24):
    return [(cx + rx * math.cos(2 * math.pi * i / n), cz + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]


MOUTHS = ['Mouth smile', 'Mouth grin', 'Mouth talk', 'Mouth o', 'Mouth wavy']
bm = bmesh.new()
face_line(bm, [(u, MOUTH_Z - 0.0012 + 0.0085 * (u / 0.021) ** 2) for u in [-0.021 + 0.042 * i / 14 for i in range(15)]])
obj(co, 'Mouth smile', to_mesh(bm, new_mesh('Mouth smile', ['Mouth']), 50))

bm = bmesh.new()
face_patch(bm, d_shape(0.024, 0.018))
face_patch(bm, oval(0.0, MOUTH_Z - 0.0125, 0.0105, 0.0052), 0.0016, 0.0014, 1)
obj(co, 'Mouth grin', to_mesh(bm, new_mesh('Mouth grin', ['Mouth', 'Tongue']), 50))

bm = bmesh.new()
face_patch(bm, d_shape(0.0155, 0.0115, 0.003))
face_patch(bm, oval(0.0, MOUTH_Z - 0.0076, 0.0068, 0.0034), 0.0016, 0.0014, 1)
obj(co, 'Mouth talk', to_mesh(bm, new_mesh('Mouth talk', ['Mouth', 'Tongue']), 50))

bm = bmesh.new()
face_patch(bm, oval(0.0, MOUTH_Z - 0.003, 0.0072, 0.0092))
obj(co, 'Mouth o', to_mesh(bm, new_mesh('Mouth o', ['Mouth']), 50))

bm = bmesh.new()
face_line(bm, [(u, MOUTH_Z + 0.0034 * math.sin(1.5 * math.pi * u / 0.02) + 0.0015 * u / 0.02)
               for u in [-0.02 + 0.04 * i / 24 for i in range(25)]])
obj(co, 'Mouth wavy', to_mesh(bm, new_mesh('Mouth wavy', ['Mouth']), 50))
for n in MOUTHS[1:]:
    ob = bpy.data.objects[n]
    ob.hide_viewport = ob.hide_render = True

# ---- hair: sideburns, a rim round the back under the cap, a little tuft ----
bm = bmesh.new()
for s in (1, -1):
    p, n = head_ring(72 * s, 0.414, 0.0015)
    ellipsoid(bm, (0.0125, 0.027, 0.0075), frame(p, n), 24, 12)
pts = [head_ring(phi, 0.4275 - 0.0065 * max(0.0, -math.cos(R(phi))), 0.0045)[0] for phi in range(78, 283, 6)]
tube(bm, pts, 0.0105, seg=14)
for phi in (158, 180, 202):
    p, n = head_ring(phi, 0.416, 0.006)
    ellipsoid(bm, (0.019, 0.015, 0.011), frame(p, n), 24, 12)
obj(co, 'Hair', to_mesh(bm, new_mesh('Hair', ['Grey']), 80))

# ---- the cap: band and crown turned from one profile, then tipped back ----
bm = bmesh.new()
vs = lathe(bm, CAPP, 72, YS_CAP)
for v in vs:  # the crown's front rises a little, like a stationmaster's cap
    if v.co.z > 0.49 and v.co.y < 0:
        v.co.z += 0.007 * (-v.co.y / 0.12) * min((v.co.z - 0.49) / 0.06, 1.0)
for f in bm.faces:
    f.material_index = 0 if f.calc_center_median().z < BAND_TOP else 1
bmesh.ops.transform(bm, matrix=CAPM, verts=bm.verts[:])
to_mesh(bm, remesh('Cap'), 50)

# the peak: short, rounded, tipped down 12 degrees
bm = bmesh.new()
NX, NV = 24, 4
top, bot = [], []
for i in range(NX + 1):
    x = -0.094 + 0.188 * i / NX
    yi = -YS_CAP * math.sqrt(max(0.1135 ** 2 - x * x, 0.0))
    ext = 0.040 * max(1 - (x / 0.098) ** 2, 0.0) ** 0.7
    rt, rb = [], []
    for k in range(NV + 1):
        t = k / NV
        y, z = yi - ext * t, 0.4445 - ext * t * math.tan(R(12))
        rt.append(bm.verts.new((x, y, z)))
        rb.append(bm.verts.new((x, y, z - 0.0065)))
    top.append(rt)
    bot.append(rb)
fs = []
for i in range(NX):
    for k in range(NV):
        fs.append(bm.faces.new((top[i][k], top[i + 1][k], top[i + 1][k + 1], top[i][k + 1])))
        fs.append(bm.faces.new((bot[i][k + 1], bot[i + 1][k + 1], bot[i + 1][k], bot[i][k])))
    for k in (0, NV):
        fs.append(bm.faces.new((top[i][k], bot[i][k], bot[i + 1][k], top[i + 1][k])))
for i in (0, NX):
    for k in range(NV):
        fs.append(bm.faces.new((top[i][k], top[i][k + 1], bot[i][k + 1], bot[i][k])))
bmesh.ops.recalc_face_normals(bm, faces=fs)
bevel(bm, 0.0024, 3, 40)
bmesh.ops.transform(bm, matrix=CAPM, verts=bm.verts[:])
to_mesh(bm, remesh('Cap peak'), 40)

# the badge: the game's logo (assets/logo/mainline.svg) as geometry in a thin brass rim, bent round the crown.
# The logo is a red map pin, 60 units tall, holding a white line that branches, its two stops white rings.
LOGO = 0.046 / 60                       # metres per logo unit


def lg(x, y):
    """A logo point (x right, y down, in its own units) on the badge (x right, y up, metres)."""
    return Vector(((x - 32.0) * LOGO, (32.0 - y) * LOGO))


def cubic(a, b, c, d, t):
    u = 1 - t
    return a * u ** 3 + b * 3 * u * u * t + c * 3 * u * t * t + d * t ** 3


pin = []
for i in range(33):                      # the round head, over the top from left to right
    th = math.pi * (1 - i / 32)
    pin.append(lg(32 + 23.5 * math.cos(th), 25.5 - 23.5 * math.sin(th)))
for i in range(1, 17):                   # down the right side to the tip
    pin.append(cubic(lg(55.5, 25.5), lg(55.5, 40), lg(32.6, 61.2), lg(32, 62), i / 16))
for i in range(1, 16):                   # and up the left side
    pin.append(cubic(lg(32, 62), lg(31.4, 61.2), lg(8.5, 40), lg(8.5, 25.5), i / 16))
pin.reverse()                            # counter-clockwise, seen from the front


def grow(poly, d):
    """The outline pushed out by d (mitred, the point's mitre kept short)."""
    out = []
    n = len(poly)
    for i in range(n):
        a, b, c = poly[i - 1], poly[i], poly[(i + 1) % n]
        e1, e2 = (b - a).normalized(), (c - b).normalized()
        n1, n2 = Vector((e1.y, -e1.x)), Vector((e2.y, -e2.x))
        m = (n1 + n2).normalized()
        out.append(b + m * (d / max(m.dot(n1), 0.45)))
    return out


p, n = cap_front(0.505)
bm = bmesh.new()
v = prism(bm, [tuple(q) for q in grow(pin, 0.0016)], 0.0040, -0.0015)       # the brass rim and back
bevel(bm, 0.0010, 2, 40, v)
v = prism(bm, [tuple(q) for q in pin], 0.0020, 0.0020)                       # the red pin, standing proud of it
setmat(v, 1)
bevel(bm, 0.0007, 2, 40, v)
FLAT = Matrix.Diagonal((1.0, 1.0, 0.45, 1.0))
for line in ([(24, 12), (24, 33.3)], [(24, 33), (38, 19)]):                 # the line and its branch
    old = set(bm.verts)
    tube(bm, [tuple(lg(x, y)) + (0.0,) for x, y in line], 2.6 * LOGO, seg=16)
    v = [q for q in bm.verts if q not in old]
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.0040)) @ FLAT, verts=v)
    setmat(v, 2)
for x, y in ((24, 39.5), (38, 12.5)):                                        # the two stops, white rings
    c = lg(x, y)
    v = torus(bm, 5.4 * LOGO, 1.8 * LOGO, Matrix.Translation((c.x, c.y, 0.0040)) @ Matrix.Diagonal((1, 1, 0.6, 1)), 32, 10)
    setmat(v, 2)
for vv in bm.verts:
    vv.co.z -= vv.co.x ** 2 / (2 * 0.13)
bmesh.ops.transform(bm, matrix=CAPM @ frame(p, n), verts=bm.verts[:])
obj(co, 'Badge', to_mesh(bm, new_mesh('Badge', ['Brass', 'Red', 'White']), 40))

show(sc, ['Head', 'Cap', 'Cap peak', 'Badge', 'Ears', 'Hair'], 1.15)
print('head done')
