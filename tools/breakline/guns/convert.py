# Turn one model of the 3D Model Haven guns set (CC0, archive.org item gun_models.7z, extracted into $GUN_PACK) into a weapon-space GLB:
# -Z forward, +Y up, slide top and rear where the class's hands expect them, 1K WebP textures. Needs bpy and Pillow.
#   GUN_PACK=<folder> python3 -I tools/breakline/guns/convert.py -- <glock|walther|mossberg> <out.glb> ['{"length":0.25}']
import bpy, sys, math, os, json
from mathutils import Vector, Matrix
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
X = os.environ.get('GUN_PACK', 'gunpack'); TMP = os.environ.get('GUN_TMP', '/tmp/gun-tex'); os.makedirs(TMP, exist_ok=True)
args = sys.argv[sys.argv.index('--') + 1:]; name, out = args[0], args[1]; over = json.loads(args[2]) if len(args) > 2 else {}
G = {
  'glock':   dict(fbx='Glock_01/Glock_01.FBX', keep={'Glock_low': ('Glock_01/Glock_01_Textures/Glock_01', 1024), 'Magazine_Full_low': ('Glock_01/Glock_01_Textures/Glock_01_Magazine', 512)}, turn=180, length=.186, top=.09, rear=.045),
  'walther': dict(fbx='Walther_01/Walther_01.FBX', keep={'Walther_PPK_Whole_low': ('Walther_01/Walther_01_Textures/Walther_01', 1024)}, turn=90, length=.25, top=.09, rear=.045),
  'vector':  dict(fbx='KrissVector_01/KrissVector_01.FBX', keep={'Rifle_Whole_low': ('KrissVector_01/KrissVector_01_Textures/KrissVector_01', 1024), 'Magazine_Whole_low': ('KrissVector_01/KrissVector_01_Textures/KrissVector_01_Magazine_Extended', 512)}, turn=90, length=.6, top=.2, rear=.3),
  'mossberg': dict(fbx='Mossberg500_01/Mossberg500_01.FBX', keep={'Mossberg500_low': ('Mossberg500_01/Mossberg500_01_Textures/Mossberg500_01', 1024), 'Forend_low': ('Mossberg500_01/Mossberg500_01_Textures/Mossberg500_01_Forend', 512), 'Stock_low': ('Mossberg500_01/Mossberg500_01_Textures/Mossberg500_01_Stock', 512), 'Tube_low': ('Mossberg500_01/Mossberg500_01_Textures/Mossberg500_01_MagazineTube', 256)}, turn=180, length=1.0, top=.12, rear=.42),
}[name]
G.update(over)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(X, G['fbx']))
for o in list(bpy.data.objects):
    if o.name not in G['keep']: bpy.data.objects.remove(o, do_unlink=True)
objs = list(bpy.data.objects)
def small(prefix, kind, size):
    src = None
    for cand in (f'{prefix}_8-bit_{kind}.png', f'{prefix}_8-bit_{kind}.png.png'):
        if os.path.exists(os.path.join(X, cand)): src = os.path.join(X, cand)
    if not src: return None
    dst = os.path.join(TMP, os.path.basename(prefix) + f'_{kind}_{size}.png')
    if not os.path.exists(dst):
        im = Image.open(src); im = im.convert('RGB') if im.mode not in ('RGB',) else im; im.resize((size, size), Image.LANCZOS).save(dst)
    return dst
for o in objs:
    prefix, size = G['keep'][o.name]
    m = bpy.data.materials.new(os.path.basename(prefix)); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    def tex(kind, srgb):
        p = small(prefix, kind, size)
        if not p: return None
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(p); n.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; return n
    d = tex('Diffuse', True); n = tex('Normal', False); r = tex('OcclusionRoughnessMetallic', False)
    if d: nt.links.new(d.outputs['Color'], b.inputs['Base Color'])
    if n: nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if r: sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs['Color'], sp.inputs['Color']); nt.links.new(sp.outputs['Green'], b.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], b.inputs['Metallic'])
    o.data.materials.clear(); o.data.materials.append(m)
    o.parent = None
# bake the placement into the vertices
def bounds():
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for o in objs:
        for v in o.data.vertices:
            p = o.matrix_world @ v.co
            for i in range(3): mn[i] = min(mn[i], p[i]); mx[i] = max(mx[i], p[i])
    return mn, mx
R = Matrix.Rotation(math.radians(G['turn']), 4, 'Z')
for o in objs: o.matrix_world = R @ o.matrix_world
bpy.context.view_layer.update(); mn, mx = bounds()
s = G['length'] / (mx.y - mn.y); S = Matrix.Scale(s, 4)
for o in objs: o.matrix_world = S @ o.matrix_world
bpy.context.view_layer.update(); mn, mx = bounds()
Tm = Matrix.Translation(Vector((-(mn.x + mx.x) / 2, -G['rear'] - mn.y, G['top'] - mx.z)))
for o in objs:
    o.matrix_world = Tm @ o.matrix_world
bpy.context.view_layer.update()
for o in objs:
    o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    if o.matrix_world.determinant() < 0: o.data.flip_normals()
mn, mx = bounds(); print('BOUNDS', name, [round(v, 3) for v in mn], [round(v, 3) for v in mx])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_apply=True, export_yup=True)
print('WROTE', out, os.path.getsize(out) // 1024, 'KB')
