# Step 3, materials: the game's palette on soft matte vinyl, warm skin with rosy cheeks (and a rosy nose tip) painted
# in the shader, brass that shines, and the soft contact shadow under the feet (black fading to nothing).

sc = bpy.data.scenes[SCN]
ROUGH = {'Grey': 0.55, 'Slate': 0.5, 'White': 0.45, 'Ink': 0.5, 'Skin': 0.5, 'Mouth': 0.55, 'Tongue': 0.45,
         'Brass': 0.3, 'Steel': 0.25}
METAL = {'Brass': 0.85, 'Steel': 0.8}


def bsdf(m):
    return next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')


for n, hx in PAL.items():
    m = M(n)
    b = bsdf(m)
    b.inputs['Base Color'].default_value = lin(hx)
    b.inputs['Roughness'].default_value = ROUGH.get(n, 0.42)
    b.inputs['Metallic'].default_value = METAL.get(n, 0.0)
    m.diffuse_color = lin(hx)
    m.roughness = ROUGH.get(n, 0.42)
    m.metallic = METAL.get(n, 0.0)

# ---- skin: rose on the cheeks and the nose tip, fading into the skin (measured in the head's own space) ----
m = M('Skin')
nt = m.node_tree
b = bsdf(m)
tc = nt.nodes.new('ShaderNodeTexCoord')
tc.object = bpy.data.objects['Head']
dists = []
for c, r in ((head_pt(CHEEK[0], CHEEK[1])[0], (0.024, 0.03, 0.019)), (head_pt(-CHEEK[0], CHEEK[1])[0], (0.024, 0.03, 0.019)),
             (head_pt(0.0, NOSE_Z, 0.017)[0], (0.012, 0.012, 0.012))):
    sub = nt.nodes.new('ShaderNodeVectorMath')
    sub.operation = 'SUBTRACT'
    sub.inputs[1].default_value = c
    mul = nt.nodes.new('ShaderNodeVectorMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = (1 / r[0], 1 / r[1], 1 / r[2])
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    nt.links.new(tc.outputs['Object'], sub.inputs[0])
    nt.links.new(sub.outputs['Vector'], mul.inputs[0])
    nt.links.new(mul.outputs['Vector'], ln.inputs[0])
    dists.append(ln.outputs['Value'])
mn = nt.nodes.new('ShaderNodeMath')
mn.operation = 'MINIMUM'
nt.links.new(dists[0], mn.inputs[0])
nt.links.new(dists[1], mn.inputs[1])
mn2 = nt.nodes.new('ShaderNodeMath')
mn2.operation = 'MINIMUM'
nt.links.new(mn.outputs['Value'], mn2.inputs[0])
nt.links.new(dists[2], mn2.inputs[1])
ramp = nt.nodes.new('ShaderNodeValToRGB')
el = ramp.color_ramp.elements
skin, rose = lin(PAL['Skin']), lin(ROSE)
el[0].position, el[0].color = 0.25, [skin[i] * 0.3 + rose[i] * 0.7 for i in range(3)] + [1.0]
el[1].position, el[1].color = 1.0, skin
ramp.color_ramp.interpolation = 'EASE'
nt.links.new(mn2.outputs['Value'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])

# ---- the contact shadow: black, strongest in the middle of a unit disc, nothing at its rim ----
m = M('Shadow')
nt = m.node_tree
for nd in list(nt.nodes):
    nt.nodes.remove(nd)
out = nt.nodes.new('ShaderNodeOutputMaterial')
tc = nt.nodes.new('ShaderNodeTexCoord')
ln = nt.nodes.new('ShaderNodeVectorMath')
ln.operation = 'LENGTH'
mr = nt.nodes.new('ShaderNodeMapRange')
mr.interpolation_type = 'SMOOTHSTEP'
mr.inputs['From Min'].default_value = 0.0
mr.inputs['From Max'].default_value = 1.0
mr.inputs['To Min'].default_value = 1.0
mr.inputs['To Max'].default_value = 0.0
pw = nt.nodes.new('ShaderNodeMath')
pw.operation = 'POWER'
pw.inputs[1].default_value = 1.2
oi = nt.nodes.new('ShaderNodeObjectInfo')
mul = nt.nodes.new('ShaderNodeMath')
mul.operation = 'MULTIPLY'
em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = (0, 0, 0, 1)
tr = nt.nodes.new('ShaderNodeBsdfTransparent')
mx = nt.nodes.new('ShaderNodeMixShader')
L = nt.links
L.new(tc.outputs['Object'], ln.inputs[0])
L.new(ln.outputs['Value'], mr.inputs['Value'])
L.new(mr.outputs['Result'], pw.inputs[0])
L.new(pw.outputs['Value'], mul.inputs[0])
L.new(oi.outputs['Alpha'], mul.inputs[1])
L.new(mul.outputs['Value'], mx.inputs['Fac'])
L.new(tr.outputs['BSDF'], mx.inputs[1])
L.new(em.outputs['Emission'], mx.inputs[2])
L.new(mx.outputs['Shader'], out.inputs['Surface'])
m.diffuse_color = (0, 0, 0, 0.3)

# the hidden floor that bounces light up under the coat and the chin
b = bsdf(M('Bounce'))
b.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)
b.inputs['Roughness'].default_value = 1.0

show(sc, None, 1.1)
print('materials done')
