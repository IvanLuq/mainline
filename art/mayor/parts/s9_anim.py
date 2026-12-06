# Step 9, loops: every pose and portrait moves in a short seamless loop (48 frames, 2 s at 24 fps; posing.py gives
# the lengths and where each loop starts). Every frame is keyed. A loop's first frame is its still, and every offset
# below is nothing there and comes back to nothing at the loop's end, so the frame after the last is the first again.
# All of them breathe (about 2% round the belly), blink once and tip the head a little; each pose adds its own move.
# For each loop the step prints the seam (how far the pose one frame past the end is from the first frame: 0) and
# where the mayor reaches in the picture over all its frames, then plays it in the live viewport.
# ONLY = ['full-wave'] or ['head-smile', ...] keys just those loops (the live Blender gets one pose per call).
# MOVES = False (the game's choice since 6 Dec 2026): he holds his pose and only blinks, on frames 2-6 of the loop
# (0001 is the still), and tools/mayor.py holds the still a few seconds between blinks. True brings back every move below.

ONLY = None
MOVES = False
BLINK_AT = 1                            # the frame (from 0) a blink starts on when he only blinks
TAU = 2.0 * math.pi
BLINK = (0.55, 0.15, 0.1, 0.45, 0.85)   # how open the eyes are over a blink's five frames


def sn(u, k=1):
    return math.sin(TAU * k * u)


def hump(u):
    """0 at the seam, 1 halfway round."""
    return 0.5 - 0.5 * math.cos(TAU * u)


def bump(u, a, b):
    """0 outside a-b, rising smoothly to 1 in its middle."""
    if u <= a or u >= b:
        return 0.0
    return math.sin(math.pi * (u - a) / (b - a)) ** 2


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3.0 - 2.0 * x)


def held(u, a, b, c, d):
    """0, rising over a-b, 1 until c, falling over c-d, 0 again."""
    return ease((u - a) / (b - a)) * (1.0 - ease((u - c) / (d - c)))


def lid(n, at):
    """How open the eyes are on frame n, for a blink starting on frame at."""
    i = n - at
    return BLINK[i] if 0 <= i < len(BLINK) else 1.0


def snip(u):
    """How much further the scissors open, in degrees: wider, a quick snip shut, a moment closed, open again."""
    if u < 0.2:
        return 5.0 * ease((u - 0.05) / 0.15)
    if u < 0.27:
        return 5.0 - 17.5 * ease((u - 0.2) / 0.07)
    if u < 0.36:
        return -12.5
    return -12.5 * (1.0 - ease((u - 0.36) / 0.22))


def flutter(u):
    """The ribbon's two shape keys: still until the snip, then a wave down each piece that dies away by the end."""
    x = (u - 0.26) / 0.74
    if x <= 0.0:
        return (0.0, 0.0)
    env = (1.0 - x) ** 2 * ease(x / 0.06)
    ph = TAU * 3.5 * x
    return (env * math.cos(ph), -env * math.sin(ph))


