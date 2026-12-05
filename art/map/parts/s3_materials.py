# Step 3, materials: the dioramas' matte vinyl (art/3d/parts/s3_materials.py), the 12 line colours,
# and the contact shadow (black, its opacity from the mesh's 'shade' attribute).

ROUGH = {'White': 0.42, 'Ink': 0.5}
for n, hx in list(PAL.items()) + [('Line ' + h, h) for h in LINES]:
    m = M(n)
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(hx)
    b.inputs['Roughness'].default_value = ROUGH.get(n, 0.38)
    m.diffuse_color = lin(hx)

m = M('Shadow')
nt = m.node_tree
for nd in list(nt.nodes):
    nt.nodes.remove(nd)
out = nt.nodes.new('ShaderNodeOutputMaterial')
at = nt.nodes.new('ShaderNodeAttribute')
at.attribute_name = 'shade'
tr = nt.nodes.new('ShaderNodeBsdfTransparent')
em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = (0, 0, 0, 1)
mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(at.outputs['Fac'], mx.inputs['Fac'])
nt.links.new(tr.outputs['BSDF'], mx.inputs[1])
nt.links.new(em.outputs['Emission'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
m.diffuse_color = (0, 0, 0, 0.3)

show(bpy.data.scenes['map-kit'])
print('materials done')
