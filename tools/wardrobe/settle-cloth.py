# Settles a garment's main cloth on a body with Blender's cloth solver (headless).
#   Blender -b --factory-startup --python tools/wardrobe/settle-cloth.py -- <in.json> <out.json>
# in:  {"unit": metres per unit, "body": {"v": [...], "f": [...]}, "cloth": {"v": [...], "f": [...]}, "frames": n, settings...}
# out: {"v": [...]} cloth vertex positions after settling, same order and units as the input.
# The body is any posed, closed skin mesh: nothing here knows which character system it came from.
import bpy, json, sys
src, dst = sys.argv[sys.argv.index('--') + 1:][:2]
data = json.load(open(src)); unit = data.get('unit', 0.1)
# Our axes are Y up; Blender's gravity is -Z: (x, y, z) -> (x, -z, y).
to_b = lambda v: [(v[i] * unit, -v[i + 2] * unit, v[i + 1] * unit) for i in range(0, len(v), 3)]
tri = lambda f: [tuple(f[i:i + 3]) for i in range(0, len(f), 3)]
def mesh(name, d):
    m = bpy.data.meshes.new(name); m.from_pydata(to_b(d['v']), [], tri(d['f'])); m.update()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
body, cloth = mesh('body', data['body']), mesh('cloth', data['cloth'])
col = body.modifiers.new('collision', 'COLLISION').settings if False else None
body.modifiers.new('collision', 'COLLISION')
body.collision.thickness_outer = data.get('skinGap', 0.010); body.collision.thickness_inner = 0.02; body.collision.cloth_friction = data.get('friction', 25)
mod = cloth.modifiers.new('cloth', 'CLOTH'); s = mod.settings
s.quality = data.get('quality', 10); s.mass = data.get('mass', 0.0008); s.time_scale = 1.0
s.tension_stiffness = s.compression_stiffness = data.get('stretch', 15); s.shear_stiffness = data.get('shear', 5); s.bending_stiffness = data.get('bend', 0.5)
s.tension_damping = s.compression_damping = s.shear_damping = 5; s.bending_damping = 0.5; s.air_damping = 2
s.effector_weights.gravity = data.get('gravity', 1.0)
mod.collision_settings.use_collision = True; mod.collision_settings.distance_min = data.get('clothGap', 0.008); mod.collision_settings.collision_quality = 4
mod.collision_settings.use_self_collision = False
frames = data.get('frames', 30); sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; mod.point_cache.frame_start = 1; mod.point_cache.frame_end = frames
for f in range(1, frames + 1): sc.frame_set(f)
ev = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get()); out = []
for v in ev.data.vertices: out += [v.co.x / unit, v.co.z / unit, -v.co.y / unit]
json.dump({'v': [round(x, 5) for x in out], 'frames': frames}, open(dst, 'w'))
print('settled', len(out) // 3, 'vertices over', frames, 'frames')
