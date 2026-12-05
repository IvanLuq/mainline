# Mainline City: the building kit (after plan.py and common.py). Every building is one mesh in local coordinates:
# origin at the centre of its lot, z = 0 on the lot's top, its front facing -y (towards the camera).
# Matte, rounded, chunky: bodies in the neutral whites and greys, the line's colour (ACC) on roofs, awnings and frames.

SLOTS = ['Top', 'White', 'Light', 'Side', 'Ink', 'ACC', 'Tree', 'TreeDark', 'Glass', 'Water', 'Red', 'Glow']
TOP, WHT, LGT, SID, INK, ACC, TRE, TRD, GLS, WAT, RED, GLO = range(12)
LZ = PT + LH          # lot top: where buildings stand
FH = 0.046            # one floor


def mv(bm, v, x, y, z):
    bmesh.ops.translate(bm, vec=(x, y, z), verts=v)
    return v


def body(bm, w, d, h, x=0, y=0, z=0, m=TOP, r=0.006, bev=0.003):
    """A rounded block: the walls of a building."""
    v = prism(bm, rrect(w, d, r, 3), h, z)
    setmat(v, m)
    mv(bm, v, x, y, 0)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=50)
    return (x, y, w, d)


def slabr(bm, w, d, h, x=0, y=0, z=0, m=TOP, r=0.004, bev=0.0015):
    v = prism(bm, rrect(w, d, r, 3), h, z)
    setmat(v, m)
    mv(bm, v, x, y, 0)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=50)
    return v


def profile_prism(bm, prof, L, axis='x'):
    """Extrude a profile given as (u, v) points (u across, v up) along x or y, centred."""
    if axis == 'x':
        A = [bm.verts.new((-L / 2, u, v)) for u, v in prof]
        B = [bm.verts.new((L / 2, u, v)) for u, v in prof]
    else:
        A = [bm.verts.new((u, -L / 2, v)) for u, v in prof]
        B = [bm.verts.new((u, L / 2, v)) for u, v in prof]
    fs = [bm.faces.new(A[::-1]), bm.faces.new(B)]
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        fs.append(bm.faces.new((A[i], A[j], B[j], B[i])))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return A + B


def house(bm, w, d, hw, hr, x=0, y=0, z=0, axis='x', m=TOP, bev=0.0025):
    """Walls with gable ends: a pentagon prism, the ridge along axis."""
    a, L = (d / 2, w) if axis == 'x' else (w / 2, d)
    v = profile_prism(bm, [(-a, 0), (a, 0), (a, hw), (0, hw + hr), (-a, hw)], L, axis)
    setmat(v, m)
    mv(bm, v, x, y, z)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=50)
    return (x, y, w, d)


def roof(bm, w, d, hw, hr, x=0, y=0, z=0, axis='x', over=0.012, th=0.009, m=ACC, bev=0.002):
    """A pitched roof sitting on house(): two thick slopes with eaves, overhanging the gables."""
    a, L = (d / 2, w) if axis == 'x' else (w / 2, d)
    k = hr / a
    A = a + over
    zl = hw + hr - k * A
    t = th * math.sqrt(1 + k * k)
    prof = [(-A, zl), (0, hw + hr), (A, zl), (A, zl + t), (0, hw + hr + t), (-A, zl + t)]
    v = profile_prism(bm, prof, L + 2 * over, axis)
    setmat(v, m)
    mv(bm, v, x, y, z)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=30)
    return v


def gabled(bm, w, d, hw, hr, x=0, y=0, z=0, axis='x', m=TOP, rm=ACC, over=0.012, th=0.009):
    house(bm, w, d, hw, hr, x, y, z, axis, m)
    roof(bm, w, d, hw, hr, x, y, z, axis, over, th, rm)
    return (x, y, w, d)


