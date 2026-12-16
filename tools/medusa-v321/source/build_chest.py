"""Medusa cuirass: actual V320 Spine2-centred authored shell, metres, +Z up/-Y front.
Run Blender 4.3: blender -b --python build_chest.py -- /absolute/output
"""
import bpy,sys,json,math,random,os
from pathlib import Path
from math import sin,cos,pi,sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path(__file__).resolve().parent
OUT=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else P.parent/'chest-output'
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.unit_settings.system='METRIC'
D=json.loads((P/'torso-reference.json').read_text());bodytree=BVHTree.FromPolygons(D['vertices'],D['faces'],all_triangles=True)
shouldertree=BVHTree.FromPolygons(D['vertices'],D.get('shoulderFaces',D['faces']),all_triangles=True)

def mat(name,c,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
gold=mat('Medusa satin gold',(.65,.39,.105),1,.39)
dark=mat('Medusa recessed bronze',(.19,.08,.018),1,.44)
leather=mat('Medusa plum leather',(.045,.006,.025),0,.90)
leather.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.04

def mesh(name,v,f,material=gold,smooth=True):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(material)
 for p in me.polygons:p.use_smooth=smooth
 return ob

def active(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o

def apply(o):
 active(o)
 for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)

def solid(o,w=.003,inside=False):
 s=o.modifiers.new('Forged thickness','SOLIDIFY');s.thickness=w;s.offset=-1
 if inside:o.data.materials.append(leather);s.material_offset=1
 apply(o);return o

def tube(name,points,r,material=gold,n=5):
 points=[Vector(p) for p in points];v=[];f=[]
 for i,p in enumerate(points):
  t=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized();axis=Vector((0,0,1)) if abs(t.z)<.8 else Vector((1,0,0));u=t.cross(axis).normalized();w=t.cross(u).normalized()
  for k in range(n):v.append(tuple(p+r*(cos(k*2*pi/n)*u+sin(k*2*pi/n)*w)))
 for i in range(len(points)-1):
  for k in range(n):a=i*n+k;b=i*n+(k+1)%n;f.append((a,b,b+n,a+n))
 f.extend([tuple(range(n-1,-1,-1)),tuple((len(points)-1)*n+k for k in range(n))]);return mesh(name,v,f,material)

def interp(a,ks):
 for (x0,y0),(x1,y1) in zip(ks,ks[1:]):
  if x0<=a<=x1:
   t=(a-x0)/(x1-x0);t=t*t*(3-2*t);return y0+(y1-y0)*t
 return ks[0][1] if a<ks[0][0] else ks[-1][1]
def aa(t):return min(t%(2*pi),2*pi-t%(2*pi))
def top(t):return interp(aa(t),[(0,.115),(.55,.140),(.82,.155),(1.22,.035),(pi/2,-.015),(1.92,.035),(2.33,.170),(2.62,.170),(pi,.155)])
def bottom(t):return -.335+.025*abs(sin(t))-.016*cos(t)**8

def surface(t,z,expand=.014):
 axis=Vector((0,-.075,z));direction=Vector((sin(t),-cos(t),0))
 hit,n,i,dist=bodytree.ray_cast(axis,direction,1)
 if hit is None:
  # Stay inside the torso silhouette when upper arm skin has been removed.
  for j in range(1,11):
   hit,n,i,dist=bodytree.ray_cast(axis-Vector((0,0,j*.012)),direction,1)
   if hit is not None:break
 if hit is None:dist=.18 if abs(sin(t))>.65 else .15
 dist=max(.08,min(.275,dist))
 # Rounded anatomical relief: paired pecs and abdominal plates.
 x=dist*sin(t);front=max(0,cos(t))**7
 muscle=front*(.012*sum(math.exp(-((x-s*.105)/.067)**2-((z-.055)/.064)**2) for s in [-1,1])+.0075*sum(math.exp(-((x-s*.053)/.042)**2-((z-h)/.031)**2) for s in [-1,1] for h in [-.07,-.14,-.21]))
 p=axis+direction*(dist+expand+muscle);return tuple(p)

N=48;R=18;v=[];f=[]
for j in range(R+1):
 q=j/R
 for i in range(N):
  t=2*pi*i/N;z=bottom(t)+(top(t)-bottom(t))*q;v.append(surface(t,z))
for j in range(R):
 for i in range(N):a=j*N+i;b=j*N+(i+1)%N;f.append((a,b,b+N,a+N))
ob=mesh('Anatomical front and back shell',v,f);solid(ob,.0032,True)
# Keep the shell smooth without collapsing the rolled silhouette.
# Preserve the regular shell grid and its curved-surface normals.

# Gold rolled edges and narrow plum lining at each opening.
for kind,q in [('Waist',0),('Neck and arm opening',1)]:
 pts=[];lining=[]
 for i in range(65):
  t=2*pi*i/64;z=bottom(t) if q==0 else top(t);p=Vector(surface(t,z,expand=.0148));pts.append(p)
  p=Vector(surface(t,z+(.004 if q==0 else -.004),expand=.016));lining.append(p)
 tube(kind+' gold piping',pts,.0031,gold,4)
 tube(kind+' leather edging',lining,.0040,leather,4)

# Flexible shoulder bridges stay lateral to the neck, close to measured shoulders.
pre_bridge=set(bpy.context.scene.objects)
for side in [-1,1]:
 v=[];f=[];edges=[[],[]];endpoints=[]
 for theta in [.95,1.13]:
  tf=theta if side==1 else 2*pi-theta;tb=pi-theta if side==1 else pi+theta
  endpoints.append((Vector(surface(tf,top(tf))),Vector(surface(tb,top(tb)))))
 rows=21;cols=3
 for j in range(rows):
  q=j/(rows-1)
  for k in range(cols):
   left=endpoints[0][0].lerp(endpoints[0][1],q);right=endpoints[1][0].lerp(endpoints[1][1],q)
   p=left.lerp(right,k/(cols-1));p.z+=.006*sin(pi*q)
   h,n,ix,d=shouldertree.ray_cast(Vector((p.x,p.y,.6)),Vector((0,0,-1)),1)
   if h is not None and .035<h.z<.30:p.z=max(p.z,h.z+.014)
   v.append(p)
   if k==0:edges[0].append(p+Vector((0,0,.001)))
   if k==cols-1:edges[1].append(p+Vector((0,0,.001)))
 for j in range(rows-1):
  for k in range(cols-1):
   a=j*cols+k;f.append((a,a+1,a+1+cols,a+cols) if side==1 else (a+cols,a+1+cols,a+1,a))
 strap=mesh('Shoulder bridge '+str(side),v,f,leather);solid(strap,.0025,True)
 for edge in edges:tube('Shoulder gold roll',edge[::2],.0016,gold,4)
 for j in [1,rows-2]:
  p=v[j*cols+1]+Vector((0,0,.003))
  bpy.ops.mesh.primitive_uv_sphere_add(segments=6,ring_count=3,radius=.0035,location=p);o=bpy.context.object;o.name='Shoulder rivet';o.scale=(1,1,.5);o.data.materials.append(gold)
bridge_assets=set(bpy.context.scene.objects)-pre_bridge

# Actual shell ray projection for attached relief.
body_shells=[o for o in scene.objects if o.type=='MESH']
verts=[];faces=[]
for o in body_shells:
 o.data.calc_loop_triangles();base=len(verts);verts.extend(tuple(o.matrix_world@v.co) for v in o.data.vertices);faces.extend(tuple(base+j for j in t.vertices) for t in o.data.loop_triangles)
shelltree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
def front(x,z,d=.002):
 h,n,i,dist=shelltree.ray_cast(Vector((x,-1,z)),Vector((0,1,0)),2)
 return Vector((x,(h.y if h is not None else -.25)-d,z))

# Small embossed Medusa medallion, reusing original same-set sculpt source.
sys.path.insert(0,str(P))
from helmet_ornaments import add_ornaments
ornaments=add_ornaments(gold,dark)
def old_front(x,z):
 def brow(t):return interp(abs(t),[(0,.021),(.54,.038),(1.05,.012),(1.5,-.009),(pi,-.025)])
 def r(t):b=brow(t);u=max(0,min(.999999,(z-b)/(.151-b)));return max(0,1-u*u)**.325
 lo=0;hi=pi/2
 for _ in range(38):
  t=(lo+hi)/2
  if .110*r(t)*sin(t)<abs(x):lo=t
  else:hi=t
 t=(lo+hi)/2;return -.129*r(t)*cos(t)
for o in ornaments:
 if o.get('ornament_group')!='Gorgon':bpy.data.objects.remove(o,do_unlink=True);continue
 for vv in o.data.vertices:
  x,y,z=vv.co;depth=old_front(x,z)-y;vv.co=front(x*.94,.070+(z-.076)*.9,.0018+depth*.7)
 o.name='Sternum '+o.name
 dec=o.modifiers.new('Relief budget','DECIMATE');dec.ratio=.27;apply(o)

# Matched serpents curve down the ribs, with quiet embossed scales.
for side in [-1,1]:
 coords=[(.13,-.025),(.155,-.045),(.153,-.080),(.126,-.116),(.114,-.153),(.139,-.193),(.151,-.232),(.126,-.268),(.087,-.279)]
 pts=[]
 for i in range(len(coords)-1):
  a=Vector(coords[i]);b=Vector(coords[i+1])
  for k in range(4):
   t=k/4;p=a.lerp(b,t);pts.append(front(side*p.x,p.y,.0035))
 pts.append(front(side*coords[-1][0],coords[-1][1],.0035));tube('Curled serpent relief',pts,.0032,gold,4)
 # Small leaf-shaped head at the upper end.
 cx=side*.13;cz=-.025
 points=[front(cx-side*.007,cz-.004,.004),front(cx+side*.003,cz+.007,.005),front(cx+side*.016,cz+.008,.005),front(cx+side*.010,cz-.006,.005)]
 mesh('Serpent head',points,[(0,1,2),(0,2,3)],gold)
 for k in range(2,29,5):
  p=pts[k];tube('Serpent scale',[(p.x-.002,p.y-.001,p.z+.001),(p.x+.002,p.y-.001,p.z-.001)],.0007,dark,4)
 # Three functional side leather tabs and gold buckles.
 for z in [-.25,-.13,-.015]:
  t=side*1.38
  cen=Vector(surface(t%(2*pi),z,.019));tangent=Vector((cos(t),sin(t),0));up=Vector((0,0,1))
  pp=[cen+tangent*u+up*w for u,w in [(-.026,-.011),(.026,-.011),(.026,.011),(-.026,.011)]]
  strap=mesh('Side leather fastening',pp,[(0,1,2,3)],leather);solid(strap,.003)
  rectangle=[cen+tangent*u+up*w for u,w in [(-.010,-.013),(.010,-.013),(.010,.013),(-.010,.013),(-.010,-.013)]]
  tube('Fastening gold buckle',rectangle,.0021,gold,4)

# Final source normals and UV layout. Uniform PBR materials need no texture.
assets=[o for o in scene.objects if o.type=='MESH']
for o in assets:
 active(o);bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.uv.smart_project(island_margin=.01);bpy.ops.object.mode_set(mode='OBJECT')

# Studio only, not exported.
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.render.film_transparent=True
scene.world.use_nodes=True;world=scene.world.node_tree.nodes.get('Background');world.inputs[0].default_value=(.28,.31,.36,1);world.inputs[1].default_value=.55
scene.view_settings.view_transform='AgX'
def area(name,loc,power,size,col):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=col;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,-.06,-.05))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(.7,-1,.85),60,1.1,(1,.9,.78));area('Fill',(-.6,-.6,.3),30,.9,(.76,.84,1));area('Rim',(.2,.7,.55),65,.7,(1,.83,.62))
camd=bpy.data.cameras.new('Preview');cam=bpy.data.objects.new('Preview',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO';camd.ortho_scale=.82
cam.location=(.8,-1.4,.4);cam.rotation_euler=(Vector((0,-.065,-.035))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=1000;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'medusa_chest.blend'))
# Two material-batched nodes preserve authored frame and shoulder-specific binding.
exported=[]
for name,objects,budget in [('medusa_chest',[o for o in assets if o not in bridge_assets],5800),('medusa_chest_bridges',[o for o in assets if o in bridge_assets],1080)]:
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();asset=bpy.context.object;asset.name=name;active(asset)
 scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 tri=asset.modifiers.new('Triangulate','TRIANGULATE');apply(asset)
 count=len(asset.data.polygons)
 if count>budget:
  dec=asset.modifiers.new('Game mesh budget','DECIMATE');dec.ratio=budget/count;dec.use_collapse_triangulate=True;apply(asset)
 asset.data.validate();asset.data.update();asset['model']=name;asset['authoredFrame']='Spine2_neutral_world_axes';asset['asset_version']=321
 asset['binding']='shoulder_skin' if name.endswith('_bridges') else 'torso'
 exported.append(asset)
