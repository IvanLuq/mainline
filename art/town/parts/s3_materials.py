# Step 3, materials: the dioramas' toy plastic in the game's palette (matte, a soft sheen), calm water, frosted
# glass, the HEAD ring that gives red light and its halo fading out on the ground. Copied from art/3d/parts/s3.

ROUGH = {'Top': 0.6, 'Side': 0.55, 'White': 0.42, 'Ink': 0.5, 'Light': 0.58, 'Tree': 0.7, 'TreeDark': 0.7,
         'Glass': 0.2, 'Water': 0.25}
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
(b.inputs.get('Emission Color') or b.inputs.get('Emission')).default_value = lin(PAL['Red'])
b.inputs['Emission Strength'].default_value = 6.0
m.diffuse_color = lin(PAL['Red'])

# Halo: red light on the ground, strongest at the ring and fading out to nothing at its edge (object space, so it
# follows the pin's scale).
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

# buildings drew in a light grey while their shapes were judged; now each face shows its material
for ob in town().objects:
    ob.color = (1, 1, 1, 1)
show()
print('materials done')
