"""Mainline dioramas: rebuild the whole set from nothing.

The model lives in parts/: common.py (measures, palette, helpers) and one file per step,
run in order. Each step starts with common.py.

The first six (BRIEF.md):
  s1_blockout   clean the last build, named materials (in clay), the kit as plain volumes,
                the six dioramas laid out (01-06) and a kit scene (00-kit)
  s2_shapes     the kit's real forms; every diorama updates because they share the kit meshes
  s3_materials  the game's palette, the glowing HEAD ring and its halo
  s4_light      one studio linked into every scene, world, shadow catcher, cameras, render settings

Set A of BRIEF-2.md, ten more concept dioramas (07-16) and the new kit pieces (00-kit-more):
  a1_blockout   new materials in clay, the new kit as plain volumes, the ten dioramas laid out
  a2_shapes     the new kit's real forms
  a3_materials  their colours: ghost, yellow, gold, lit lamps, the scanning plane
  a4_light      the same studio, render settings and fitted cameras; a small light under each lit lamp

Set B of BRIEF-2.md, 4-second loops of 01-06 (96 frames at 24 fps; frame 1 is the still):
  b1_loops      the trains, the next page, the waving flag's shape keys, a glow copy per HEAD ring, and a key on
                every frame of everything that moves. Render the frames with render_loops.py.

Set C of BRIEF-2.md, the badge medals (badge-<id>, one scene and orthographic camera each, 512 x 512):
  c1_medals     the coin (a turned gold body, raised rim, enamel face) and each badge's raised symbol
  c2_finish     gold, enamel and pale-grey colours; the studio's lights and a floor the camera can't see;
                the cameras, straight on and 15 degrees up; output to renders/badges/<id>.png

Live Blender (MCP, safe mode): send common.py + one step per call, in this order.
Headless:  Blender -b --python build.py -- [--render] [--save PATH]
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ('s1_blockout', 's2_shapes', 's3_materials', 's4_light',
         'a1_blockout', 'a2_shapes', 'a3_materials', 'a4_light',
         'b1_loops', 'c1_medals', 'c2_finish')
STILLS = ('01-three-areas', '02-commits', '03-branch', '04-merge', '05-remote', '06-network',
          '07-rebase', '08-conflict', '09-stash', '10-reset', '11-cherry-pick', '12-bisect', '13-tags',
          '14-pull-request', '15-fork', '16-ci')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def read(name):
    with open(os.path.join(HERE, 'parts', name + '.py')) as f:
        return f.read()


common = read('common')
for step in STEPS:
    exec(compile(common + '\n' + read(step), step, 'exec'), {'__name__': '__main__'})
    print('step done:', step)

if '--render' in args:
    for name in list(STILLS) + [sc.name for sc in bpy.data.scenes if sc.name.startswith('badge-')]:
        bpy.ops.render.render(write_still=True, scene=name)
        print('rendered', bpy.data.scenes[name].render.filepath)

if '--save' in args:
    startup = bpy.data.scenes.get('Scene')
    if startup and set(o.name for o in startup.objects) <= {'Camera', 'Cube', 'Light'}:
        for o in list(startup.objects):
            bpy.data.objects.remove(o)
        bpy.data.scenes.remove(startup)
    bpy.ops.wm.save_as_mainfile(filepath=args[args.index('--save') + 1])
