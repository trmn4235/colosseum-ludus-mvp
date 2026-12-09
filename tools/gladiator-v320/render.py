"""Exact model render for internal mesh/skin review (Blender CPU)."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2];out=Path('/tmp/gladiator-v320-render');out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'gladiator-male-muscle-v320.glb'))
for ob in bpy.context.scene.objects:
 if ob.animation_data:ob.animation_data_clear()
 if ob.type=='ARMATURE':
  for bone in ob.pose.bones:bone.matrix_basis.identity()
 if ob.type=='MESH':
  name=ob.name
  ob.hide_render=(name.startswith('Hair_')and name!='Hair_short')or name.startswith('Beard_')or(name.startswith('Brow_')and name!='Brow_natural')
  if name.startswith(('Hair_','Beard_','Brow_')):
   for mat in ob.data.materials:
    if mat and mat.use_nodes:
     shader=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
     if shader:
      base=shader.inputs['Base Color']
      if base.is_linked:
       link=base.links[0];multiply=mat.node_tree.nodes.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1;multiply.inputs[2].default_value=(.055,.025,.012,1);mat.node_tree.links.new(link.from_socket,multiply.inputs[1]);mat.node_tree.links.new(multiply.outputs[0],base)
      else:base.default_value=(.055,.025,.012,1)
  if ob.data.shape_keys:
   for key in ob.data.shape_keys.key_blocks:
    if key.name!='Basis':key.value=(.65-.45)/.55 if key.name=='Muscular'else 0
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.resolution_x=650;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.67,.68,.70,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.5
scene.view_settings.view_transform='AgX'
def area(name,loc,power,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),450,4);area('Fill',(3,-2,2.7),220,3);area('Rim',(0,3,3),300,3)
cam_data=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cam_data);scene.collection.objects.link(cam);scene.camera=cam;cam_data.type='ORTHO';cam_data.ortho_scale=2.02
for name,location,target in [('front',(0,-4,1),(0,0,.92)),('quarter',(2.5,-4,1.4),(0,0,.92)),('face',(0,-3,1.68),(0,-.035,1.65))]:
 cam_data.ortho_scale=.46 if name=='face'else 2.02;cam.location=location;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
print('RENDERED',out)
