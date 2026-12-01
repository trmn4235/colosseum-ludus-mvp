"""Build the licensed Casey DeDore Hoplite from its exact downloaded source.

Blender 4.3.2. The output is a candidate until runtime and visual validation pass.
No files other than --output, --report and optional --blend are written.
"""
import argparse, hashlib, importlib.util, json, sys
from pathlib import Path
import bpy, math
from mathutils import Vector, Matrix
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--input',required=True,type=Path)
parser.add_argument('--output',required=True,type=Path)
parser.add_argument('--report',required=True,type=Path)
parser.add_argument('--blend',type=Path)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
args.input=args.input.resolve();args.output=args.output.resolve();args.report=args.report.resolve()
assert args.input!=args.output and args.input!=args.report,'Never overwrite the source'
assert hashlib.sha256(args.input.read_bytes()).hexdigest()=='be9fd59fac1c830ed88e0684c87de018b574d421d644f93dae45be338227c631','Source differs from the audited source; audit/refit before rebuilding'
spec=importlib.util.spec_from_file_location('audit_tools',Path(__file__).resolve().parents[1]/'armor-v295'/'prepare_assets.py')
audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
source=audit.glb_summary(args.input)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(args.input))
keep=['Eye_Eye_0','Outfit_Outfit_0','Body_Body_0','Eyelash_Eyelash_0']
for o in list(bpy.data.objects):
 if o.type=='MESH' and o.name not in keep:bpy.data.objects.remove(o,do_unlink=True)
meshes=[o for o in bpy.data.objects if o.type=='MESH']
coords=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
lo=Vector([min(v[k] for v in coords) for k in range(3)]); hi=Vector([max(v[k] for v in coords) for k in range(3)])
s=2.08/(hi.z-lo.z);offset=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
for o in meshes:
 mat=o.matrix_world.copy()
 for v in o.data.vertices:v.co=(mat@v.co-offset)*s
 o.parent=None;o.matrix_world=Matrix.Identity(4)
bpy.context.view_layer.update()

# Source has been scaled to 2.08 m. Coordinates are Blender world metres, front -Y.
points={
'Hips':(0,.08,1.04),'Spine':(0,.07,1.19),'Spine1':(0,.055,1.38),'Spine2':(0,.045,1.55),'Neck':(0,.03,1.71),'Head':(0,.03,1.80),'HeadTop_End':(0,.03,2.05),
'RightShoulder':(-.09,.035,1.67),'RightArm':(-.235,.025,1.65),'RightForeArm':(-.38,-.15,1.45),'RightHand':(-.30,-.27,1.68),
'LeftShoulder':(.09,.035,1.67),'LeftArm':(.235,.025,1.65),'LeftForeArm':(.39,-.04,1.40),'LeftHand':(.23,-.32,1.36),
'RightUpLeg':(-.13,.08,1.035),'RightLeg':(-.26,-.035,.59),'RightFoot':(-.32,.235,.12),'RightToeBase':(-.33,.06,.035),'RightToe_End':(-.33,.00,.035),
'LeftUpLeg':(.13,.06,1.035),'LeftLeg':(.25,-.15,.64),'LeftFoot':(.30,-.20,.12),'LeftToeBase':(.32,-.37,.035),'LeftToe_End':(.32,-.43,.035),
}
parents={'Hips':None,'Spine':'Hips','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck','HeadTop_End':'Head'}
for side in ['Left','Right']:
 chain=['Shoulder','Arm','ForeArm','Hand']
 for i,k in enumerate(chain):parents[side+k]='Spine2' if i==0 else side+chain[i-1]
 for i,k in enumerate(['UpLeg','Leg','Foot','ToeBase','Toe_End']):parents[side+k]='Hips' if i==0 else side+['UpLeg','Leg','Foot','ToeBase','Toe_End'][i-1]
 # Posed fingers are contracted in the source. The index chain follows the grip.
 wrist=Vector(points[side+'Hand'])
 direction=Vector((-.035,-.035,0)) if side=='Left' else Vector((0,-.02,.035))
 for i in range(1,5):
  name=side+'HandIndex'+str(i);points[name]=wrist+direction*(1.5+(i-1)*.45);parents[name]=side+'Hand' if i==1 else side+'HandIndex'+str(i-1)
 # Helper is non-deforming until weights explicitly assigned.
 points[side+'ElbowTwist']=points[side+'ForeArm'];parents[side+'ElbowTwist']=side+'Arm'
