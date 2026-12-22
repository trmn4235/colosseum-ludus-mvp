"""Kuro, bespoke four-slot shell. Run with Blender 4.3+ after export_torso.cjs.
Design in millimetres, +Y up and +Z forward. Preserve the V320 bind frames.
"""
import bpy,sys,json,hashlib,math
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from pathlib import Path
out=Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.38,.42,.5)
sc.render.film_transparent=True;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
def material(n,c,m,r):
 a=bpy.data.materials.new(n);a.use_nodes=True;a.diffuse_color=(*c,1)
 p=a.node_tree.nodes.get('Principled BSDF')
 for k,x in [('Base Color',(*c,1)),('Metallic',m),('Roughness',r)]:p.inputs[k].default_value=x
 if m>.4:p.inputs['Coat Weight'].default_value=.22
 return a
ink=material('Kuro • blue black urushi',(.027,.035,.045),.65,.26)
edge=material('Kuro • burnished iron',(.116,.133,.145),.82,.32)
oro=material('Kuro • chased gold',(.82,.486,.16),.86,.29)
red=material('Kuro • oxblood silk',(.31,.026,.032),.15,.46)
silk=material('Kuro • midnight weave',(.014,.016,.022),.07,.78)
shade=material('Kuro • black inlay',(.004,.005,.007),.1,.52)
def group(name,pos=(0,0,0)):
 global root,buf
 root=bpy.data.objects.new(name,None);sc.collection.objects.link(root)
 root.location=bl(pos);buf={}
def bl(p):x,y,z=p;return (x*.001,-z*.001,y*.001)
def geo(mat,vs,fs,smooth=True):
 vv,ff,ss=buf.setdefault(mat,([],[],[]));n=len(vv)
 vv.extend(bl(p) for p in vs)
 for face in fs:ff.append(tuple(n+i for i in face));ss.append(smooth)
def flush():
 for mat,(v,f,s) in buf.items():
  me=bpy.data.meshes.new(root.name+'_'+mat.name.split(' ')[-1]);me.from_pydata(v,[],f);me.update()
  ob=bpy.data.objects.new(me.name,me);ob.parent=root;sc.collection.objects.link(ob);me.materials.append(mat)
  for p,a in zip(me.polygons,s):p.use_smooth=a
  bpy.context.view_layer.objects.active=ob;ob.select_set(True)
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
  ob.select_set(False);mat.use_backface_culling=False
 return root
def grid(rows,mat,wrap=False,loop=False,smooth=True,cap=False):
 v=sum((list(r) for r in rows),[]);m=len(rows);n=len(rows[0]);f=[]
 for j in range(m if loop else m-1):
  for i in range(n if wrap else n-1):
   a=j*n;b=(j+1)%m*n;k=(i+1)%n
   f.append((a+i,a+k,b+k,b+i))
 if cap:
  if wrap:f.extend([tuple(reversed(range(n))),tuple(range(n*(m-1),n*m))])
  else:f.extend([tuple(j*n for j in range(m)),tuple((j+1)*n-1 for j in reversed(range(m)))])
 geo(mat,v,f,smooth)
