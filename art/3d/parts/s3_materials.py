# Step 3, materials: the game's palette on toy plastic, the glowing HEAD ring and its soft halo.

ROUGH = {'Top': 0.6, 'Side': 0.55, 'White': 0.42, 'Ink': 0.5}
for n, hx in PAL.items():
    m = M(n)
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(hx)
    b.inputs['Roughness'].default_value = ROUGH.get(n, 0.38)
    m.diffuse_color = lin(hx)

# HEAD ring: signal red that gives light.
m = M('Glow')
b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
b.inputs['Base Color'].default_value = lin(PAL['Red'])
b.inputs['Roughness'].default_value = 0.4
b.inputs['Emission Color'].default_value = lin(PAL['Red'])
b.inputs['Emission Strength'].default_value = 6.0
m.diffuse_color = lin(PAL['Red'])

# Halo: red light on the floor, strongest at the ring and fading out to nothing at 15 cm.
m = M('Halo')
nt = m.node_tree
for nd in list(nt.nodes):
    nt.nodes.remove(nd)
out = nt.nodes.new('ShaderNodeOutputMaterial')
tc = nt.nodes.new('ShaderNodeTexCoord')
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (1 / 0.15, 1 / 0.15, 1 / 0.15)
gr = nt.nodes.new('ShaderNodeTexGradient')
gr.gradient_type = 'SPHERICAL'
cr = nt.nodes.new('ShaderNodeValToRGB')
el = cr.color_ramp.elements
el[0].position, el[0].color = 0.0, (0, 0, 0, 1)
el[1].position, el[1].color = 0.48, (0.45, 0.45, 0.45, 1)
e2 = el.new(0.75)
e2.color = (0.0, 0.0, 0.0, 1)
cr.color_ramp.interpolation = 'EASE'
em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = lin(PAL['Red'])
em.inputs['Strength'].default_value = 1.4
tr = nt.nodes.new('ShaderNodeBsdfTransparent')
mx = nt.nodes.new('ShaderNodeMixShader')
L = nt.links
L.new(tc.outputs['Object'], mp.inputs['Vector'])
L.new(mp.outputs['Vector'], gr.inputs['Vector'])
L.new(gr.outputs['Fac'], cr.inputs['Fac'])
L.new(cr.outputs['Color'], mx.inputs['Fac'])
L.new(tr.outputs['BSDF'], mx.inputs[1])
L.new(em.outputs['Emission'], mx.inputs[2])
L.new(mx.outputs['Shader'], out.inputs['Surface'])
m.diffuse_color = (*lin(PAL['Red'])[:3], 0.2)

show(bpy.data.scenes['02-commits'])
print('materials done')