bpy.ops.object.select_all(action='DESELECT')
for asset in exported:asset.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'medusa_chest.glb'),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_cameras=False,export_lights=False)
for asset in exported:asset.data.calc_loop_triangles()
allverts=[v.co for asset in exported for v in asset.data.vertices]
lo=[min(v[i] for v in allverts) for i in range(3)];hi=[max(v[i] for v in allverts) for i in range(3)]
stats={'triangles':sum(len(asset.data.loop_triangles) for asset in exported),'bytes':(OUT/'medusa_chest.glb').stat().st_size,'materials':len(set(m.name for asset in exported for m in asset.data.materials)),'nodes':[a.name for a in exported],'bounds_blender':[lo,hi],'origin':'Spine2 neutral world-axis frame','runtime_position':[0,0,0],'source_body_revision':D['sourceRevision'],'spine2_world_gltf':D['origin_world_gltf'],'method':'Original procedural solid-wall shell sampled outside actual V320 torso; shoulder-fit leather bridges; same-set Medusa relief'}
(OUT/'stats.json').write_text(json.dumps(stats,indent=2));print('CHEST_RESULT',json.dumps(stats))
for name,loc in [('preview',(.8,-1.4,.4)),('front',(0,-1.4,.15)),('back',(.8,1.4,.35))]:
 cam.location=loc;cam.rotation_euler=(Vector((0,-.065,-.035))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
cam.location=(.8,-1.4,.4);cam.rotation_euler=(Vector((0,-.065,-.035))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.resolution_x=320;scene.render.resolution_y=320;scene.render.filepath=str(OUT/'medusa_chest_icon.png');bpy.ops.render.render(write_still=True)