def lin(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def arc(r,mat=ink,a=-pi,b=pi,n=24,loop=False):
 wrap=b-a>6.282;ang=lin(a,b,n)[:n if wrap else n+1]
 grid([[(rx*sin(t)+dx,y,rz*cos(t)+dz) for t in ang] for y,rx,rz,dx,dz in r],mat,wrap,loop,True,loop and not wrap)
def pipe(points,r,mat,n=4,closed=False):
 p=list(map(V,points));rows=[]
 for i,v in enumerate(p):
  d=(p[(i+1)%len(p)]-p[i-1] if closed else p[min(i+1,len(p)-1)]-p[max(i-1,0)]).normalized()
  a=d.cross(V((0,0,1) if abs(d.z)<.90 else (1,0,0))).normalized();b=d.cross(a)
  rows.append([v+(r[i] if isinstance(r,list) else r)*(a*cos(t)+b*sin(t)) for t in lin(0,2*pi,n)[:-1]])
 grid(rows,mat,True,closed,True,not closed)
def plate(P,th,mat,bevel=0):
 m=len(P);v=[V(p) for p in P];cen=sum(v,V())/m;row=[v,[p-V((0,0,th)) for p in v]]
 if bevel:row.insert(0,[cen+(p-cen)*(1-bevel)+V((0,0,1.8)) for p in v])
 grid(row,mat,True,False,False,True)
def jewel(x,y,z,w,h,d,mat=oro,n=8):
 rows=[[(x+w*r*sin(a),y+h*r*cos(a),z+depth*d) for a in lin(0,2*pi,n)[:-1]] for r,depth in [(1,0),(.76,.70),(.31,1)]]
 grid(rows,mat,True,False,True,True)
def crest(x,y,z,R,bg=ink):
 # Embossed horned guardian. Negative spaces form the eyes, mouth and nostrils.
 def xy(i,j,k=0):return (x+i*R,y+j*R,z+R*k)
 jewel(x,y,z,R,R,.155*R,oro,20);jewel(x,y,z+.13*R,.9*R,.9*R,.066*R,bg,16)
 for s in [-1,1]:
  for path in [[(.02,.32),(.42,.59),(.77,.76),(.64,.34),(.32,.31),(.1,.11)],[(.12,-.17),(.54,.13),(.81,.19),(.63,-.31),(.39,-.5),(.19,-.36),(.5,-.22),(.53,-.08)],[(.08,-.46),(.37,-.59),(.65,-.45),(.41,-.76),(0,-.85)]]:
   plate([xy(s*i,j,.24) for i,j in path],.11*R,oro,.16)
  jewel(*xy(s*.307,.15,.204),.155*R,.059*R,.06*R,oro,6)
  pipe([xy(s*i,j,.274) for i,j in [(.04,.0),(.21,-.075),(.41,-.04)]],.047*R,oro)
 plate([xy(i,j,.31) for i,j in [(0,.78),(.18,.49),(.1,.24),(.18,.03),(0,-.09),(-.18,.03),(-.1,.24),(-.18,.49)]],.2*R,oro,.3)
 for s in [-1,1]:
  plate([xy(i*s,j,.28) for i,j in [(.11,-.23),(.31,-.16),(.18,-.49)]],.1*R,oro)
def helmet():
 group('kuro_helmet')
 arc([(4,111,127,0,-6),(58,107,119,0,-6),(107,88,99,0,-8),(140,61,72,0,-8),(158,23,29,0,-8),(161,1,1,0,-8)],ink,n=36)
 for t in lin(0,2*pi,16)[:-1]:
  pipe([(x*sin(t),y,z*cos(t)-7) for y,x,z in [(12,112,129),(60,108,121),(108,89,100),(141,62,73),(159,20,26)]],2,edge)
 arc([(156,27,31,0,-8),(162,23,27,0,-8),(165,13,16,0,-8),(157,12,15,0,-8)],oro,n=18,loop=True)
 # Four flared lames protecting the nape and ears
 for i in range(4):
  h=25-41*i;r=112+14*i
  arc([(h,r,r+18,0,-9),(h-43,r+19,r+30,0,-10),(h-46,r+19,r+30,0,-10),(h-46,r+13,r+24,0,-10),(h,r-6,r+12,0,-9)],ink,.955,2*pi-.955,22,True)
  pipe([((r+19)*sin(a),h-44,(r+30)*cos(a)-10) for a in lin(.955,2*pi-.955,22)],2,edge)
  for s in [-1,1]:
   for a in [1.32,1.86,2.46]:pipe([(s*(r+q)*sin(a),h-yy,(r+q+18)*cos(a)-7) for q,yy in [(6,7),(19,37)]],3,red)
 # Menpo, forward cheek planes, chin ridges, flared nostrils and fangs
 arc([(-160,39,55,0,35),(-138,66,80,0,32),(-92,93,102,0,24),(-47,100,105,0,24),(-27,101,105,0,20)],ink,-1.46,1.46,24)
 arc([(-37,104,117,0,5),(13,111,120,0,2)],shade,-1.4,1.4,24)
 for s in [-1,1]:
  def pl(P,mat=ink,d=7):plate([(s*x,y,z) for x,y,z in P],d,mat,.10)
  pl([(5,-13,132),(57,-6,114),(100,13,69),(90,-53,80),(41,-43,123),(20,-42,128)],ink)
  pl([(12,-18,138),(44,-16,131),(78,-10,110),(60,-28,122),(35,-31,129)],shade,5)
  pipe([(s*x,y,z) for x,y,z in [(3,-9,135),(27,-13,137),(56,-8,126),(85,5,105)]],4,edge,5)
  pipe([(s*x,y,z) for x,y,z in [(4,-75,152),(28,-66,145),(57,-68,128),(74,-49,112),(80,-40,99)]],[3,8,8,5,1],ink,7)
  pipe([(s*x,y,z) for x,y,z in [(3,-122,121),(24,-105,135),(52,-111,118),(87,-79,87),(98,-46,52)]],4,edge)
  pl([(0,-87,152),(31,-78,144),(52,-76,129),(37,-99,133),(13,-102,145),(0,-99,147)],shade,4)
  pl([(21,-81,151),(33,-79,149),(26,-99,149)],oro,3)
  pl([(0,-48,162),(15,-57,149),(31,-58,138),(21,-38,132),(9,-13,133),(0,-17,146)])
  # Turned-back fukigaeshi, gold studs
  pl([(80,20,100),(132,68,70),(165,22,56),(110,-10,74)],ink,13)
  pipe([(s*80,20,102),(s*132,68,73),(s*165,22,59)],3,edge)
  jewel(s*125,26,90,15,14,9,oro)
  # Broad flaring kuwagata with faceted face and bevelled edge
  pl([(0,34,162),(38,42,168),(63,89,169),(86,169,166),(100,206,163),(88,222,162),(114,235,163),(153,239,157),(170,234,156),(141,218,158),(119,195,161),(81,102,166),(68,63,166),(49,35,166),(19,22,163)],oro,9)
  pipe([(s*32,40,171),(s*63,76,173),(s*96,158,171),(s*117,209,167),(s*151,232,161)],[2,3,3,3,1],oro,4)
 # Sun visor with brass centre pin
 grid([[(r*sin(t),h+8*abs(sin(t)),d*cos(t)) for t in lin(-1.31,1.31,24)] for r,h,d in [(113,36,126),(129,8,164),(129,3,164),(109,26,120)]],ink,False,True,True,True)
 pipe([(129*sin(t),5+8*abs(sin(t)),165*cos(t)) for t in lin(-1.31,1.31,24)],2.6,edge)
 crest(0,51,171,26)
 flush()
def chest():
 # Actual V320 neutral body, in Spine2-local coordinates. Remove arm influence.
 D=json.loads((out/'torso-reference.json').read_text())
 body=BVHTree.FromPolygons(D['vertices'],D['faces'],all_triangles=True)
 shoulder=BVHTree.FromPolygons(D['vertices'],D['shoulderFaces'],all_triangles=True)
 def surface(a,y,extra=0):
  dist=None
  for j in range(8):
   dist=body.ray_cast(V((0,-.075,y*.001-j*.013)),V((sin(a),-cos(a),0)),1)[3]
   if dist is not None:break
  r=1000*min(.255,max(.08,dist or .172))+15+extra
  return V((r*sin(a),y,75+r*cos(a)))
 def top(a):
  t=abs((a+pi)%(2*pi)-pi)
  keys=[(0,116),(.56,145),(.84,158),(1.24,16),(1.57,-12),(1.91,22),(2.28,169),(pi,154)]
  for (i,b),(j,c) in zip(keys,keys[1:]):
   if t<=j:return b+(t-i)/(j-i)*(c-b)
 def hem(a):return -351+34*abs(sin(a))
 group('kuro_chest')
 A=lin(0,2*pi,30)[:-1]
 grid([[surface(a,hem(a)+(top(a)-hem(a))*t) for a in A] for t in lin(0,1,10)],ink,True)
 for fun in [top,hem]:pipe([surface(a,fun(a),2) for a in A],3,edge,4,True)
 # Tiered abdominal lamellae, dark rolled edges and bound collar
 for i in range(3):
  y=-103-i*60
  grid([[surface(a,y+h,d) for a in A]for h,d in [(3,1),(-4,6),(-55,8),(-59,5)]],ink,True)
  pipe([surface(a,y-55,8) for a in A],2,edge,4,True)
 for h in [0,-20]:
  grid([[surface(a,top(a)+h-u,8+v) for a in lin(-.83,.83,20)] for u,v in [(0,0),(6,5),(18,3)]],ink)
  pipe([surface(a,top(a)+h-16,13) for a in lin(-.83,.83,18)],2.3,red)
 for s in [-1,1]:
  for j in range(6):
   a=s*(.69 if j<2 else .96)
   x,y,z=surface(a,101-j*63,6)
   jewel(x,y,z,12,12,8,oro,7);jewel(x,y,z+7,6,6,3,edge,6)
  pipe([surface(s*t,top(s*t)-12,15) for t in lin(.60,.90,6)],5,oro)
 # Central cast guardian emblem
 z=max(surface(0,y).z for y in [-70,-30,0,30])
 crest(0,-19,z-2,78)
 # Overlapping gorget from high neck to the bound front.
 arc([(111,150,152,0,70),(145,133,143,0,66),(169,111,111,0,46),(211,98,100,0,37)],ink,n=22)
 for h,r,offset in [(150,136,62),(183,110,42),(209,101,37)]:
  pipe([(r*sin(t),h,offset+r*cos(t))for t in lin(-pi,pi,19)[:-1]],3,red if h==150 else edge,4,True)
 # Wide belt with crossed braided cord and tied tails
 for y in [-313,-299,-286]:
  pipe([surface(a,y+6*sin(a*3+y),13)for a in A],10,silk,6,True)
 for s in [-1,1]:
  x,y,z=surface(0,-300,30)
  pipe([(s*i,y+j,z+k)for i,j,k in [(0,0,0),(36,10,4),(91,14,-7),(110,-2,-10),(78,-24,-3),(30,-12,1),(4,0,0)]],8,silk,6)
  pipe([(s*7,y,z),(s*31,y-20,z+5),(s*51,y-54,z+10),(s*58,y-80,z+3)],7,silk,6)
 jewel(x,y,z+8,19,25,15,silk)
 flush()
 group('kuro_chest_bridges')
 for side in [-1,1]:
  ends=[(surface(a*side,top(a)),surface((pi-a)*side,top(pi-a))) for a in [.91,1.16]]
  rows=[]
  for t in lin(0,1,13):
   row=[]
   for a,b in ends:
    v=a.lerp(b,t);hit=shoulder.ray_cast(V((v.x/1000,-v.z/1000,.6)),V((0,0,-1)),1)[0]
    if hit and .035<hit.z<.30:v.y=max(v.y,1000*hit.z+15)
    row.append(v)
   rows.append(row)
  grid(rows,silk)
  for i in (0,1):pipe([r[i] for r in rows],3,red)
  for r in rows[1:5:2]:pipe(r,4,oro,5)
 flush()
def arm():
 for up in [True,False]:
  group('upper' if up else 'fore',(0,144 if up else -144,0))
  def shape(y,d=0):
   t=(y+125)/250
   r=(78+15*t+3*sin(t*pi)) if up else (45+25*t+4*sin(t*pi))
   return (y,r+d,r*.92+d,7*t if up else 0,20*t if up else 3)
  arc([shape(y,3+3*sin(y/7)) for y in lin(-126,126,15)],silk,n=14)
  if up:
   for j in range(6):
    h=137-j*36
    a,b=-2.82,1.17
    arc([shape(h+dy,d) for dy,d in [(0,8),(-3,14),(-34,23),(-39,21),(-39,13),(0,4)]],ink,a,b,13,True)
    y,u,v,x,z=shape(h-29,23)
    pipe([(x+u*sin(t),y,z+v*cos(t)) for t in lin(a,b,14)],2.1 if j<5 else 4.3,red,4)
    for t in lin(a+.26,b-.24,8):
     pipe([(x+(u+1)*sin(t),y-5,z+(v+1)*cos(t)),(x+u*sin(t+.035),y+5,z+v*cos(t+.035))],2.8,red,4)
   crest(-26,74,129,35)
   arc([shape(h,r) for h,r in [(119,7),(147,20),(163,40),(159,42),(122,16)]],ink,-2.95,.49,16,True)
  else:
   arc([shape(y,d) for y,d in [(-120,4),(-115,11),(-18,13),(77,12),(109,8),(110,3),(20,5),(-90,4)]],ink,-2.26,1.84,17,True)
   for t in [-1.83,-.89,-.24,.4,1.14]:
    pipe([(x+u*sin(t),y,z+v*cos(t)) for y,u,v,x,z in (shape(y,14) for y in [-114,-74,0,75,104])],2,edge)
   for h in [-110,90]:
    arc([shape(h+y,d) for y,d in [(0,8),(0,14),(11,14),(11,8)]],edge,n=16,loop=True)
  flush()
def legs():
 group('greave',(-116,0,0))
 def shape(y,d=0):
  t=(y+230)/460
  return y,57+40*t+7*sin(t*pi)+d,59+28*t+8*sin(t*pi)+d,0,-9
 arc([shape(y,5+2*sin(y/11)) for y in lin(-231,227,8)],silk,n=14)
 arc([shape(y,d)for y,d in [(-209,6),(-204,13),(-100,15),(24,16),(133,14),(182,10),(184,5),(53,5),(-104,4)]],ink,-1.95,1.95,15,True)
 for t in [-1.58,-.63,0,.63,1.58]:
  pipe([(x+u*sin(t),y,z+v*cos(t)) for y,u,v,x,z in (shape(y,16) for y in [-203,-109,14,111,177])],2.2,edge)
 for h in [-208,125]:
  arc([shape(h+y,d) for y,d in [(0,8),(0,17),(14,17),(14,8)]],edge,n=16,loop=True)
  arc([shape(h+y,d) for y,d in [(17,12),(17,16),(22,16),(22,12)]],edge,n=12,loop=True)
 plate([(x,y,104-abs(x)*.39) for x,y in [(0,98),(63,120),(93,192),(63,238),(0,252),(-63,238),(-93,192),(-63,120)]],18,ink,.14)
 crest(0,180,105,54)
 g=flush();group('greave_pair',(116,0,0))
 for item in list(g.children):
  cp=item.copy();cp.data=item.data;cp.parent=root;sc.collection.objects.link(cp)
 # Wrap under the hip and articulate with the thigh. Red silk lacing across six lames.
 group('haidate',(-122,504,0))
 def row(y,d):
  t=(y+225)/450
  return (y,102+49*t+d,106+56*t+d,0,16)
 # Gather the dark cloth just above the knee, under the hanging lames.
 arc([row(y,d) for y,d in [(-244,0),(-225,9),(-212,4),(-195,16),(-184,7),(-167,19),(-142,9),(-116,18),(-91,6),(-54,7),(20,3),(145,2),(278,2)]],silk,n=16)
 for h in (266,209,152,95,38,-19):
  arc([row(h+y,d) for y,d in [(0,9),(-4,13),(-50,21),(-54,18),(-54,14)]],ink,-2.5,.70,14,True)
  y,u,v,x,z=row(h-42,21)
  for lo,hi in [(-2.46,-1.12),(-1.06,.66)]:
   pipe([(u*sin(t),y,z+v*cos(t)) for t in lin(lo,hi,8)],4.4 if h==-19 else 2.8,red)
   for t in lin(lo+.07,hi-.07,4):
    pipe([((u+1)*sin(t),y-8,z+(v+1)*cos(t)),((u+1)*sin(t+.025),y+8,z+(v+1)*cos(t+.025))],2.9,red)
 flush()
 group('tabi',(-116,-296,10))
 # Asymmetrically swept shoe upper and a raised sole, local ankle origin.
 outline=[(-47,-38),(-34,-64),(0,-68),(36,-62),(49,-31),(51,94),(64,181),(58,232),(28,264),(-17,269),(-55,254),(-66,222),(-60,143),(-46,66)]
 grid([[(x*k,h+max(z-200,0)*.09,z*k) for x,z in outline] for h,k in [(-90,1),(-79,1.02),(-74,.97),(-65,1),(-34,.988)]]+
      [[(x*.87,21-min(1,max(0,z/120))*34,z*.88)for x,z in outline],[(x*.84,47,min(z*.72,56))for x,z in outline]],silk,True,False,True,True)
 # Bound cloth shoes with raised diagonal bands and an ankle cuff.
 for i in range(3):
  z=78+i*47
  pipe([(x,25-35*min(1,max(0,(z+x*.36)/120))-20*(abs(x)/50)**3,z+x*.36) for x in [-51,-35,-17,0,17,35,51]],4.8,silk,5)
 for h in [27,47]:
  pipe([(51*sin(t),h+5*sin(2*t),61*cos(t)) for t in lin(-pi,pi,12)[:-1]],5,silk,4,True)
 flush()
def studio():
 for p,power,w,c in [((-1.2,-1.65,2.2),170,1.45,(1,.90,.76)),((1.4,-.8,.55),65,.82,(.75,.86,1)),((0,1.4,1.25),215,1.25,(1,.84,.61))]:
  bpy.ops.object.light_add(type='AREA',location=p);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=w;light.data.color=c;light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();sc.camera=bpy.context.object;sc.camera.data.type='ORTHO'
studio()
manifest={}
for func,slot,focus,w in [(helmet,'helmet',(0,-.001,.028),.49),(chest,'chest',(0,-.075,-.086),.675),(arm,'manica',(0,0,.019),.626),(legs,'greaves',(0,0,0),.569)]:
 func()
 stem='kuro_'+slot
 bpy.ops.object.select_all(action='DESELECT')
 for ob in list(sc.objects):
  if ob.type in ('EMPTY','MESH'):ob.select_set(True)
 name=out/(stem+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(name),export_format='GLB',use_selection=True,export_apply=True,export_cameras=False,export_lights=False,export_tangents=False,export_animations=False)
 objs=[o for o in sc.objects if o.type=='MESH']
 triangles=sum(len(p.vertices)-2 for o in objs for p in o.data.polygons)
 manifest[stem]=dict(triangles=triangles,bytes=name.stat().st_size,draws=len(objs),sha256=hashlib.sha256(name.read_bytes()).hexdigest())
 if slot=='greaves':
  for key in ('haidate','tabi'):
   for child in bpy.data.objects[key].children:child.hide_render=True
 cam=sc.camera;cam.location=V(focus)+V((.47,-1.6,.38));cam.rotation_euler=(V(focus)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=w
 sc.render.resolution_x=sc.render.resolution_y=400;sc.render.filepath=str(out/(stem+'.png'))
 bpy.ops.render.render(write_still=True)
 for ob in list(sc.objects):
  if ob.type in ('EMPTY','MESH'):bpy.data.objects.remove(ob,do_unlink=True)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(manifest)
