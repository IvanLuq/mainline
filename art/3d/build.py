"""Mainline dioramas: rebuild the whole set from nothing.

The model lives in parts/: common.py (measures, palette, helpers) and one file per step,
run in order. Each step starts with common.py.

  s1_blockout   clean the last build, named materials (in clay), the kit as plain volumes,
                the six dioramas laid out (01-06) and a kit scene (00-kit)
  s2_shapes     the kit's real forms; every diorama updates because they share the kit meshes
  s3_materials  the game's palette, the glowing HEAD ring and its halo
  s4_light      one studio linked into every scene, world, shadow catcher, cameras, render settings

Live Blender (MCP, safe mode): send common.py + one step per call, in this order.
Headless:  Blender -b --python build.py -- [--render] [--save PATH]
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ('s1_blockout', 's2_shapes', 's3_materials', 's4_light')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def read(name):
    with open(os.path.join(HERE, 'parts', name + '.py')) as f:
        return f.read()


common = read('common')
for step in STEPS:
    exec(compile(common + '\n' + read(step), step, 'exec'), {'__name__': '__main__'})
    print('step done:', step)

if '--render' in args:
    for name in ('01-three-areas', '02-commits', '03-branch', '04-merge', '05-remote', '06-network'):
        bpy.ops.render.render(write_still=True, scene=name)
        print('rendered', bpy.data.scenes[name].render.filepath)

if '--save' in args:
    startup = bpy.data.scenes.get('Scene')
    if startup and set(o.name for o in startup.objects) <= {'Camera', 'Cube', 'Light'}:
        for o in list(startup.objects):
            bpy.data.objects.remove(o)
        bpy.data.scenes.remove(startup)
    bpy.ops.wm.save_as_mainfile(filepath=args[args.index('--save') + 1])
