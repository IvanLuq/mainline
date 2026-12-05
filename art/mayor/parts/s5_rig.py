# Step 5, rig: an armature with a body bone, a head bone, and for each arm an upper arm, a forearm and a hand. Every
# rigid part follows its bone; the sleeves bend with smooth weights (dual quaternion, so the elbows keep their volume).
# The props wait in the hands, hidden until a pose shows them.

sc = bpy.data.scenes[SCN]
co = bpy.data.collections['Hedley']
vl = sc.view_layers[0]

ad = bpy.data.armatures.new('Rig')
rig = bpy.data.objects.new('Rig', ad)
co.objects.link(rig)
rig.show_in_front = True
ad.display_type = 'OCTAHEDRAL'
vl.objects.active = rig
with bpy.context.temp_override(scene=sc, view_layer=vl, active_object=rig, object=rig, selected_objects=[rig],
                               selected_editable_objects=[rig]):
    bpy.ops.object.mode_set(mode='EDIT')
eb = ad.edit_bones


def bone(name, head, tail, z, parent=None, connect=False):
    b = eb.new(name)
    b.head = head
    b.tail = tail
    b.align_roll(Vector(z))
    if parent:
        b.parent = eb[parent]
        b.use_connect = connect


bone('spine', (0, 0, HIP), (0, 0, NECK), (0, -1, 0))
bone('head', (0, 0, NECK), (0, 0, HC.z + HR.z), (0, -1, 0), 'spine', True)
for side in 'LR':
    A = rest_arm(side)
    bone('upper_arm.' + side, A['S'], A['E'], zcol(A['upper']), 'spine')
    bone('forearm.' + side, A['E'], A['W'], zcol(A['fore']), 'upper_arm.' + side, True)
    bone('hand.' + side, A['W'], A['W'] + A['d'] * HL, zcol(A['hand']), 'forearm.' + side, True)
with bpy.context.temp_override(scene=sc, view_layer=vl, active_object=rig, object=rig, selected_objects=[rig],
                               selected_editable_objects=[rig]):
    bpy.ops.object.mode_set(mode='OBJECT')

bones = ad.bones


def to_bone(name, bname, basis=None):
    """Parent an object to a bone, keeping where it is (or putting it at basis, in rest-pose world space)."""
    ob = bpy.data.objects[name]
    bn = bones[bname]
    P = bn.matrix_local @ Matrix.Translation((0, bn.length, 0))
    mw = basis if basis is not None else ob.matrix_basis.copy()
    ob.parent = rig
    ob.parent_type = 'BONE'
    ob.parent_bone = bname
    ob.matrix_parent_inverse = P.inverted()
    ob.matrix_basis = mw


for n in ('Coat', 'Collar', 'Buttons', 'Chain', 'Medallion'):
    to_bone(n, 'spine')
for n in ('Head', 'Ears', 'Nose', 'Hair', 'Cap', 'Cap peak', 'Badge', 'Eyes', 'Eyes happy', 'Brow L', 'Brow R',
          'Mouth smile', 'Mouth grin', 'Mouth talk', 'Mouth o', 'Mouth wavy'):
    to_bone(n, 'head')
for side in 'LR':
    for kind in ('', ' point', ' grip'):
        to_bone('Glove ' + side + kind, 'hand.' + side)
for n, side in (('Paddle', 'R'), ('Map', 'R'), ('Scissors', 'L'), ('Ribbon', 'L')):
    bn = bones['hand.' + side]
    g = PROP_GRIP['Scissors' if n == 'Ribbon' else n]
    to_bone(n, 'hand.' + side, bn.matrix_local @ Matrix.Translation(GRIP) @ Matrix.Translation(-Vector(g)))
    ob = bpy.data.objects[n]
    ob.hide_viewport = ob.hide_render = True

for n in ('Leg L', 'Leg R', 'Shoe L', 'Shoe R'):
    ob = bpy.data.objects[n]
    ob.parent = rig

# the sleeves: shoulder ball and upper part on the upper arm, the rest on the forearm, blended over the elbow
for side in 'LR':
    A = rest_arm(side)
    ob = bpy.data.objects['Sleeve ' + side]
    ob.parent = rig
    gu = ob.vertex_groups.new(name='upper_arm.' + side)
    gf = ob.vertex_groups.new(name='forearm.' + side)
    me = ob.data
    for v in me.vertices:
        t = (v.co - A['S']).dot(A['d'])
        w = min(max((t - (UA - 0.022)) / 0.044, 0.0), 1.0)
        w = w * w * (3 - 2 * w)
        gu.add([v.index], 1.0 - w, 'REPLACE')
        gf.add([v.index], w, 'REPLACE')
    md = ob.modifiers.new('Rig', 'ARMATURE')
    md.object = rig
    md.use_deform_preserve_volume = True

pose = rig.pose
for pb in pose.bones:
    pb.rotation_mode = 'QUATERNION'

show(sc, None, 1.1)
print('rig done')
