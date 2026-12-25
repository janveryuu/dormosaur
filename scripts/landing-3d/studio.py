"""Photographs the soft models with Blender's Cycles. Same axes as the page: y is up, the camera looks toward -z."""
import math, os, sys
import bpy, numpy as np
from mathutils import Matrix, Vector
from soft import OUT, rgb

lin = lambda c: tuple(np.where(np.array(c) <= .04045, np.array(c) / 12.92, ((np.array(c) + .055) / 1.055) ** 2.4))


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = kind; p.get_devices(); [setattr(d, 'use', d.type == kind) for d in p.devices]; s.cycles.device = 'GPU'; break
        except TypeError: pass
    s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.render.film_transparent = True; s.cycles.max_bounces = 6; return s


def clay(name, image=None, glow=0., sub=.0, fog=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    if image:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image, check_existing=True); t.image.alpha_mode = 'CHANNEL_PACKED'; l.new(t.outputs['Color'], b.inputs['Base Color']); l.new(t.outputs['Alpha'], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .48
    else:
        a = n.new('ShaderNodeVertexColor'); a.layer_name = 'c'; r = n.new('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; r.inputs[1].default_value = -.62; r.inputs[2].default_value = .86
        l.new(a.outputs['Color'], b.inputs['Base Color']); l.new(a.outputs['Alpha'], r.inputs[0]); l.new(r.outputs[0], b.inputs['Roughness'])
        if sub: b.inputs['Subsurface Weight'].default_value = sub; b.inputs['Subsurface Radius'].default_value = (4, 2.4, 1.8)
        if glow: l.new(a.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    if fog:                                                                                       # (near, far, colour, most): distance fades toward the sky
        near, far, colour, most = fog; out = n['Material Output']; cam = n.new('ShaderNodeCameraData'); r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = near, far, 0, most
        e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin(rgb(colour) / 255), 1); x = n.new('ShaderNodeMixShader'); l.new(cam.outputs['View Distance'], r.inputs[0]); l.new(r.outputs[0], x.inputs[0]); l.new(b.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], out.inputs['Surface'])
    return m


def put(mesh, mat, matrix=None, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata(mesh.p.tolist(), [], mesh.t.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if mesh.uv is None:
        c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a = np.ones((len(mesh.p), 4)); a[:, :3] = np.stack([lin(x) for x in (np.clip(mesh.c[:, :3], 0, 255) / 255).T], 1); a[:, 3] = mesh.c[:, 3] / 255; c.data.foreach_set('color', a.ravel())
    else:
        u = me.uv_layers.new(); i = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', i); uv = mesh.uv[i].copy(); uv[:, 1] = 1 - uv[:, 1]; u.data.foreach_set('uv', uv.ravel())
    me.normals_split_custom_set_from_vertices(mesh.n.tolist()); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if matrix is not None: o.matrix_world = matrix
    return o


def look(at, dist, yaw=0., pitch=.1, fov=22, size=(900, 900), shift=(0, 0)):
    s = bpy.context.scene; c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c; at = Vector(at)
    eye = at + Vector((math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch))) * dist; z = (eye - at).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x)
    c.matrix_world = Matrix(((x.x, y.x, z.x, eye.x), (x.y, y.y, z.y, eye.y), (x.z, y.z, z.z, eye.z), (0, 0, 0, 1))); c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(fov); c.data.clip_end = 60000; c.data.clip_start = 5; c.data.shift_x, c.data.shift_y = shift
    s.render.resolution_x, s.render.resolution_y = size; return c


def aim(o, frm, to=(0, 0, 0)):
    z = (Vector(frm) - Vector(to)).normalized(); x = Vector((0, 1, .001)).cross(z).normalized(); y = z.cross(x); o.matrix_world = Matrix(((x.x, y.x, z.x, frm[0]), (x.y, y.y, z.y, frm[1]), (x.z, y.z, z.z, frm[2]), (0, 0, 0, 1)))


def sun(frm, power=3., colour='#FFF2DC', soft=.12):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = lin(rgb(colour) / 255); d.angle = soft; o = bpy.data.objects.new('sun', d); bpy.context.scene.collection.objects.link(o); aim(o, frm); return o


def panel(frm, to, size, power, colour='#FFFFFF'):
    d = bpy.data.lights.new('p', 'AREA'); d.energy = power; d.size = size; d.color = lin(rgb(colour) / 255); o = bpy.data.objects.new('p', d); bpy.context.scene.collection.objects.link(o); aim(o, frm, to); return o


def sky(top, low, power=1.):
    """Light from above and below, in two colours."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; g = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); m = n.new('ShaderNodeMath'); m.operation = 'MULTIPLY_ADD'; m.inputs[1].default_value = .5; m.inputs[2].default_value = .5
    l.new(g.outputs['Generated'], s.inputs[0]); l.new(s.outputs['Y'], m.inputs[0]); l.new(m.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = (*lin(rgb(low) / 255), 1); r.color_ramp.elements[1].color = (*lin(rgb(top) / 255), 1); l.new(r.outputs[0], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = power


def shoot(path, samples=64):
    s = bpy.context.scene; s.cycles.samples = samples; s.render.filepath = path; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
