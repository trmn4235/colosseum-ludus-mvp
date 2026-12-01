"""Render exact runtime-deformed world vertices exported by the CPU rig harness."""
import bpy
import json
import sys
from pathlib import Path
from mathutils import Vector

arguments = sys.argv[sys.argv.index('--')+1:]
source, root, output = map(Path, arguments[:3])
views = arguments[3:] or ['front', 'three-quarter', 'right-side']
output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
for file in [root / 'gladiator-mobile-v217.glb', root / 'assets/armor-v301/roman_chest.glb', root / 'assets/armor-v301/manica_support.glb']:
    bpy.ops.import_scene.gltf(filepath=str(file))
materials = {m.name: m for m in bpy.data.materials}
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
for index, row in enumerate(json.loads(source.read_text())['meshes']):
    p, uv, indices = row['positions'], row['uv'], row['indices']
    vertices = [(p[i], -p[i+2], p[i+1]) for i in range(0, len(p), 3)]
    faces = [indices[i:i+3] for i in range(0, len(indices), 3)]
    mesh = bpy.data.meshes.new(row['name'] or 'mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    if uv:
        layer = mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:
            v = loop.vertex_index
            layer.data[loop.index].uv = (uv[v*2], 1-uv[v*2+1])
    mat = materials.get(row['material'])
    if not mat:
        mat = bpy.data.materials.new('neutral_'+str(index))
        mat.diffuse_color = (*row['color'], 1)
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
    obj = bpy.data.objects.new(row['name'] or 'neutral_'+str(index), mesh)
    bpy.context.collection.objects.link(obj)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = False
scene.render.resolution_x = 640
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.world = bpy.data.worlds.new('Studio')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.55,.57,.62,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .65
scene.view_settings.view_transform = 'AgX'
for name, position, energy, size in [('Key',(-3,-4,5),350,3),('Fill',(3,-3,3),200,3),('Rim',(2,3,5),400,2)]:
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = energy
    light.size = size
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector((0,0,1.1))-obj.location).to_track_quat('-Z','Y').to_euler()
cam = bpy.data.cameras.new('Camera')
obj = bpy.data.objects.new('Camera', cam)
scene.collection.objects.link(obj)
scene.camera = obj
cam.type = 'ORTHO'
cam.ortho_scale = 1.8
target = Vector((0,0,1.13))
for name, position in [('front',(0,-4,1.38)),('three-quarter',(-2.4,-3.6,1.55)),('right-side',(-4,-.05,1.38))]:
    if name not in views:
        continue
    obj.location = position
    obj.rotation_euler = (target-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = str(output / ('worn-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
