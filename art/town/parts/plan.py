# Mainline City: the town plan, pure Python (math only), so it runs in Blender and in plain Python.
# Every call to the live Blender starts with this file, then common.py, then one step.
import math

# ---- measures, metres: a tabletop toy town, the dioramas' look on a bigger plinth ----
W, D = 3.60, 3.00    # plinth, a little wider than deep
PR = 0.24            # plinth corner radius
PT = 0.10            # plinth top
SR, SH = 0.040, 0.022    # station: radius, height (the tallest thing on the base, with the hub)
TW, TT = 0.026, 0.007    # track bar: width, thickness
TZ = PT + 0.0045         # track centre height
LH = 0.007               # lot slab height
HUB = (0.0, -0.20)       # Central Station
HUBR = 0.20
WATER = (-1.80, 1.10, -0.40, 1.50)   # the harbour basin, back-left: x0, y0, x1, y1

LINES = [
    ('basics', 'Snapshots', '0057b8',
     ['init', 'identity', 'stage', 'first-commit', 'diff', 'restore', 'ignore', 'history', 'mv-rm']),
    ('branches', 'Branches', '00a651',
     ['branch', 'branch-commit', 'ff-merge', 'three-way', 'conflict', 'branch-cleanup', 'detached', 'relative']),
    ('rewrite', 'Rewriting history', '8e3fa8',
     ['amend', 'rebase', 'rebase-conflict', 'squash', 'drop', 'cherry-pick']),
    ('undo', 'Undo & rescue', 'f39200', ['reset-soft', 'reset-hard', 'revert', 'stash', 'reflog']),
    ('pro', 'Pro toolkit', '7a5c3e', ['bisect', 'blame', 'alias-tag']),
    ('remote', 'Remotes', '00a0b0',
     ['clone', 'push', 'fetch-pull', 'rejected', 'upstream', 'remote-add', 'force-lease']),
    ('github', 'GitHub collaboration', 'e4007c',
     ['issue', 'pull-request', 'review', 'strategies', 'ci-fail', 'fork', 'sync-fork', 'release', 'rush-hour']),
]
LINE = {k: (n, c, ids) for k, n, c, ids in LINES}
MAT = {'basics': 'Blue', 'branches': 'Green', 'rewrite': 'Purple', 'undo': 'Amber', 'pro': 'Brown',
       'remote': 'Teal', 'github': 'Magenta'}

# ---- the lines: a path from the hub (octilinear, corners rounded), stations along it, a lot beside each ----
# path: corner points; fillet: corner radius; s0: arc length of station 1; step: between stations;
# sides: +1 left of the direction of travel, -1 right; off: lot centre from the track; lot: (along, across)
H0 = HUB
Y0, Y1, Y2 = -1.02, H0[1], 0.70   # the three rows: front, middle, back
DIST = {
    'basics': dict(path=[H0, (-0.045, Y1), (-0.045, Y0), (-1.62, Y0)], fillet=0.16,
                   s0=1.03, step=0.138, sides=[-1, 1] * 5, off=0.20, lot=(0.25, 0.24)),
    'branches': dict(path=[H0, (0.045, Y1), (0.045, Y0), (1.66, Y0)], fillet=0.16,
                     s0=1.24, step=0.156, sides=[-1, 1] * 4, off=0.21, lot=(0.27, 0.26)),
    'rewrite': dict(path=[H0, (-1.6, Y1)], fillet=0.1,
                    s0=0.43, step=0.165, sides=[1, -1] * 3, off=0.22, lot=(0.28, 0.27)),
    'undo': dict(path=[H0, (1.6, Y1)], fillet=0.1,
                 s0=0.45, step=0.20, sides=[1, -1, 1, -1, 1], off=0.225, lot=(0.29, 0.28)),
    'pro': dict(path=[H0, (0.0, 0.60)], fillet=0.1,
                s0=0.34, step=0.18, sides=[1, -1, 1], off=0.30, lot=(0.25, 0.25)),
    'remote': dict(path=[H0, (-0.09, Y1), (-0.09, Y2), (-1.62, Y2)], fillet=0.16,
                   s0=1.31, step=0.175, sides=[-1, 1] * 4, off=0.215, lot=(0.27, 0.26)),
    'github': dict(path=[H0, (0.09, Y1), (0.09, Y2), (1.62, Y2), (1.62, 1.16)], fillet=0.16,
                   s0=1.31, step=0.14, sides=[1, -1] * 5, off=0.225, lot=(0.25, 0.27)),
}

# one landmark lot per line (centre x, y, along, across, rotation in degrees): shown when the line is cleared
LANDMARK = {
    'basics': (-1.60, -1.22, 0.32, 0.32, 0),
    'branches': (0.16, -1.30, 0.32, 0.34, 0),
    'rewrite': (-1.57, Y1, 0.30, 0.30, 0),
    'undo': (1.57, Y1, 0.30, 0.30, 0),
    'pro': (0.0, 0.98, 0.34, 0.30, 0),
    'remote': (-1.05, 1.32, 0.70, 0.24, 0),
    'github': (0.50, 1.29, 0.48, 0.34, 0),
}