armdata=bpy.data.armatures.new('HopliteSkeleton');arm=bpy.data.objects.new('HopliteSkeleton',armdata);bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
children={n:[] for n in points}
for n,p in parents.items():
 if p:children[p].append(n)
for name,head in points.items():
 b=armdata.edit_bones.new(name);b.head=head
 child=next((x for x in children[name] if 'ElbowTwist' not in x),None)
 b.tail=points[child] if child else Vector(head)+Vector((0,0,.04))
 if name=='Hips':b.tail=points['Spine']
 if name=='Spine2':b.tail=points['Neck']
 if name.endswith('ElbowTwist'):b.tail=points[name.replace('ElbowTwist','Hand')];b.use_deform=False
for name,p in parents.items():
 if p:armdata.edit_bones[name].parent=armdata.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT');arm.show_in_front=True
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in meshes:
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=arm
 if o.name.startswith(('Eye_','Eyelash_')):
  g=o.vertex_groups.new(name='Head');g.add(list(range(len(o.data.vertices))),1,'REPLACE');o.parent=arm;m=o.modifiers.new('HopliteSkin','ARMATURE');m.object=arm
 elif o.name=='Outfit_Outfit_0':
  o.parent=arm;m=o.modifiers.new('HopliteSkin','ARMATURE');m.object=arm
 else:bpy.ops.object.parent_set(type='ARMATURE_AUTO')
 # Limit to four normalized joints, matching glTF/runtime skin support.
 bpy.context.view_layer.objects.active=o
 if o.vertex_groups:
  bpy.ops.object.vertex_group_limit_total(limit=4)
  bpy.ops.object.vertex_group_normalize_all(lock_active=False)
# Anatomical chain weights remove heat-transfer ambiguity at posed shoulders.
body=bpy.data.objects['Body_Body_0']
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def write_weights(obj,v,values):
 for g in list(v.groups):obj.vertex_groups[g.group].remove([v.index])
 for name,w in values.items():
  if w>1e-6:(obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)).add([v.index],w,'REPLACE')
chains={}
for side in ['Left','Right']:
 names=[side+p for p in ['Shoulder','Arm','ForeArm','Hand','HandIndex1']];ps=[Vector(points[n]) for n in names];ls=[(b-a).length for a,b in zip(ps,ps[1:])];chains[side]=(names,ps,ls)
for v in body.data.vertices:
 p=v.co
 if p.z<1.12:continue
 side='Left' if p.x>0 else 'Right';names,ps,ls=chains[side]
 nearest=(1e9,0);start=0
 for a,b,L in zip(ps,ps[1:],ls):
  t=max(0,min(1,(p-a).dot(b-a)/(L*L)));d=(p-(a+(b-a)*t)).length
  if d<nearest[0]:nearest=(d,start+t*L)
  start+=L
 if nearest[0]<.16 and (abs(p.x)>.17 or p.y<-.23) and p.z<1.84:
  d,s=nearest;b0=ls[0];b1=b0+ls[1];b2=b1+ls[2]
  a=smooth(b0-.08,b0+.08,s);b=smooth(b1-.065,b1+.065,s);c=smooth(b2-.045,b2+.045,s)
  write_weights(body,v,{side+'Shoulder':1-a,side+'Arm':a-b,side+'ForeArm':b-c,side+'Hand':c})
 elif p.z>1.70:write_weights(body,v,{'Head':1})
 else:
  stations=[(1.04,'Hips'),(1.19,'Spine'),(1.38,'Spine1'),(1.55,'Spine2'),(1.71,'Neck')]
  for (z0,n0),(z1,n1) in zip(stations,stations[1:]):
   if z0<=p.z<=z1:
    t=(p.z-z0)/(z1-z0);write_weights(body,v,{n0:1-t,n1:t});break
