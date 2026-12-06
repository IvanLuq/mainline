# Set A, step 3, materials: the new pieces' colours. Ghost is the game's "unreachable" look (pale and
# see-through), lamps give light, the scanning plane is a faint green sheet.


def bsdf(n):
    return next(nd for nd in M(n).node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')


for n, rough, metal in (('Yellow', 0.4, 0.0), ('Gold', 0.3, 0.55), ('LampOff', 0.12, 0.0)):
    b = bsdf(n)
    b.inputs['Base Color'].default_value = lin(PAL_A[n])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    M(n).diffuse_color = lin(PAL_A[n])

b = bsdf('Ghost')
b.inputs['Base Color'].default_value = lin(PAL_A['Ghost'])
b.inputs['Roughness'].default_value = 0.5
b.inputs['Alpha'].default_value = 0.38
M('Ghost').diffuse_color = (*lin(PAL_A['Ghost'])[:3], 0.38)

b = bsdf('Glass')
b.inputs['Base Color'].default_value = (1, 1, 1, 1)
b.inputs['Roughness'].default_value = 0.05
b.inputs['Alpha'].default_value = 0.14
M('Glass').diffuse_color = (1, 1, 1, 0.14)

for n, k in (('LampGreen', LAMP_K['green']), ('LampAmber', LAMP_K['amber'])):
    b = bsdf(n)
    b.inputs['Base Color'].default_value = lin(PAL_A[n])
    b.inputs['Roughness'].default_value = 0.25
    b.inputs['Emission Color'].default_value = lin(PAL_A[n])
    b.inputs['Emission Strength'].default_value = k
    M(n).diffuse_color = lin(PAL_A[n])

m = M('Scan')
nt = m.node_tree
for nd in list(nt.nodes):
    nt.nodes.remove(nd)
out = nt.nodes.new('ShaderNodeOutputMaterial')
at = nt.nodes.new('ShaderNodeAttribute')
at.attribute_name = 'shade'
tr = nt.nodes.new('ShaderNodeBsdfTransparent')
em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = lin(PAL_A['Scan'])
em.inputs['Strength'].default_value = LAMP_K['scan']
mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(at.outputs['Fac'], mx.inputs['Fac'])
nt.links.new(tr.outputs['BSDF'], mx.inputs[1])
nt.links.new(em.outputs['Emission'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
m.diffuse_color = (*lin(PAL_A['Scan'])[:3], 0.15)

show(bpy.data.scenes['00-kit-more'], 2.0)
print('set A materials done')
