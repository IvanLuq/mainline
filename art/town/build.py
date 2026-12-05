"""Mainline City: the town on the game's home screen, built in Blender from the scripts in parts/.

These are the same scripts that built it step by step in the live Blender (blockout, the building kit, materials,
light and camera, renders, layout). Each run makes the scene 'Mainline City' again from nothing (only data named
'Town ...' is touched), so the result is the same every time.

  blender -b --python build.py                      # build and print the layout
  blender -b --python build.py -- --render --save   # also render renders/*.png, write layout.json, save the .blend
  python3 parts/clean.py                             # then take the denoiser's faint speckle out of the renders

parts/: plan.py (the town plan, pure math), common.py (helpers), kit.py (the building kit), then one file per step:
s1_blockout, s2_<district> (one per line), s2_hall (the Town Hall), s2_site (the crane and the HEAD pin),
s3_materials, s4_light (studio, world, camera), s5_render (base and sprites), s6_layout (layout.json).
"""
import bpy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ('blockout', 'shapes', 'materials', 'light')
FILES = {
    'blockout': ['s1_blockout.py'],
    'shapes': ['s2_basics.py', 's2_branches.py', 's2_rewrite.py', 's2_undo.py', 's2_pro.py', 's2_remote.py',
               's2_github.py', 's2_hall.py', 's2_site.py'],
    'materials': ['s3_materials.py'],
    'light': ['s4_light.py'],
}
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
G = {'__name__': 'mainline_town'}


def run(name):
    path = os.path.join(HERE, 'parts', name)
    with open(path) as f:
        exec(compile(f.read(), path, 'exec'), G)


def pretty(lay):
    """layout.json, one lot per line and one track per line."""
    out = ['{', '  "size": %s,' % json.dumps(lay['size'])]
    for key in ('lots', 'landmarks'):
        out.append('  "%s": {' % key)
        items = list(lay[key].items())
        for i, (k, v) in enumerate(items):
            out.append('    %s: %s%s' % (json.dumps(k), json.dumps(v), ',' if i < len(items) - 1 else ''))
        out.append('  },')
    out += ['  "crane": %s,' % json.dumps(lay['crane']), '  "pin": %s,' % json.dumps(lay['pin']), '  "tracks": {']
    items = list(lay['tracks'].items())
    for i, (k, v) in enumerate(items):
        out.append('    %s: %s%s' % (json.dumps(k), json.dumps(v, separators=(',', ':')), ',' if i < len(items) - 1 else ''))
    out += ['  },', '  "hall": %s' % json.dumps(lay['hall']), '}']
    return '\n'.join(out) + '\n'


for n in ('plan.py', 'common.py', 'kit.py'):
    run(n)
for step in STEPS:
    for f in FILES[step]:
        run(f)

P = G['P']
if '--render' in ARGS:
    G['JOBS'] = ['base'] + [L['id'] for L in P['lots']] + ['L ' + k for k in P['marks']] + ['crane', 'pin', 'hall']
else:
    G['JOBS'] = []
run('s5_render.py')
run('s6_layout.py')
if '--render' in ARGS:
    with open(os.path.join(HERE, 'layout.json'), 'w') as f:
        f.write(pretty(json.loads(G['LAYOUT_JSON'])))
    print('layout.json written; now run: python3 parts/clean.py')
if '--save' in ARGS:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'mainline-town.blend'))