def motion(name, u, n, head=False):
    """A loop's offsets from the still at u (0 to 1), on its frame n (from 0)."""
    if not MOVES:                            # only the blink: every other frame is the still
        return {'blink': lid(n, BLINK_AT)}
    an = {'breath': hump(u), 'blink': lid(n, 30), 'head': [0.0, 2.0 * sn(u), 0.0]}
    hd = an['head']
    if head:     # the portraits: breathing, a blink, a slight tilt, and each face's own touch
        if name == 'think':                  # glances aside and back
            g = held(u, 0.1, 0.17, 0.45, 0.52)
            an['gaze'] = (0.0035 - 0.0065 * g, 0.004 - 0.0015 * g)
            an['blink'] = lid(n, 38)
        elif name == 'cheer':                # bobs his head
            hd[0] += 3.0 * sn(u, 2)
            an['blink'] = lid(n, 20)
        elif name == 'oops':
            an['blink'] = lid(n, 24)
        return an
    if name == 'wave':                       # the forearm waves three times, further toward his head than out
        w = sn(u, 3)
        sw = 12.0 * w - 3.0 * w * w
        an['R'] = {'fore': (VD, sw), 'hand': (VD, 0.6 * sw)}
        an['lean'] = (0.0, 1.2 * sn(u), 0.0)
        an['blink'] = lid(n, 26)
    elif name == 'point':                    # leans in toward where he points and back, nods once, lifts his brows
        s = hump(u)
        an['lean'] = (1.2 * s, 0.6 * s, 0.0)
        hd[0] += 6.0 * bump(u, 0.2, 0.5)
        r = 0.003 * bump(u, 0.5, 0.82)
        an['brows'] = ((r, 0.0), (r, 0.0))
        an['blink'] = lid(n, 40)
    elif name == 'explain':                  # talks; the open hand beats twice; the map sways
        an['jaw'] = 1.0 - 0.7 * abs(math.sin(math.pi * 6.0 * u)) * (0.8 + 0.2 * math.cos(TAU * 2.0 * u))
        g = math.sin(TAU * u) ** 2
        an['L'] = {'dw': (0.006 * g, -0.008 * g, 0.018 * g), 'hand': ('fore', -14.0 * g)}
        an['R'] = {'dw': (0.0, 0.0, 0.004 * sn(u))}
        an['props'] = {'Map': ('Z', 3.5 * sn(u))}
        hd[0] += 1.5 * sn(u, 2)
        an['blink'] = lid(n, 18)
    elif name == 'think':                    # glances aside and back, lifts the raised brow, taps his chin twice
        g = held(u, 0.1, 0.17, 0.45, 0.52)
        an['gaze'] = (0.0035 - 0.0065 * g, 0.004 - 0.0015 * g)
        r = bump(u, 0.12, 0.5)
        an['brows'] = ((0.0025 * r, -3.0 * r), (0.0, 0.0))
        t = bump(u, 0.58, 0.68) + bump(u, 0.72, 0.82)
        an['L'] = {'dw': (0.0, 0.0, -0.008 * t)}
        an['blink'] = lid(n, 41)
    elif name == 'cheer':                    # pumps both arms twice, hopping as they go up; the paddle waves
        v = (2.0 * u) % 1.0
        d = bump(v, 0.0, 0.55)
        an['L'] = {'dw': (0.0, 0.0, -0.045 * d)}
        p = sn(u, 4)
        an['R'] = {'dw': (0.0, 0.0, -0.045 * d), 'hand': (VD, 8.0 * p - 4.0 * p * p)}   # more toward his head
        an['hop'] = 0.018 * bump(v, 0.42, 0.95)
        hd[0] += 3.0 * d
        an['blink'] = lid(n, 21)
    elif name == 'ribbon':                   # opens the scissors and snips once; the ribbon flutters and settles
        a = snip(u)
        an['props'] = {'Scissors': ('Z', a), 'Scissors B': ('Z', -a)}
        an['flutter'] = flutter(u)
        an['L'] = {'dw': (0.0, 0.0, -0.004 * bump(u, 0.2, 0.36))}
        hd[0] -= 3.0 * bump(u, 0.3, 0.85)
        an['blink'] = lid(n, 41)
    elif name == 'oops':                     # scratches under the cap; the head tilts sheepishly
        s = hump(u)
        hd[0], hd[1] = 2.0 * s, -4.0 * s
        k = sn(u, 5)
        an['R'] = {'dw': (0.0, 0.005 * k, 0.004 * k), 'hand': ('fore', 12.0 * k)}
        an['brows'] = ((0.0, 4.0 * s), (0.0, 4.0 * s))
        an['blink'] = lid(n, 33)
    return an


def state():
    """Every keyed value of the rig and the moving parts, as one list."""
    v = list(rig.location) + [KB['Flutter a'].value, KB['Flutter b'].value]
    for n in BONES:
        m = pbs[n].matrix_basis
        v += [m[i][j] for i in range(4) for j in range(4)]
    for n in MOVERS + SHADOWS:
        m = bpy.data.objects[n].matrix_basis
        v += [m[i][j] for i in range(4) for j in range(4)]
    for n in SWITCH:
        v.append(1.0 if bpy.data.objects[n].hide_render else 0.0)
    return v


stop_play()
clear_keys(-1000, 100)       # the stills' first layout (frames 1-14), from before the loops
jobs = [('full-' + name, name, spec, False, first(i), LOOP[name]) for i, (name, spec) in enumerate(POSES)]
jobs += [('head-' + name, name, {'face': FACES[name]}, True, first(i, True), HEAD_LOOP[name]) for i, name in enumerate(HEADS)]
last = None
for tag, name, spec, head, f0, L in jobs:
    if ONLY and tag not in ONLY:
        continue
    s = hs if head else sc
    clear_keys(f0, f0 + 99)
    for n in range(L):
        apply(spec, motion(name, n / L, n, head))
        key(f0 + n)
    mark(s, name, f0)
    apply(spec, motion(name, 1.0, L, head))
    a = state()
    apply(spec, motion(name, 0.0, 0, head))
    b = state()
    seam = max(abs(x - y) for x, y in zip(a, b))
    ex = [extents(s, f0 + n) for n in range(L)]
    print(tag, 'frames', f0, '-', f0 + L - 1, '| seam', round(seam, 9), '| left', min(e[0] for e in ex),
          'right', max(e[1] for e in ex), 'top', min(e[2] for e in ex), 'bottom', min(e[3] for e in ex), '-',
          max(e[3] for e in ex))
    last = (s, f0, L)
hold_keys()
span()
if last:
    watch(last[0], last[1], last[1] + last[2] - 1)
print('loops done')
