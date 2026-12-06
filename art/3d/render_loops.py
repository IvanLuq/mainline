"""Render the set B loops (BRIEF-2) from the saved file, in the background, one scene per run.

    Blender -b mainline-dioramas.blend -S 02-commits --python render_loops.py -- [--check]

-S makes the loop's scene the one on show, so Blender evaluates its animation on every frame.
Frames: 960 x 600 (60 % of the stills), 64 samples, denoised, to renders/anim/<scene>/0001.png ... 0096.png.
--check renders only frame 1 with the stills' own settings (1600 x 1000, 160 samples) to
renders/anim/<scene>-still-check.png, to compare with renders/<scene>.png.
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
sc = bpy.context.scene
r = sc.render
os.makedirs(os.path.join(HERE, 'renders', 'anim'), exist_ok=True)
if '--check' in args:
    sc.frame_set(1)
    r.filepath = os.path.join(HERE, 'renders', 'anim', sc.name + '-still-check.png')
    bpy.ops.render.render(write_still=True)
else:
    r.resolution_percentage = 60
    sc.cycles.samples = 64
    r.filepath = os.path.join(HERE, 'renders', 'anim', sc.name, '####')
    bpy.ops.render.render(animation=True)
print('done', sc.name)