# Keep the head/neck independent of the nearby raised source hand.
body=bpy.data.objects['Body_Body_0']
for v in body.data.vertices:
 if -.185<v.co.x<.16 and v.co.z>1.70:
  for g in list(v.groups):body.vertex_groups[g.group].remove([v.index])
  body.vertex_groups['Head'].add([v.index],1,'REPLACE')
# Transfer body weights to authored clothing using closest triangle and barycentric weights.
from mathutils.bvhtree import BVHTree
body=bpy.data.objects['Body_Body_0'];outfit=bpy.data.objects['Outfit_Outfit_0']
body.data.calc_loop_triangles();tris=[tuple(t.vertices) for t in body.data.loop_triangles]
bvh=BVHTree.FromPolygons([v.co for v in body.data.vertices],tris,all_triangles=True)
for group in list(outfit.vertex_groups):outfit.vertex_groups.remove(group)
vg={g.index:outfit.vertex_groups.new(name=g.name) for g in body.vertex_groups}
for v in outfit.data.vertices:
 hit,normal,idx,distance=bvh.find_nearest(v.co)
 ids=tris[idx];a,b,c=[body.data.vertices[k].co for k in ids];e=b-a;f=c-a;d=hit-a
 denom=e.dot(e)*f.dot(f)-e.dot(f)**2
 if abs(denom)<1e-15:coef=[1,0,0]
 else:
  q=(f.dot(f)*d.dot(e)-e.dot(f)*d.dot(f))/denom;r=(e.dot(e)*d.dot(f)-e.dot(f)*d.dot(e))/denom;coef=[1-q-r,q,r]
 weights={}
 for idx,w in zip(ids,coef):
  for g in body.data.vertices[idx].groups:weights[g.group]=weights.get(g.group,0)+max(0,w)*g.weight
 total=sum(weights.values())
 for gid,w in weights.items():
  if w>1e-5:vg[gid].add([v.index],w/total,'REPLACE')
bpy.context.view_layer.objects.active=outfit
bpy.ops.object.vertex_group_limit_total(limit=4);bpy.ops.object.vertex_group_normalize_all(lock_active=False)
# Metal armour is rigid, unlike the tunic: identify connected source pieces
# after welding coincident UV seam positions for connectivity only.
vs=outfit.data.vertices;parent=list(range(len(vs)))
def find(a):
 while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
 return a
def union(a,b):
 a=find(a);b=find(b)
 if a!=b:parent[b]=a
positions={}
for v in vs:
 key=tuple(round(c,5) for c in v.co)
 if key in positions:union(v.index,positions[key])
 else:positions[key]=v.index
for p in outfit.data.polygons:
 for i in p.vertices[1:]:union(p.vertices[0],i)
components={}
for v in vs:components.setdefault(find(v.index),[]).append(v)
for vertices in components.values():
 lo=[min(v.co[k] for v in vertices) for k in range(3)];hi=[max(v.co[k] for v in vertices) for k in range(3)];bone=None
 if lo[2]>1.77 or (lo[2]>1.73 and hi[2]>1.94):bone='Head'
 elif hi[2]<.17:bone=('Left' if (lo[0]+hi[0])>0 else 'Right')+'Foot'
 elif lo[2]>.08 and hi[2]<.72 and hi[2]-lo[2]>.30:bone=('Left' if (lo[0]+hi[0])>0 else 'Right')+'Leg'
 elif lo[2]>1.30 or (hi[2]>1.70 and lo[2]>1.09):bone='Spine2'
 if bone:
  group=outfit.vertex_groups.get(bone) or outfit.vertex_groups.new(name=bone)
  for v in vertices:
   for g in list(v.groups):outfit.vertex_groups[g.group].remove([v.index])
   group.add([v.index],1,'REPLACE')
