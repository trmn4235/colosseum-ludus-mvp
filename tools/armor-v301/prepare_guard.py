"""Fit the licensed Centurion set to Marcus's exact baked standing pose."""
import bpy,json,sys,math,hashlib,struct
from pathlib import Path
from mathutils import Vector,Quaternion
ROOT=Path(__file__).resolve().parents[2]
SRC=Path(sys.argv[sys.argv.index('--')+1]);WORK=SRC.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC),merge_vertices=False)
parts=[]
for o in list(bpy.context.scene.objects):
 if o.type!='MESH':continue
 old=o.parent.name;o.data.transform(o.matrix_world);o.parent=None;o.matrix_world.identity();o.name='Centurion_'+old.replace('.','_')
 # Center source floor at game floor; original source was modeled in metres.
 for v in o.data.vertices:v.co.z+=1.04
 parts.append(o)
# Forearm shells occupy the original A-pose. Fit their length axes to Marcus's resting forearms.
pose=json.load(open(WORK/'guard-pose.json'));bones=pose['bones']
def bone(n):
 p=bones[n];return Vector((p[0],-p[2],p[1]))
arm=next(o for o in parts if o.name=='Centurion_Cylinder_032')
for sign,side in [(1,'Left'),(-1,'Right')]:
 verts=[v for v in arm.data.vertices if v.co.x*sign>0]
 # Source shell runs outwards/downwards in the source A-pose.
 center=sum((v.co for v in verts),Vector())/len(verts)
 import numpy as np
 a=np.array([tuple(v.co-center) for v in verts]);vals,vecs=np.linalg.eigh(a.T@a);axis=Vector(vecs[:,-1]);
 if axis.x*sign<0:axis=-axis
 start,end=bone(side+'ForeArm'),bone(side+'Hand');target=(end-start).normalized();q=axis.rotation_difference(target)
 center_target=start.lerp(end,.54)
 # Source shell circumference is suitable for the selected athletic body.
 rotated=[q@(v.co-center)*.88 for v in verts]
 box_center=Vector([(min(v[i] for v in rotated)+max(v[i] for v in rotated))/2 for i in range(3)])
 for v,p in zip(verts,rotated):v.co=center_target+p-box_center
# Scale the source calf/sandal pair a little in X to center the shell around Marcus's feet.
for o in parts:
 if o.name in ['Centurion_Cylinder_041','Centurion_Cylinder_039','Centurion_Cylinder_040','Centurion_Cylinder_042','Centurion_Cylinder_043']:
  for v in o.data.vertices:
   v.co.x*=.83
   weight=max(0,min(1,(.27-v.co.z)/.12))
   v.co.x+=(1 if v.co.x>0 else -1)*.033*weight
   v.co.y+=.06*weight
   v.co.z-=.023*weight
# Single atlas retained; reduce maps from 2K to 1K, export JPEG color/PNG data.
color_image=next(n.image for n in parts[0].data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image.name=='Image_0')
for im in bpy.data.images:
 size=1024 if im==color_image else 512
 if im.size[0]>size or im.size[1]>size:im.scale(size,size)
# Preserve recognizable helmet and armor silhouettes; budget proportional to source meshes.
for o in parts:
 o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
 if n>60:
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  mod=o.modifiers.new('GuardBudget','DECIMATE');mod.ratio=.43;mod.use_collapse_triangulate=True
  bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
# Weld into one static material draw call after fitting and reduction.
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();armor=bpy.context.object;armor.name='CenturionGuardArmor'
for o in list(bpy.context.scene.objects):
 if o!=armor:bpy.data.objects.remove(o,do_unlink=True)
