"""Original Medusa arm and shin armour for Colosseum & Magnus.
Blender: Z up, -Y forward, metres. glTF: Y up, +Z forward.
Run blender -b --python source/build_limbs.py -- /absolute/output
"""
import bpy, sys, math, json
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,sqrt
OUT=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path(__file__).resolve().parent.parent
OUT.mkdir(parents=True,exist_ok=True);(OUT/'previews').mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1

def material(name,c,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
gold=material('Medusa • antique gold',(.65,.39,.105),1,.34)
edge=material('Medusa • bright gold edge',(.76,.49,.16),1,.3)
leather=material('Medusa • burgundy leather',(.055,.008,.025),0,.78)
materials=[gold,edge,leather]
parts=[]
def mesh(name,verts,faces,mat,smooth=True):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);o.data.materials.append(mat)
 for p in me.polygons:p.use_smooth=smooth
 parts.append(o);return o
def active(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def tube(name,pts,r=.0015,mat=edge,sides=4,closed=False):
 pts=[Vector(p) for p in pts];v=[];f=[];N=len(pts)
 for i,p in enumerate(pts):
  d=(pts[(i+1)%N]-pts[(i-1)%N]) if closed else pts[min(N-1,i+1)]-pts[max(0,i-1)]
  d.normalize();ref=Vector((0,1,0)) if abs(d.y)<.85 else Vector((1,0,0));a=d.cross(ref).normalized();b=d.cross(a).normalized()
  for k in range(sides):v.append(p+r*(a*cos(2*pi*k/sides)+b*sin(2*pi*k/sides)))
 for i in range(N if closed else N-1):
  for k in range(sides):f.append((i*sides+k,i*sides+(k+1)%sides,((i+1)%N)*sides+(k+1)%sides,((i+1)%N)*sides+k))
 if not closed:f.extend([tuple(range(sides-1,-1,-1)),tuple((N-1)*sides+k for k in range(sides))])
 return mesh(name,v,f,mat)
def ring_band(name,z,h,rx,ry,mat=leather,N=18):
 v=[];f=[]
 for dz,dr in [(-h/2,0),(h/2,0),(h/2,-.0025),(-h/2,-.0025)]:
  for i in range(N):a=2*pi*i/N;v.append(((rx+dr)*sin(a),-(ry+dr)*cos(a),z+dz))
 for j in range(4):
  for i in range(N):f.append((j*N+i,j*N+(i+1)%N,((j+1)%4)*N+(i+1)%N,((j+1)%4)*N+i))
 return mesh(name,v,f,mat)
def dot(name,p,r=.0035):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=r,location=p);o=bpy.context.object;o.name=name;o.scale.y=.5;o.data.materials.append(edge);parts.append(o)
 return o
def buckle(p,w=.018,h=.018):
 x,y,z=p;pts=[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)]
 tube('Strap buckle',pts,.0017,edge,4,True);tube('Buckle tongue',[(x,y-.0002,z-h/2),(x,y-.0002,z+h/2)],.001,edge,4)
def group(parts_list,name,location=(0,0,0)):
 # Three material meshes under one canonical segment parent. No mirror or pose scale.
 parent=bpy.data.objects.new(name,None);scene.collection.objects.link(parent)
 buckets={mat:[o for o in parts_list if o.data.materials[0]==mat] for mat in materials}
 for mat in materials:
  candidates=buckets[mat]
  if not candidates:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in candidates:o.select_set(True)
  bpy.context.view_layer.objects.active=candidates[0];bpy.ops.object.join();o=bpy.context.object;o.name=name+'_'+mat.name.split('•')[1].strip().replace(' ','_')
  bpy.context.scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR');bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
  active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.uv.smart_project(island_margin=.01);bpy.ops.object.mode_set(mode='OBJECT')
  if name=='upper':
   for v in o.data.vertices:
    t=max(0,min(1,(v.co.z+.125)/.25));v.co.x+=.007*t;v.co.y-=.020*t
   o.data.update()
  tri=o.modifiers.new('Game triangles','TRIANGULATE');bpy.ops.object.modifier_apply(modifier=tri.name);o.data.validate();o.parent=parent
 parent.location=location;return parent
def arm_curve(z,kind):
 t=(z+.125)/.25
 if kind=='upper':r=.078+.015*t+.003*sin(t*pi)
 else:r=.052+.025*t+.004*sin(t*pi)
 return r,r*.92
