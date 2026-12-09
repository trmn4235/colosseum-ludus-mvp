"""Render actual source head and runtime helmet geometry in Blender for fit review.
blender -b -P tools/helmet-fit/render_geometry.py -- HEAD_GLB_OR_SOURCE_OBJ GEOMETRY_JSON OUTPUT
"""
import bpy, sys, json, math, os
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
head,geometry,out=map(Path,args);out.mkdir(parents=True,exist_ok=True)
data=json.loads(geometry.read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
if head.suffix.lower()=='.obj':
 sys.path.insert(0,str(Path(__file__).resolve().parent))
 from prepare import read_obj,bounds,HEIGHT_M
 vertices,faces=read_obj(head);raw=bounds(vertices);s=HEIGHT_M/raw['size'][1]
 mesh=bpy.data.meshes.new('WholeNeutralSource')
 mesh.from_pydata([(x*s,-z*s,(y-raw['min'][1])*s) for x,y,z in vertices],[],faces);mesh.update()
 ob=bpy.data.objects.new('WholeNeutralSource',mesh);bpy.context.collection.objects.link(ob)
 for polygon in mesh.polygons:polygon.use_smooth=True
else:
 bpy.ops.import_scene.gltf(filepath=str(head))
def material(name,color,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.5 if metal else .8;return m
skin=material('Inspection clay',(0.46,.31,.22));metal=material('Inspection metal',(.24,.28,.32),.55)
for ob in bpy.context.scene.objects:
 if ob.type=='MESH':ob.data.materials.clear();ob.data.materials.append(skin)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=400;scene.render.resolution_y=440;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.world.color=(.8,.8,.8)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.72,.72,.72,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65
scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [x.identifier for x in scene.view_settings.bl_rna.properties['look'].enum_items] else 'None'
def area(name,loc,energy,size):
 l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.66))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(1,-2,3),150,2);area('Fill',(-1,-1,2),65,2);area('Rim',(0,2,2.5),100,2)
camdata=bpy.data.cameras.new('FitCamera');cam=bpy.data.objects.new('FitCamera',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.type='ORTHO';camdata.ortho_scale=.49
summary=[]
for row in data['rows']:
 if os.environ.get('HELMET_ID') and row['id']!=os.environ['HELMET_ID']:continue
 objects=[]
 for n,m in enumerate(row['meshes']):
  p=m['positions'];verts=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)];ix=m['indices'] or list(range(len(verts)));faces=[ix[i:i+3] for i in range(0,len(ix),3)];mesh=bpy.data.meshes.new(row['id']+str(n));mesh.from_pydata(verts,[],faces);mesh.update();ob=bpy.data.objects.new(mesh.name,mesh);scene.collection.objects.link(ob);mesh.materials.append(metal);objects.append(ob)
  for poly in mesh.polygons:poly.use_smooth=True
 center=row['headCenter'];target=Vector((center[0],-center[2],center[1]+.025))
 for view,offset in [('front',(0,-1,0)),('side',(1,0,0)),('back',(0,1,0))]:
  cam.location=target+Vector(offset);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(out/(row['id']+'-'+view+'.png'));bpy.ops.render.render(write_still=True)
 summary.append({k:row[k] for k in ['id','headSize','headCenter','scale']})
 for ob in objects:bpy.data.objects.remove(ob,do_unlink=True)
(out/'report.json').write_text(json.dumps({'scope':data['scope'],'rows':summary},indent=2)+'\n')