# Decimate the rest geometry with UVs and skin weights intact.
for o in meshes:
 count=sum(len(p.vertices)-2 for p in o.data.polygons);target={'Body_Body_0':5100,'Outfit_Outfit_0':4450,'Eye_Eye_0':280,'Eyelash_Eyelash_0':168}[o.name]
 if count>target:
  bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Budget','DECIMATE');m.ratio=target/count;m.use_collapse_triangulate=True;bpy.ops.object.modifier_move_to_index(modifier=m.name,index=0);bpy.ops.object.modifier_apply(modifier=m.name)


# The frozen arm pose requires dominant limb weights: broad linear blends
# collapsed when the runtime grip solver rotated the forearm. The runtime's
# swing-only stabilization keeps these rigid limb sections anatomically aligned.
body=bpy.data.objects['Body_Body_0']
for v in body.data.vertices:
 groups=sorted([(g.weight,body.vertex_groups[g.group].name) for g in v.groups],reverse=True)
 if groups and any(k in groups[0][1] for k in ['Arm','Hand']):
  name=groups[0][1]
  for g in list(v.groups):body.vertex_groups[g.group].remove([v.index])
  body.vertex_groups[name].add([v.index],1,'REPLACE')
for image in bpy.data.images:
 if image.type in {'RENDER_RESULT','COMPOSITING'}:continue
 w,h=image.size
 if max(w,h)>1024:image.scale(round(w*1024/max(w,h)),round(h*1024/max(w,h)))
# Keep only retained geometry/rig in the GLB.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.type in {'MESH','ARMATURE'}:o.select_set(True)
 if o.type=='MESH':
  bpy.context.view_layer.objects.active=o;bpy.ops.object.vertex_group_limit_total(limit=4);bpy.ops.object.vertex_group_normalize_all(lock_active=False)


args.output.parent.mkdir(parents=True,exist_ok=True)
args.report.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(args.output),export_format='GLB',use_selection=True,export_animations=False,export_skins=True,export_all_influences=False,export_image_format='JPEG',export_jpeg_quality=88,export_texcoords=True,export_normals=True,export_tangents=True,export_yup=True,export_draco_mesh_compression_enable=False)
if args.blend:bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
result=audit.glb_summary(args.output);scene=audit.scene_audit()
assert result['uniqueMeshTriangles']<=10500,'Triangle budget exceeded'
for mesh in scene['meshes']:
 weights=mesh['weights'];assert weights and not any(weights[k] for k in ['verticesOverFour','unweightedVertices','nonNormalizedVertices']),mesh['object']+' invalid skin'
report={'version':301,'id':'hoplite','source':{'title':'Hoplite Warrior','author':'Casey DeDore','url':'https://sketchfab.com/3d-models/hoplite-warrior-62d5291dd0454cb28a29a37056a59013','license':'CC-BY-4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','container':source},'outputPath':'assets/armor-v301/hoplite_story.glb','output':result,'retainedSourceTriangles':45936,'removedObjects':['Sword_Sword_0','Shield_Shield_0','Spear_Spear_0','Pedestal_Pedestal_0','Rain_Rain_0','Background_Phalanx_0','Background_Ground_0'],'changes':['Removed source handheld weapons, pedestal, rain and background','Retained body, eyes, eyelashes and authored clothing','Normalized source to 2.08 metres','Fitted 35-bone anatomical skeleton','Repaired source-pose weight leakage; rigid metal components; skin transferred to cloth','Reduced body/armour/eyes to 9997 triangles; UVs retained','Retained authored bind pose with dominant arm/hand weights; requires Hoplite swing stabilization','Resized textures to at most 1024px, JPEG88 except alpha PNG'],'meshes':scene['meshes'],'ready':False,'rigVerified':False,'validation':{'structural':'passed','runtime':'pending','visual':'pending'},'campaignAvailable':False,'encounterAssigned':False}
args.report.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'output':str(args.output),'triangles':result['uniqueMeshTriangles'],'bytes':result['bytes'],'ready':False}))