def plated_arm(kind,count):
 start=len(parts);zlo=-.115;zhi=.115;step=(zhi-zlo)/count
 for k in range(count):
  za=zlo+k*step;zb=za+step+.008
  v=[];f=[];N=18;angles=[-2.30+4.60*i/N for i in range(N+1)]
  # Thin chamfer lip at each distal edge, real dark interior and reverse side.
  for j,(z,delta) in enumerate([(za,.002),(za+.004,.004),(zb,.0015),(zb,-.001),(za,-.001)]):
   rx,ry=arm_curve(z,kind)
   for a in angles:v.append(((rx+delta)*sin(a),-(ry+delta)*cos(a),z))
  for j in range(5):
   for i in range(N):a=j*(N+1)+i;b=((j+1)%5)*(N+1)+i;f.append((a,a+1,b+1,b))
  f.extend([tuple(j*(N+1) for j in range(4,-1,-1)),tuple(j*(N+1)+N for j in range(5))])
  mesh(kind+' overlapping plate '+str(k+1),v,f,gold)
  # Small structural rivets along the two sides, not a bead-heavy decoration.
  if k%2==0:
   rx,ry=arm_curve((za+zb)/2,kind)
   for sign in (-1,1):a=sign*1.85;dot('Manica rivet',((rx+.004)*sin(a),-(ry+.004)*cos(a),(za+zb)/2),.0026)
 for z in [-.111,.111]:
  rx,ry=arm_curve(z,kind);tube('Turned arm edge',[(rx*sin(-2.30+4.60*i/28),-ry*cos(-2.30+4.60*i/28),z) for i in range(29)],.002,edge,4)
 for z in [-.079,.079]:
  rx,ry=arm_curve(z,kind);ring_band('Burgundy arm strap',z,.013,rx-.002,ry-.002)
  buckle((rx*.78,-ry*.70-.005,z),.012,.014)
 # A small sinuous snake on the wrist/forearm's central plate.
 if kind=='fore':
  pts=[]
  for i in range(24):
   t=i/23;z=-.037+.087*t;x=.012*sin(t*pi*2.4);rx,ry=arm_curve(z,kind);y=-ry*sqrt(max(0,1-(x/rx)**2))-.006;pts.append((x,y,z))
  tube('Forearm snake relief',pts,.0019,edge,5)
  x,y,z=pts[-1];mesh('Forearm serpent head',[(x-.003,y-.0008,z-.001),(x+.003,y-.0008,z-.001),(x+.001,y-.001,z+.006)],[(0,1,2)],edge)
 return group(parts[start:],kind,(0,0,.145 if kind=='upper' else -.145))

upper=plated_arm('upper',4);fore=plated_arm('fore',5)
arm_roots=[upper,fore]

def shin_radius(z):
 t=(z+.23)/.46
 # Almond-shaped shin cover broadens over the calf and narrows to the ankle.
 return .059+.038*t+.006*sin(t*pi),.058+.027*t+.008*sin(t*pi)
def shin(a,t,inset=0):
 z=-.23+.46*t
 # An elevated central upper rim protects below the kneecap while side corners descend.
 z+=.014*cos(a)*t**8-.012*abs(sin(a))*t**8
 z-=.007*cos(a)*(1-t)**8
 rx,ry=shin_radius(z);x=(rx+inset)*sin(a);y=-(ry+inset)*cos(a)
 # Central raised tibial ridge, smooth and modest.
 y-=.007*math.exp(-(a/.28)**2)*sin(t*pi)
 return x,y,z
start=len(parts);N=24;R=8;v=[];f=[]
for j in range(R+1):
 for i in range(N+1):v.append(shin(-1.64+3.28*i/N,j/R))
for j in range(R):
 for i in range(N):a=j*(N+1)+i;f.append((a,a+1,a+N+2,a+N+1))
plate=mesh('Anatomical shin shell',v,f,gold)
active(plate);plate.data.materials.append(leather);s=plate.modifiers.new('Forged wall and leather interior','SOLIDIFY');s.thickness=.0025;s.offset=-1;s.material_offset=1;bpy.ops.object.modifier_apply(modifier=s.name)
for t in (0,1):tube('Shin rolled edge',[shin(-1.64+3.28*i/32,t,.001) for i in range(33)],.0021,edge,5)
for a in (-1.64,1.64):tube('Shin side piping',[shin(a,i/22,.001) for i in range(23)],.0017,edge,4)
# Parallel inset line reads at icon size without ornate noise.
for a in (-1.50,1.50):tube('Shin inner border',[shin(a,.02+.96*i/22,.0011) for i in range(23)],.0009,edge,4)
for z in (-.143,.138):
 rx,ry=shin_radius(z);ring_band('Shin leather strap',z,.019,rx-.001,ry-.001,N=18)
 buckle((rx*.98,-.026,z),.016,.019)
 for x in (-.055,.055):dot('Shin edge rivet',(x,-ry*sqrt(max(0,1-(x/rx)**2))-.003,z),.0027)