armor.data.calc_loop_triangles();actual=len(armor.data.loop_triangles)
OUT=ROOT/'assets/armor-v301';OUT.mkdir(parents=True,exist_ok=True)
file=OUT/'centurion_guard.glb'
bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',export_animations=False,export_skins=False,export_yup=True,export_image_format='AUTO',export_materials='EXPORT',use_selection=True)
report={'source':'centurion-source.glb','sourceBytes':SRC.stat().st_size,'sourceSha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),'sourceTriangles':13866,'outputTriangles':actual,'outputBytes':file.stat().st_size,'outputSha256':hashlib.sha256(file.read_bytes()).hexdigest(),'textureMax':1024,'textureSizes':{'baseColor':1024,'normal':512,'metallicRoughness':512},'meshCount':1,'skins':0,'animations':0,'fit':'Marcus runtime standing pose, 190cm','changes':['source color atlas retained at 1K; normal and roughness maps at 512px','whole outfit simplified','forearm shells rotated onto runtime forearms','calf and sandal centers adjusted','static mesh joined for one material draw call'],'visualVerified':False}
(OUT/'centurion-guard-report.json').write_text(json.dumps(report,indent=2))
print('REPORT',json.dumps(report))
# Visual review uses exactly the runtime baked geometry and original facial materials.
existing=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'owner-makehuman-v27.glb'))
imported=set(bpy.context.scene.objects)-existing
face_materials={o.name:o.data.materials[0] for o in imported if o.type=='MESH' and len(o.data.materials)}
for o in imported:bpy.data.objects.remove(o,do_unlink=True)
light=bpy.data.images.load(str(ROOT/'owner-skin-light-v27.jpg'));dark=bpy.data.images.load(str(ROOT/'owner-skin-dark-v27.jpg'))
light.scale(1024,1024);dark.scale(1024,1024)
blend=bpy.data.images.new('MarcusSkin',width=1024,height=1024)
blend.pixels.foreach_set((np.asarray(light.pixels[:])*.33+np.asarray(dark.pixels[:])*.67).astype(np.float32))
blend.pack()
for m in pose['meshes']:
 if m['name'] in ['OwnerWhiteTunic','OwnerSandals','Hair_crop']:continue
 p=m['positions'];vs=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)];ix=m['indices'];faces=[ix[i:i+3] for i in range(0,len(ix),3)]
 mesh=bpy.data.meshes.new(m['name']);mesh.from_pydata(vs,[],faces);mesh.update();o=bpy.data.objects.new(m['name'],mesh);bpy.context.collection.objects.link(o)
 uv=mesh.uv_layers.new(name='UVMap');coords=m['uv']
 for loop in mesh.loops:uv.data[loop.index].uv=(coords[loop.vertex_index*2],1-coords[loop.vertex_index*2+1])
 mat=face_materials[m['name']].copy();mat.use_nodes=True;nodes=mat.node_tree.nodes;links=mat.node_tree.links;bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
 if m['name']=='OwnerSkin':
  tex=nodes.new('ShaderNodeTexImage');tex.image=blend;links.new(tex.outputs['Color'],bsdf.inputs['Base Color']);bsdf.inputs['Alpha'].default_value=1
  for link in list(bsdf.inputs['Alpha'].links):links.remove(link)
  bsdf.inputs['Roughness'].default_value=.85
 elif m['name'].startswith(('Beard_','Brow_')):
  color=bsdf.inputs['Base Color'].links[0].from_socket;mul=nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.inputs[2].default_value=(.0152,.0110,.0091,1);links.new(color,mul.inputs[1]);links.new(mul.outputs[0],bsdf.inputs['Base Color'])
  if bsdf.inputs['Alpha'].is_linked:
   a=bsdf.inputs['Alpha'].links[0].from_socket;clip=nodes.new('ShaderNodeMath');clip.operation='GREATER_THAN';clip.inputs[1].default_value=.1;links.new(a,clip.inputs[0]);links.new(clip.outputs[0],bsdf.inputs['Alpha'])
 o.data.materials.append(mat)
 for poly in mesh.polygons:poly.use_smooth=True
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.world=bpy.data.worlds.new('GuardWorld');scene.world.color=(.25,.25,.25)
scene.render.resolution_x=700;scene.render.resolution_y=900;scene.render.resolution_percentage=100
for name,loc,power,size in [('key',(2,-4,5),650,4),('fill',(-3,-2,2.5),350,3),('rim',(0,3,3),500,3)]:
 bpy.ops.object.light_add(type='AREA',location=loc);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.4,-5.2,2.1));camera=bpy.context.object;camera.rotation_euler=(Vector((0,0,1.03))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=2.4;scene.camera=camera
scene.render.filepath=str(WORK/'guard-fit.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'guard-fit.blend'))
# Matching 300x400 profile portrait, rendered at 2x then downsampled by the packaging step.
scene.render.resolution_x=600;scene.render.resolution_y=800;scene.cycles.samples=96
camera.location=(2.2,-6,2.25);camera.rotation_euler=(Vector((0,0,1.5))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=1.3
scene.world.color=(.055,.042,.032)
scene.render.filepath=str(WORK/'guard-portrait.png');bpy.ops.render.render(write_still=True)
