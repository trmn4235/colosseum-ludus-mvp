"""Deterministic selected-item transforms. Run in Blender; no geometry reduction."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]);out=Path(args[1]);out.mkdir(parents=True,exist_ok=True)
for item,filename in [('roman_chest','roman-armor-source.glb'),('manica_support','arm-support-source.glb')]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(source/filename),merge_vertices=False,disable_bone_shape=True)
 obj=next(o for o in bpy.context.scene.objects if o.type=='MESH')
 world=obj.matrix_world.copy(); coords=[world@v.co for v in obj.data.vertices]
 lo=Vector([min(v[i] for v in coords) for i in range(3)]);hi=Vector([max(v[i] for v in coords) for i in range(3)]);c=(lo+hi)*.5;size=hi-lo
 if item=='roman_chest':basis=Matrix.Diagonal((.62/size.x,.28/size.y,.605/size.z,1))
 else:basis=Matrix(((0,.18/size.y,0,0),(0,0,-.18/size.z,0),(-.25/size.x,0,0,0),(0,0,0,1)))
 transform=basis@Matrix.Translation(-c)@world
 normal_transform=transform.to_3x3().inverted().transposed()
 normals=[(normal_transform@n.vector).normalized() for n in obj.data.corner_normals]
 obj.parent=None;obj.matrix_world.identity()
 obj.data.transform(transform)
 obj.data.normals_split_custom_set(normals)
 obj.name='roman_chest' if item=='roman_chest' else 'fore';obj.data.name=obj.name+'_geometry'
 # Keep the artist's UVs/materials and original triangle topology.
 for o in list(bpy.context.scene.objects):
  if o!=obj:bpy.data.objects.remove(o,do_unlink=True)
 for mat in obj.data.materials:
  mat.use_backface_culling=False
  # Retain source alpha shading (the arm texture contains partially transparent pixels).
  mat.surface_render_method='DITHERED'
 bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.context.view_layer.update()
 bpy.ops.export_scene.gltf(filepath=str(out/(item+'-raw.glb')),export_format='GLB',export_apply=False,export_draco_mesh_compression_enable=False,export_yup=True,export_extras=True)
 print('V301_ITEM',item,len(obj.data.polygons),list(obj.dimensions))
