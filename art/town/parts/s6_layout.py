# Step 6, layout: where everything lands in the pictures, for the page. Pixels as world_to_camera_view gives them
# (px = u * 2400, py = (1 - v) * 1500); an anchor is the lot's centre on the ground, depth the camera's distance to
# it (larger is further: draw far to near). Tracks: each line's centreline at rail-top height, from its first
# station to its last, a point every 5 cm so the curves are followed. Needs to_px from s5_render.py.
import json

RAIL_Z = TZ + TT / 2
STEP = 0.05


def anchor(ob):
    x, y, d = to_px(ob.location)
    return [round(x, 1), round(y, 1)], round(d, 4)


def track_px(key):
    d = DIST[key]
    ids = LINE[key][2]
    pl = fillet_path(d['path'], d['fillet'])
    s0 = d['s0']
    s1 = d['s0'] + d['step'] * (len(ids) - 1)
    if LOT_OVR.get(ids[-1], {}).get('end'):
        s1 = length(pl) - 0.09
    n = max(1, int(math.ceil((s1 - s0) / STEP)))
    out = []
    for i in range(n + 1):
        p, t = at_length(pl, s0 + (s1 - s0) * i / n)
        x, y, dd = to_px((p[0], p[1], RAIL_Z))
        out.append([round(x, 1), round(y, 1)])
    return out


lay = {'size': [FW, FH], 'lots': {}, 'landmarks': {}, 'tracks': {}}
for L in P['lots']:
    a, dpt = anchor(bpy.data.objects['Town B ' + L['id']])
    lay['lots'][L['id']] = {'line': L['line'], 'anchor': a, 'depth': dpt}
for k in P['marks']:
    a, dpt = anchor(bpy.data.objects['Town L ' + k])
    lay['landmarks'][k] = {'anchor': a, 'depth': dpt}
a, dpt = anchor(bpy.data.objects['Town Crane'])
lay['crane'] = {'lot': 'init', 'anchor': a, 'depth': dpt}
a, dpt = anchor(bpy.data.objects['Town Pin'])
lay['pin'] = {'lot': 'init', 'anchor': a, 'depth': dpt}
for k, name, col, ids in LINES:
    lay['tracks'][k] = track_px(k)
a, dpt = anchor(bpy.data.objects['Town Hall'])
lay['hall'] = {'anchor': a, 'depth': dpt}
LAYOUT_JSON = json.dumps(lay, separators=(',', ':'))
print('LAYOUT', LAYOUT_JSON)
