"""Photograph the shipped GLB meshes with a deterministic neutral studio setup."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];assets=Path(args[0]);out=Path(args[1]);out.mkdir(exist_ok=True,parents=True)
for item in ['roman_chest','manica_support']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(assets/(item+'.glb')))
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=96;scene.cycles.use_denoising=False;scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.55,.57,.62,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65
 scene.view_settings.view_transform='AgX'
 if item=='manica_support':
  obj=next(o for o in scene.objects if o.type=='MESH');obj.rotation_euler[1]=-.22
 for name,pos,energy,size,color in [('Key',(-.8,-1.3,1.5),80,1.2,(1,.94,.85)),('Fill',(1,-.8,.6),45,1,(.8,.9,1)),('Rim',(.4,.7,1.2),100,.8,(1,1,1))]:
  light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=size;light.color=color;o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
 cam=bpy.data.cameras.new('Camera');o=bpy.data.objects.new('Camera',cam);scene.collection.objects.link(o);o.location=(.27,-2,.22) if item=='roman_chest' else (.30,-1,.18);o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=.8 if item=='roman_chest' else .34;scene.camera=o
 scene.render.filepath=str(out/(item+'.png'));bpy.ops.render.render(write_still=True)
 print('ICON_RENDER',item)
