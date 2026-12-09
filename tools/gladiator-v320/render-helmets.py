"""Render actual default-head calibrated helmet geometry as a front/quarter sheet."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2];data=json.loads(Path('/tmp/gladiator-v320-helmets.json').read_text());row=data['variants'][0];cfg=json.loads((Path(__file__).parent/'helmet-fit-profiles.json').read_text());profiles={p['id']:p for p in cfg['profiles']};center=Vector(row['headCenter'])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(name,color,metallic=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=(*color,1);s.inputs['Metallic'].default_value=metallic;s.inputs['Roughness'].default_value=.5;return m
skin=material('Head geometry',(.49,.29,.19));metal=material('Helmet geometry',(.28,.32,.37),.65);textmat=material('Label',(.85,.85,.85))
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def object_mesh(name,m,mat,offset,angle,profile=None):
 vv=[Vector(m['positions'][i:i+3])for i in range(0,len(m['positions']),3)];ii=m['indices']or list(range(len(vv)));ff=[ii[i:i+3]for i in range(0,len(ii),3)]
 if mat==skin:ff=[f for f in ff if min(vv[i].y for i in f)>center.y-.18]
 if profile:
  s=profile['additional_scale'];o=profile['offset_m'];vv=[Vector([(v[k]-center[k])*s[k]+center[k]+o[k]for k in range(3)])for v in vv]
  for d in profile.get('local_deformations',[]):
   for v in vv:
    low=1-smooth(*d['height_fade_m'],v.y-center.y)
    if d['type']=='lower_face_clearance':v.z+=d['forward_m']*low*smooth(*d['front_fade_m'],v.z-center.z)
    else:v.y+=d['up_m']*low*(1-smooth(*d['rear_fade_m'],v.z-center.z))
 vv=[(v.x-center.x,-(v.z-center.z),v.y-center.y)for v in vv];mesh=bpy.data.meshes.new(name);mesh.from_pydata(vv,[],ff);mesh.materials.append(mat);mesh.update();ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.location=offset;ob.rotation_euler.z=angle
 for p in mesh.polygons:p.use_smooth=True
 return ob
for col,helmet in enumerate(row['helmets']):
 for line,angle in enumerate([0,math.radians(-28)]):
  offset=((col-3)*.59,0,(1-line)*.67);object_mesh('Head',row['body'],skin,offset,angle)
  for m in helmet['meshes']:object_mesh(helmet['id'],m,metal,offset,angle,None if data.get('calibrationApplied')else profiles[helmet['id']])
  curve=bpy.data.curves.new('Label','FONT');curve.body=helmet['id'].replace('_helmet','');curve.align_x='CENTER';curve.size=.047;ob=bpy.data.objects.new('Label',curve);bpy.context.collection.objects.link(ob);ob.location=(offset[0],-.1,offset[2]-.24);ob.rotation_euler=(math.pi/2,0,0);curve.materials.append(textmat)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.resolution_x=2100;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.world.color=(.16,.16,.16);scene.view_settings.view_transform='AgX'
for name,loc,power,size in [('Key',(-3,-4,4),750,5),('Fill',(3,-2,2),400,4)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.size=size;ob=bpy.data.objects.new(name,light);bpy.context.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.5))-ob.location).to_track_quat('-Z','Y').to_euler()
camdata=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',camdata);bpy.context.collection.objects.link(cam);cam.location=(0,-5,.39);cam.rotation_euler=(Vector((0,0,.39))-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=4.18;scene.camera=cam;scene.render.filepath='/tmp/gladiator-v320-helmet-sheet.png';bpy.ops.render.render(write_still=True)