# the Town Hall, beside the hub, from the start: its footprint (x0, y0, x1, y1), its clock tower's centre and the
# civic square it stands on (flat, part of the base, with the plaza in front of the hall)
HALL = (0.21, -0.70, 0.49, -0.48)
HALL_TOWER = (0.35, -0.62)
SQUARE = (0.19, -0.97, 0.495, -0.46)

# per lot overrides: id -> dict(lot=(along, across), off=..., ds=shift along the track, pos=(x, y), end=station at
# the end of the path)
LOT_OVR = {
    'rush-hour': dict(lot=(0.36, 0.36), pos=(1.36, 1.28), end=True),
}


# ---- geometry, pure math ----
def _norm(v):
    L = math.hypot(v[0], v[1])
    return (v[0] / L, v[1] / L) if L > 1e-12 else (0.0, 0.0)


def fillet_path(pts, r, n=10):
    """The polyline with every corner replaced by an arc of radius r (clamped to the legs)."""
    pts = [tuple(p) for p in pts]
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        u = _norm((a[0] - b[0], a[1] - b[1]))
        v = _norm((c[0] - b[0], c[1] - b[1]))
        cosang = max(-1.0, min(1.0, u[0] * v[0] + u[1] * v[1]))
        th = math.acos(cosang)
        if th > math.pi - 1e-3:
            out.append(b)
            continue
        t = r / math.tan(th / 2)
        t = min(t, 0.48 * math.hypot(a[0] - b[0], a[1] - b[1]), 0.48 * math.hypot(c[0] - b[0], c[1] - b[1]))
        p0 = (b[0] + u[0] * t, b[1] + u[1] * t)
        p1 = (b[0] + v[0] * t, b[1] + v[1] * t)
        for k in range(n + 1):  # quadratic Bezier through the corner: close to an arc, tangent at both ends
            s = k / n
            out.append(((1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * b[0] + s * s * p1[0],
                        (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * b[1] + s * s * p1[1]))
    out.append(pts[-1])
    return out


def at_length(pl, s):
    """Point and unit tangent at arc length s along a polyline."""
    acc = 0.0
    for i in range(len(pl) - 1):
        a, b = pl[i], pl[i + 1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1e-12:
            continue
        if acc + L >= s or i == len(pl) - 2:
            t = (s - acc) / L
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), _norm((b[0] - a[0], b[1] - a[1]))
        acc += L
    return pl[-1], (1.0, 0.0)


def length(pl):
    return sum(math.hypot(pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]) for i in range(len(pl) - 1))


def plan():
    """Everything the base and the buildings stand on, as plain data."""
    tracks, stations, lots = {}, [], []
    for key, name, col, ids in LINES:
        d = DIST[key]
        pl = fillet_path(d['path'], d['fillet'])
        s_end = d['s0'] + d['step'] * (len(ids) - 1) + 0.10
        if LOT_OVR.get(ids[-1], {}).get('end'):
            s_end = length(pl)
        tracks[key] = cut(pl, s_end)
        for i, lid in enumerate(ids):
            ov = LOT_OVR.get(lid, {})
            s = d['s0'] + d['step'] * i
            if ov.get('end'):
                s = length(pl) - 0.09
            p, t = at_length(pl, s)
            nrm = (-t[1], t[0])
            side = d['sides'][i]
            off = ov.get('off', d['off'])
            p2, t2 = at_length(pl, s + ov.get('ds', 0.0))
            n2 = (-t2[1], t2[0])
            c = ov.get('pos') or (p2[0] + n2[0] * off * side, p2[1] + n2[1] * off * side)
            ang = math.atan2(t2[1], t2[0])
            la, lc = ov.get('lot', d['lot'])
            stations.append(dict(line=key, id=lid, n=i + 1, pos=p, ang=math.atan2(t[1], t[0])))
            # face: the direction from the lot towards its station (the building's front)
            lots.append(dict(line=key, id=lid, n=i + 1, pos=c, ang=ang, size=(la, lc), side=side,
                             face=math.atan2(-n2[1] * side, -n2[0] * side)))
    marks = {k: dict(pos=(v[0], v[1]), size=(v[2], v[3]), ang=math.radians(v[4])) for k, v in LANDMARK.items()}
    return dict(tracks=tracks, stations=stations, lots=lots, marks=marks)


def cut(pl, s_end):
    out, acc = [pl[0]], 0.0
    for i in range(len(pl) - 1):
        a, b = pl[i], pl[i + 1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if acc + L >= s_end:
            t = (s_end - acc) / L
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            return out
        out.append(b)
        acc += L
    return out


def rect_corners(c, size, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    hx, hy = size[0] / 2, size[1] / 2
    return [(c[0] + ca * x - sa * y, c[1] + sa * x + ca * y) for x, y in ((-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy))]