def shed(bm, w, d, h0, h1, x=0, y=0, z=0, m=TOP, rm=ACC, over=0.01, th=0.009):
    """Walls whose top slopes from h0 at the front to h1 at the back, with a mono-pitch roof."""
    v = profile_prism(bm, [(-d / 2, 0), (d / 2, 0), (d / 2, h1), (-d / 2, h0)], w, 'x')
    setmat(v, m)
    mv(bm, v, x, y, z)
    bevel(bm, 0.0025, 2, verts=v, ang=50)
    k = (h1 - h0) / d
    t = th * math.sqrt(1 + k * k)
    A = d / 2 + over
    prof = [(-A, h0 - k * over), (A, h1 + k * over), (A, h1 + k * over + t), (-A, h0 - k * over + t)]
    v = profile_prism(bm, prof, w + 2 * over, 'x')
    setmat(v, rm)
    mv(bm, v, x, y, z)
    bevel(bm, 0.002, 2, verts=v, ang=30)
    return (x, y, w, d)


def hip(bm, w, d, h, x=0, y=0, z=0, m=ACC, over=0.01, th=0.008):
    """A hipped roof (a pyramid when square) on a thin fascia."""
    W, Dd = w + 2 * over, d + 2 * over
    slabr(bm, W, Dd, th, x, y, z, m, r=0.003)
    z += th
    rl = max(W - Dd, 0) / 2
    rw = max(Dd - W, 0) / 2
    b = [bm.verts.new((x + sx * W / 2, y + sy * Dd / 2, z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    if rl > 1e-5:
        t = [bm.verts.new((x - rl, y, z + h)), bm.verts.new((x + rl, y, z + h))]
        fs = [bm.faces.new((b[0], b[1], t[1], t[0])), bm.faces.new((b[1], b[2], t[1])),
              bm.faces.new((b[2], b[3], t[0], t[1])), bm.faces.new((b[3], b[0], t[0]))]
    elif rw > 1e-5:
        t = [bm.verts.new((x, y - rw, z + h)), bm.verts.new((x, y + rw, z + h))]
        fs = [bm.faces.new((b[0], b[1], t[0])), bm.faces.new((b[1], b[2], t[1], t[0])),
              bm.faces.new((b[2], b[3], t[1])), bm.faces.new((b[3], b[0], t[0], t[1]))]
    else:
        t = [bm.verts.new((x, y, z + h))]
        fs = [bm.faces.new((b[i], b[(i + 1) % 4], t[0])) for i in range(4)]
    fs.append(bm.faces.new(b[::-1]))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    for f in fs:
        f.material_index = m
    return b + t


def frustum(bm, w0, d0, w1, d1, h, x=0, y=0, z=0, m=ACC):
    """A box narrowing upwards (a mansard, a plinth, a tower top)."""
    b = [bm.verts.new((x + sx * w0 / 2, y + sy * d0 / 2, z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    t = [bm.verts.new((x + sx * w1 / 2, y + sy * d1 / 2, z + h)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    fs = [bm.faces.new(b[::-1]), bm.faces.new(t)]
    for i in range(4):
        j = (i + 1) % 4
        fs.append(bm.faces.new((b[i], b[j], t[j], t[i])))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    for f in fs:
        f.material_index = m
    v = b + t
    bevel(bm, 0.0015, 2, verts=v, ang=20)
    return v


def vault(bm, w, d, h, x=0, y=0, z=0, axis='x', m=ACC, n=16, over=0.0):
    """A barrel roof: half an ellipse across, extruded along axis."""
    a, L = (d / 2 + over, w + 2 * over) if axis == 'x' else (w / 2 + over, d + 2 * over)
    prof = [(a * math.cos(math.pi * i / n), h * math.sin(math.pi * i / n)) for i in range(n + 1)]
    v = profile_prism(bm, prof, L, axis)
    setmat(v, m)
    mv(bm, v, x, y, z)
    return v


def dome(bm, r, x=0, y=0, z=0, m=ACC, sz=1.0, seg=24):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    vs = res['verts']
    low = [v for v in vs if v.co.z < -1e-6]
    bmesh.ops.delete(bm, geom=low, context='VERTS')
    vs = [v for v in vs if v.is_valid]
    for v in vs:
        v.co.z *= sz
    setmat(vs, m)
    mv(bm, vs, x, y, z)
    return vs


def cone(bm, r, h, x=0, y=0, z=0, m=ACC, seg=24):
    return setmat(cyl(bm, r, h, (x, y, z), seg=seg, r2=0.0), m)


def tube(bm, r, h, x=0, y=0, z=0, m=TOP, seg=24, r2=None, bev=0.0):
    v = setmat(cyl(bm, r, h, (x, y, z), seg=seg, r2=r2), m)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=50)
    return v


def blk(bm, sx, sy, sz, x=0, y=0, z=0, m=TOP, bev=0.0):
    v = setmat(box(bm, sx, sy, sz, (x, y, z)), m)
    if bev:
        bevel(bm, bev, 2, verts=v, ang=50)
    return v


def sawtooth(bm, w, d, h, n, x=0, y=0, z=0, m=ACC):
    """A north-light roof: n teeth across the depth, glazed vertical faces towards the front."""
    p = d / n
    for i in range(n):
        y0 = -d / 2 + i * p
        v = profile_prism(bm, [(y0, 0), (y0 + p, 0), (y0, h)], w, 'x')
        setmat(v, m)
        mv(bm, v, x, y, z)
        blk(bm, w - 0.012, 0.003, h - 0.01, x, y + y0 - 0.0012, z + 0.004, GLS)


def strut(bm, p, q, t=0.006, m=SID, t2=None):
    """A square bar from p to q."""
    p, q = Vector(p), Vector(q)
    dv = q - p
    rot = dv.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((p + q) / 2) @ rot
                                @ Matrix.Diagonal((t, t2 or t, dv.length, 1)))
    return setmat(res['verts'], m)


def tower(bm, w, d, h, x=0, y=0, z=0, m=TOP, crown=ACC, rib=INK, lobby=True):
    """An office tower: ribbon windows on every floor, a coloured crown, a glazed lobby."""
    b = body(bm, w, d, h, x, y, z, m, r=0.008)
    n = int((h - 0.03) / FH)
    for k in range(n):
        zz = z + 0.03 + k * FH + 0.012
        if lobby and k == 0:
            continue
        band(bm, b, zz, 0.022, rib, out=0.0016, r=0.008)
    band(bm, b, z + h - 0.016, 0.014, crown, out=0.0022, r=0.008)
    if lobby:
        win(bm, b, 'F', 0.0, 0.0, w - 0.05, 0.034, m=INK, fr=crown, fw=0.006)
        win(bm, b, 'R', 0.0, 0.006, d - 0.06, 0.026, m=INK)
    slabr(bm, w - 0.02, d - 0.02, 0.008, x, y, z + h, SID, r=0.005)
    return b


# ---- facade details on a body (bx, by, W, D) ----
def win(bm, b, side, c, z, ww, wh, m=INK, fr=None, fw=0.006):
    """A window (or a door, from z = 0) on one wall, c along the wall from its centre. A frame in fr behind it."""
    bx, by, W, D = b
    for mm, extra, t in ((fr, fw, 0.0034), (m, 0.0, 0.0044)):
        if mm is None:
            continue
        sw, sh = ww + extra, wh + extra
        zz = z - extra / 2 if z > 0 else z
        if side == 'F':
            blk(bm, sw, t, sh, bx + c, by - D / 2 - t / 2 + 0.002, zz, mm)
        elif side == 'B':
            blk(bm, sw, t, sh, bx + c, by + D / 2 + t / 2 - 0.002, zz, mm)
        elif side == 'R':
            blk(bm, t, sw, sh, bx + W / 2 + t / 2 - 0.002, by + c, zz, mm)
        else:
            blk(bm, t, sw, sh, bx - W / 2 - t / 2 + 0.002, by + c, zz, mm)


def wins(bm, b, side, n, z, ww, wh, span=None, m=INK, fr=None, skip=()):
    """n windows spread evenly along a wall."""
    L = b[2] if side in ('F', 'B') else b[3]
    span = span if span is not None else L - 0.03
    for i in range(n):
        if i in skip:
            continue
        win(bm, b, side, -span / 2 + span * (i + 0.5) / n, z, ww, wh, m, fr)


def floors(bm, b, n, z0, ww=0.022, wh=0.026, nf=3, nr=2, fr=None, sides=('F', 'R', 'B', 'L'), m=INK):
    """Windows on n floors, nf across the front and back, nr along the sides."""
    for k in range(n):
        z = z0 + k * FH + (FH - wh) / 2
        for s in sides:
            wins(bm, b, s, nf if s in ('F', 'B') else nr, z, ww, wh, m=m, fr=fr)


def band(bm, b, z, h, m=ACC, out=0.0018, r=0.006):
    """A ring band around a body: a cornice, a stripe, a ribbon of windows."""
    bx, by, W, D = b
    return slabr(bm, W + 2 * out, D + 2 * out, h, bx, by, z, m, r=r + out, bev=0.0)


def awning(bm, b, c, z, ww, depth=0.026, drop=0.012, m=ACC, stripes=0, th=0.004):
    """A sloping canopy over a front opening; striped in m and white when stripes > 0."""
    bx, by, W, D = b
    prof = [(0, 0), (-depth, -drop), (-depth, -drop - th), (0, -th)]
    n = max(1, stripes)
    for i in range(n):
        sw = ww / n
        v = profile_prism(bm, prof, sw, 'x')
        setmat(v, m if (i % 2 == 0 or stripes == 0) else WHT)
        mv(bm, v, bx + c - ww / 2 + sw * (i + 0.5), by - D / 2, z)


def chimney(bm, x, y, z, w=0.018, h=0.05, m=SID):
    blk(bm, w, w, h, x, y, z, m, bev=0.0015)
    blk(bm, w + 0.006, w + 0.006, 0.006, x, y, z + h, m, bev=0.0015)


def columns(bm, x0, x1, y, z, h, n, r=0.0075, m=WHT):
    for i in range(n):
        x = x0 + (x1 - x0) * i / max(1, n - 1)
        tube(bm, r, h, x, y, z, m, seg=16)
        blk(bm, 2.6 * r, 2.6 * r, 0.004, x, y, z, m)
        blk(bm, 2.6 * r, 2.6 * r, 0.004, x, y, z + h - 0.004, m)


def steps(bm, w, x, y, z=0, n=3, run=0.012, rise=0.006, m=LGT):
    """n steps climbing towards +y, their front edge at y."""
    for i in range(n):
        blk(bm, w - 0.006 * i, run * (n - i), rise, x, y + run * (n - i) / 2, z + rise * i, m)


def slatdoor(bm, b, c, w, h, m=ACC):
    """A roll-up door: a coloured panel with white slats."""
    win(bm, b, 'F', c, 0, w, h, m=m, fr=INK, fw=0.006)
    bx, by, W, D = b
    for k in range(3):
        blk(bm, w - 0.008, 0.003, 0.003, bx + c, by - D / 2 - 0.0035, 0.012 + k * (h - 0.016) / 3, WHT)


# ---- lot extras ----
def tree(bm, x, y, z=0.0, s=1.0, kind='round'):
    tube(bm, 0.0055 * s, 0.032 * s, x, y, z, SID, seg=10)
    if kind == 'pine':
        cone(bm, 0.032 * s, 0.07 * s, x, y, z + 0.022 * s, TRD, seg=16)
        cone(bm, 0.025 * s, 0.055 * s, x, y, z + 0.055 * s, TRD, seg=16)
    elif kind == 'tall':
        setmat(sphere(bm, 0.026 * s, (x, y, z + 0.075 * s), sz=1.7, seg=16), TRE)
    else:
        setmat(sphere(bm, 0.034 * s, (x, y, z + 0.062 * s), sz=0.92, seg=16), TRE)
        setmat(sphere(bm, 0.022 * s, (x + 0.016 * s, y - 0.01 * s, z + 0.05 * s), seg=12), TRE)


def bush(bm, x, y, z=0.0, s=1.0):
    setmat(sphere(bm, 0.018 * s, (x, y, z + 0.012 * s), sz=0.75, seg=12), TRE)


def hedge(bm, w, d, x, y, z=0.0, h=0.022):
    slabr(bm, w, d, h, x, y, z, TRE, r=min(w, d) / 2 - 1e-4, bev=0.003)


def bench(bm, x, y, z=0.0, along='x'):
    sx, sy = (0.05, 0.016) if along == 'x' else (0.016, 0.05)
    blk(bm, sx, sy, 0.004, x, y, z + 0.012, WHT, bev=0.0012)
    for k in (-1, 1):
        lx, ly = (x + k * 0.019, y) if along == 'x' else (x, y + k * 0.019)
        blk(bm, 0.006 if along == 'x' else sx, sy if along == 'x' else 0.006, 0.012, lx, ly, z, INK)


def lamp(bm, x, y, z=0.0, h=0.075):
    tube(bm, 0.0036, h, x, y, z, INK, seg=10)
    setmat(sphere(bm, 0.0085, (x, y, z + h + 0.004), seg=12), WHT)


def crate(bm, x, y, z=0.0, s=0.03, m=ACC):
    blk(bm, s, s, s, x, y, z, m, bev=0.002)


def container(bm, x, y, z=0.0, L=0.075, m=ACC, along='x'):
    sx, sy = (L, 0.032) if along == 'x' else (0.032, L)
    blk(bm, sx, sy, 0.032, x, y, z, m, bev=0.0015)
    for k in range(5):
        t = -0.5 + (k + 0.5) / 5
        if along == 'x':
            blk(bm, 0.004, sy + 0.002, 0.03, x + t * (L - 0.01), y, z + 0.001, m)
        else:
            blk(bm, sx + 0.002, 0.004, 0.03, x, y + t * (L - 0.01), z + 0.001, m)


def disc(bm, r, x, y, z, side='F', th=0.003, m=WHT, seg=32):
    """A flat disc standing on a wall (F: facing -y, R: facing +x)."""
    rot = Matrix.Rotation(R(90), 4, 'X') if side == 'F' else Matrix.Rotation(R(90), 4, 'Y')
    v = setmat(cyl(bm, r, th, (0, 0, 0), seg=seg, rot=rot), m)
    mv(bm, v, x, y, z)
    return v


def roundwin(bm, r, x, y, z, side='F', fr=ACC):
    """A porthole: an ink disc in a coloured ring."""
    disc(bm, r + 0.004, x + (0.0005 if side == 'R' else 0), y - (0.0005 if side == 'F' else 0), z, side, 0.004, fr)
    disc(bm, r, x + (0.0015 if side == 'R' else 0), y - (0.0015 if side == 'F' else 0), z, side, 0.004, INK)


def clock_at(x, y, z, side, u, w, depth):
    """A point on a clock face: u across it, w up it, depth out of the wall."""
    sgn = 1 if side == 'R' else -1
    return (x + depth * sgn, y + u, z + w) if side == 'R' else (x + u, y + depth * sgn, z + w)


def clock(bm, r, x, y, z, side='F'):
    """A clock face: white, an ink rim, twelve ticks and two hands, no numerals."""
    disc(bm, r + 0.004, *clock_at(x, y, z, side, 0, 0, 0.001), side=side, th=0.004, m=INK)
    disc(bm, r, *clock_at(x, y, z, side, 0, 0, 0.0025), side=side, th=0.004, m=WHT)
    for i in range(12):
        a = 2 * math.pi * i / 12
        L = 0.011 if i % 3 == 0 else 0.006
        rr = r - 0.004 - L / 2
        u, w = rr * math.sin(a), rr * math.cos(a)
        rot = Matrix.Rotation(a, 4, 'Y') if side == 'F' else Matrix.Rotation(-a, 4, 'X')
        res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(clock_at(x, y, z, side, u, w, 0.0074)) @ rot
                                    @ Matrix.Diagonal((0.003, 0.003, L, 1)))
        setmat(res['verts'], INK)
    for a, L, wd in ((R(-60), r * 0.5, 0.004), (R(20), r * 0.75, 0.003)):   # hour and minute hands
        u, w = L / 2 * math.sin(a), L / 2 * math.cos(a)
        rot = Matrix.Rotation(a, 4, 'Y') if side == 'F' else Matrix.Rotation(-a, 4, 'X')
        res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(clock_at(x, y, z, side, u, w, 0.0086)) @ rot
                                    @ Matrix.Diagonal((wd, wd, L, 1)))
        setmat(res['verts'], INK)
    setmat(disc(bm, 0.0045, *clock_at(x, y, z, side, 0, 0, 0.0075), side=side, th=0.004), INK)


def flag(bm, x, y, z, ph=0.09, fw=0.05, fh=0.032, m=RED, pole=WHT):
    """A pole with a gently waving flag, flying towards +x (seen almost face on from the camera)."""
    tube(bm, 0.0028, ph, x, y, z, pole, seg=10)
    setmat(sphere(bm, 0.0048, (x, y, z + ph + 0.002), seg=10), pole)
    n, t, z1 = 12, 0.0025, z + ph - 0.004
    z0 = z1 - fh
    F, Bk = [], []
    for i in range(n + 1):
        u = i / n
        xx = x + 0.003 + fw * u
        yy = y + 0.006 * math.sin(u * math.pi * 1.5) * u
        F.append((bm.verts.new((xx, yy - t / 2, z0)), bm.verts.new((xx, yy - t / 2, z1))))
        Bk.append((bm.verts.new((xx, yy + t / 2, z0)), bm.verts.new((xx, yy + t / 2, z1))))
    fs = []
    for i in range(n):
        j = i + 1
        fs.append(bm.faces.new((F[i][0], F[j][0], F[j][1], F[i][1])))
        fs.append(bm.faces.new((Bk[i][1], Bk[j][1], Bk[j][0], Bk[i][0])))
        fs.append(bm.faces.new((F[i][1], F[j][1], Bk[j][1], Bk[i][1])))
        fs.append(bm.faces.new((Bk[i][0], Bk[j][0], F[j][0], F[i][0])))
    fs.append(bm.faces.new((F[0][0], F[0][1], Bk[0][1], Bk[0][0])))
    fs.append(bm.faces.new((F[n][0], Bk[n][0], Bk[n][1], F[n][1])))
    for f in fs:
        f.material_index = m
    bmesh.ops.recalc_face_normals(bm, faces=fs)


def gear(bm, r, x, y, z, teeth=10, m=ACC):
    """A flat cog on a front wall."""
    disc(bm, r, x, y, z, 'F', 0.006, m)
    for i in range(teeth):
        a = 2 * math.pi * i / teeth
        p = (x + (r + 0.003) * math.cos(a), y - 0.003, z + (r + 0.003) * math.sin(a))
        res = bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(p) @ Matrix.Rotation(-a, 4, 'Y')
                                    @ Matrix.Diagonal((0.008, 0.006, 0.0065, 1)))
        setmat(res['verts'], m)
    disc(bm, r * 0.35, x, y - 0.004, z, 'F', 0.004, WHT)


# ---- making the objects ----
def make(name, co, key, acc, loc, w, d):
    """Build recipe(key) into the object `name` (made or replaced) in collection co, at loc.
    Each district script defines recipe(key, bm, w, d), which calls its building by name (safe mode allows no calls
    through variables)."""
    bm = bmesh.new()
    recipe(key, bm, w, d)
    me = bpy.data.meshes.new(name + ' new')
    for s in SLOTS:
        me.materials.append(M(acc if s == 'ACC' else s))
    to_mesh(bm, me)
    ob = bpy.data.objects.get(name)
    if ob:
        old = ob.data
        ob.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
        ob.location = loc
    else:
        ob = put(co, name, me, loc)
    me.name = name
    return ob


def build_lot(lid):
    L = lot_of(lid)
    sx, sy = lot_xy(L)
    co = bpy.data.collections['Town Set ' + lid]
    return make('Town B ' + lid, co, lid, MAT[L['line']], (L['pos'][0], L['pos'][1], LZ), sx, sy)


def build_mark(key, z=LZ):
    m = P['marks'][key]
    co = bpy.data.collections['Town Mark ' + key]
    return make('Town L ' + key, co, 'L ' + key, MAT[key], (m['pos'][0], m['pos'][1], z), m['size'][0], m['size'][1])


def frame_on(names):
    show([bpy.data.objects[n] for n in names], k=2.2)