# Long embossed serpent, following the actual curved shin front.
pts=[]
for i in range(40):
 t=i/39;z=-.16+.29*t;x=.019*sin(t*2*pi*1.35+.2)*(1-.15*t);rx,ry=shin_radius(z);y=-ry*sqrt(max(0,1-(x/rx)**2))-.007*sin(((z+.23)/.46)*pi)-.0035;pts.append((x,y,z))
tube('Shin serpent body',pts,.0027,edge,4)
x,y,z=pts[-1]
mesh('Shin serpent head',[(x-.0045,y-.001,z-.002),(x-.006,y-.002,z+.004),(x,y-.003,z+.012),(x+.006,y-.002,z+.004),(x+.0045,y-.001,z-.002)],[(0,1,2,3,4)],edge)
for dx in (-.0023,.0023):dot('Serpent eye',(x+dx,y-.003,z+.004),.0008)
greave=group(parts[start:],'greave',(-.116,0,0))
# The paired inventory guard shares mesh buffers but remains a separate named root.
greave_pair=bpy.data.objects.new('greave_pair',None);scene.collection.objects.link(greave_pair);greave_pair.location=(.116,0,0)
for child in list(greave.children):
 c=child.copy();c.data=child.data;scene.collection.objects.link(c);c.parent=greave_pair;c.name=child.name+'_pair'
leg_roots=[greave,greave_pair]
all_roots=arm_roots+leg_roots

def children(roots):return [o for r in roots for o in [r]+list(r.children_recursive)]
def choose(roots):
 bpy.ops.object.select_all(action='DESELECT')
 for o in children(roots):o.select_set(True)
 bpy.context.view_layer.objects.active=roots[0]
def stats(roots):
 meshes=[o for o in children(roots) if o.type=='MESH'];v=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
 return {'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes),'vertices':sum(len(o.data.vertices) for o in meshes),'material_count':len(set(m.name for o in meshes for m in o.data.materials)),'bounds_blender':[[min(p[i] for p in v) for i in range(3)],[max(p[i] for p in v) for i in range(3)]],'nodes':[r.name for r in roots]}

# Neutral studio. Preview is the real exported geometry, not the approved concept.
scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.35,.41,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.6
def area(name,loc,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('Soft key',(.45,-.7,.6),38,.65,(1,.9,.78));area('Soft fill',(-.6,-.2,.25),22,.6,(.72,.83,1));area('Gold rim',(.3,.5,.45),42,.5,(1,.79,.5))
camd=bpy.data.cameras.new('Asset camera');cam=bpy.data.objects.new('Asset camera',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
scene.render.film_transparent=True;scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
report={}
for id,roots,scale in [('medusa_manica',arm_roots,.65),('medusa_greaves',leg_roots,.62)]:
 for r in all_roots:
  for o in children([r]):o.hide_render=r not in roots
 cam.location=(.65,-1,.35);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=scale
 choose(roots);scene.unit_settings.scale_length=1
 bpy.ops.export_scene.gltf(filepath=str(OUT/(id+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
 scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.filepath=str(OUT/'previews'/(id+'.png'));bpy.ops.render.render(write_still=True)
 scene.render.resolution_x=320;scene.render.resolution_y=320;scene.render.filepath=str(OUT/(id+'-icon.png'));bpy.ops.render.render(write_still=True)
 scene.view_layers[0].objects.active=roots[0]
 report[id]=stats(roots);report[id]['bytes']=(OUT/(id+'.glb')).stat().st_size
 report[id]['geometry_contract']={'units':'metres','gltf_up':'+Y','gltf_forward':'+Z','segment_height':.25 if id=='medusa_manica' else .46,'worn_nodes':['upper','fore'] if id=='medusa_manica' else ['greave'],'display_node_offsets_only':True,'skeletal_animation':'none; rigid per bone segment'}
for r in all_roots:
 for o in children([r]):o.hide_render=False
upper.location.x=-.40;fore.location.x=-.40;greave.location.x=.10;greave_pair.location.x=.33
cam.location=(.6,-1,.4);cam.rotation_euler=(Vector((-.03,0,0))-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=1
scene.render.resolution_x=1100;scene.render.resolution_y=850
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Medusa-Limb-Source.blend'))
(OUT/'asset-stats.json').write_text(json.dumps(report,indent=2))
print('MEDUSA_LIMBS '+json.dumps(report))
