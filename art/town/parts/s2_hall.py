# Step 2, shapes: the Town Hall, Mayor Hedley's, beside the Central Station from the very start. A stately toy:
# a podium and steps down to the square, a columned portico under a pediment, two wings, main-line blue roofs,
# a clock tower (ticks only, no numerals) and a signal-red flag on top. Its own sprite (renders/hall.png).
# Kept under the heights the hall check allowed (body 0.20, tower 0.37, flag 0.45 above the plinth), so it hides
# no lot and no track behind it.
HZ = PT + 0.004                      # on the square
HX, HY = (HALL[0] + HALL[2]) / 2, (HALL[1] + HALL[3]) / 2


def l_hall(bm, w, d):
    tx, ty = HALL_TOWER[0] - HX, HALL_TOWER[1] - HY      # the clock tower, in the hall's own coordinates
    slabr(bm, 0.28, 0.2, 0.018, 0.0, 0.005, 0.0, LGT, r=0.008)
    steps(bm, 0.12, 0.0, -0.125, 0.0, n=3, run=0.007, rise=0.006)
    zf = 0.018
    # the wings
    for s in (-1, 1):
        wb = body(bm, 0.075, 0.15, 0.1, s * 0.1, 0.012, zf, TOP)
        band(bm, wb, zf + 0.092, 0.008, WHT, out=0.002)
        hip(bm, 0.075, 0.15, 0.036, s * 0.1, 0.012, zf + 0.1, over=0.008)
        for z in (zf + 0.012, zf + 0.056):
            wins(bm, wb, 'F', 2, z, 0.016, 0.03, fr=ACC)
        wins(bm, wb, 'R' if s > 0 else 'L', 3, zf + 0.012, 0.016, 0.03, fr=ACC)
        wins(bm, wb, 'R' if s > 0 else 'L', 3, zf + 0.056, 0.016, 0.03, fr=ACC)
    # the centre block, its portico and pediment
    cb = body(bm, 0.13, 0.15, 0.13, 0.0, 0.02, zf, TOP)
    band(bm, cb, zf + 0.122, 0.008, WHT, out=0.002)
    hip(bm, 0.13, 0.15, 0.03, 0.0, 0.02, zf + 0.13, over=0.008)
    win(bm, cb, 'F', 0.0, zf, 0.026, 0.05, m=INK, fr=ACC)
    for c in (-0.038, 0.038):
        win(bm, cb, 'F', c, zf + 0.014, 0.014, 0.034, fr=ACC)
    columns(bm, -0.052, 0.052, -0.082, zf, 0.086, 4, r=0.0068)
    blk(bm, 0.13, 0.04, 0.012, 0.0, -0.068, zf + 0.086, WHT, bev=0.0015)
    house(bm, 0.13, 0.05, 0.001, 0.03, 0.0, -0.066, zf + 0.098, 'y', m=WHT)
    roof(bm, 0.13, 0.05, 0.001, 0.03, 0.0, -0.066, zf + 0.098, 'y', over=0.006, th=0.007)
    roundwin(bm, 0.008, 0.0, -0.092, zf + 0.11, fr=ACC)
    # the clock tower
    zt = zf + 0.13
    t = body(bm, 0.07, 0.07, 0.15, tx, ty, zt, TOP)
    band(bm, t, zt + 0.03, 0.008, ACC)
    band(bm, t, zt + 0.146, 0.008, WHT, out=0.003)
    clock(bm, 0.024, tx, ty - 0.035, zt + 0.106, 'F')
    clock(bm, 0.024, tx + 0.035, ty, zt + 0.106, 'R')
    for c in (-0.016, 0.016):
        win(bm, t, 'F', c, zt + 0.045, 0.01, 0.026, fr=ACC)
        win(bm, t, 'R', c, zt + 0.045, 0.01, 0.026, fr=ACC)
    hip(bm, 0.07, 0.07, 0.05, tx, ty, zt + 0.154, over=0.007)
    zc = zt + 0.154 + 0.008 + 0.05
    setmat(sphere(bm, 0.0065, (tx, ty, zc + 0.002), seg=12), WHT)
    flag(bm, tx, ty, zc + 0.004, ph=0.075, fw=0.05, fh=0.03, m=RED, pole=WHT)
    # a hedge and a lamp either side of the steps
    for s in (-1, 1):
        slabr(bm, 0.07, 0.018, 0.02, s * 0.1, -0.11, 0.0, TRE, r=0.008, bev=0.003)
        lamp(bm, s * 0.068, -0.122, 0.0, h=0.07)


def recipe(key, bm, w, d):
    if key == 'hall':
        l_hall(bm, w, d)


make('Town Hall', bpy.data.collections['Town Hall'], 'hall', 'Blue', (HX, HY, HZ), 0.28, 0.22)
frame_on(['Town Hall', 'Town Square', 'Town Fountain', 'Town Central Station'])
print('Town Hall built')
