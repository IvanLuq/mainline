"""Mainline map sprites: rebuild the pieces from nothing and (optionally) render them.

The model lives in parts/: common.py (camera, measures, palette, helpers) and one file per step,
run in order. Each step starts with common.py. The kit, palette and light are copied from art/3d.

  s1_clay       clean the last build, named materials (in clay), the pieces as plain volumes,
                the scenes: map-kit (every piece, to watch) and one per sprite (stn, jct, pin, track-preview)
  s2_shapes     the real forms: ringed station, junction with its white lip, the pin, the track bar, shadows
  s3_materials  the palette and the 12 line colours; the contact shadow material
  s4_light      the dioramas' studio light and world, Standard view transform; one ortho camera per sprite
  s5_render     renders/: stn-<hex>.png x 12, jct.png, pin.png, track-preview.png

Live Blender (MCP, safe mode): send common.py + one step per call, in this order.
Headless:  Blender -b --python build.py -- [--render] [--save PATH]
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ('s1_clay', 's2_shapes', 's3_materials', 's4_light')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def read(name):
    with open(os.path.join(HERE, 'parts', name + '.py')) as f:
        return f.read()


common = read('common')
for step in STEPS + (('s5_render',) if '--render' in args else ()):
    exec(compile(common + '\n' + read(step), step, 'exec'), {'__name__': '__main__'})
    print('step done:', step)

if '--save' in args:
    empty = bpy.data.scenes.get('Scene')
    if empty and len(empty.objects) == 0:
        bpy.data.scenes.remove(empty)
    bpy.ops.wm.save_as_mainfile(filepath=args[args.index('--save') + 1])
