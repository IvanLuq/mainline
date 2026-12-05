"""Mayor Hedley: rebuild the model from nothing, in steps (like art/3d).

parts/common.py holds the measures, palette and helpers; each step runs after it, in this order:

  s1_blockout   clean the last build, the scene, named materials in clay, the mayor as plain volumes at size
  s2_head       head, face (eyes, brows, nose, one mouth per expression), hair, the peaked cap and its badge
  s2_body       pear-shaped coat, collar, buttons, chain of office and medallion, sleeves, legs, shoes
  s2_hands      gloves: open mitten, pointing hand and gripping fist for each hand
  s2_props      signal paddle, rolled-out map, ceremonial scissors and the cut ribbon
  s3_materials  the game's palette on matte vinyl, skin with rosy cheeks, brass, the contact shadow
  s4_light      the dioramas' studio turned to this camera, world, bounce floor, shadow, cameras, render settings
  s5_rig        armature, parts parented to bones, sleeves weighted
  s5b_anim_parts  the scissors in two halves, the eyes' highlights apart, the ribbon's flutter keys, the talking
                mouth's frame, the head and arms keeping their size as the body breathes, the shadow's base size
  s6_poses      each pose's still on the first frame of its loop (101, 201, ... and 1101, ...), with markers
  s9_anim       every frame of every loop (48 frames each), keyed
  s7_render     renders/full-*.png and renders/head-*.png
  s10_anim_render  renders/anim/<loop>/0001.png ...
  s8_save       mayor.blend

Live Blender (MCP, safe mode): send common.py + one step per call, in this order. From s5b on, the first part of
common.py (down to '# ==== modelling ====') is enough, and s6 and s9 also need parts/posing.py before them.
Headless:  blender -b --python build.py -- [--render] [--anim] [--save]
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ('s1_blockout', 's2_head', 's2_body', 's2_hands', 's2_props', 's3_materials', 's4_light', 's5_rig', 's5b_anim_parts',
         's6_poses', 's9_anim')
POSING = ('s6_poses', 's9_anim')       # these run after parts/posing.py
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def read(name):
    with open(os.path.join(HERE, 'parts', name + '.py')) as f:
        return f.read()


common = read('common')
steps = STEPS + (('s7_render',) if '--render' in args else ()) + (('s10_anim_render',) if '--anim' in args else ())
for step in steps + (('s8_save',) if '--save' in args else ()):
    code = common + '\n' + (read('posing') + '\n' if step in POSING else '') + read(step)
    exec(compile(code, step, 'exec'), {'__name__': '__main__'})
    print('step done:', step)
