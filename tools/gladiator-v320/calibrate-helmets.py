"""Actual-rig geometric fit search. Run with Blender; no downloaded data required.
blender -b -P tools/gladiator-v320/calibrate-helmets.py -- INPUT_JSON OUTPUT_JSON
Optional third arg is comma-separated helmet IDs. Uses full neutral body, not a cropped head.
"""
import sys,json,time
from pathlib import Path
from mathutils import Vector,geometry
from mathutils.bvhtree import BVHTree
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]);out=Path(args[1]);data=json.loads(source.read_text());verify='--verify'in args;selected=args[2].split(',')if len(args)>2 and args[2]!='--verify'else None
def crosses(aa,bb):
 for tri,other in [(aa,bb),(bb,aa)]:
  for i in range(3):
   start,end=tri[i],tri[(i+1)%3];d=end-start
   if d.length_squared<1e-20:continue
   hit=geometry.intersect_ray_tri(*other,d,start,True)
   if hit is not None and 1e-5<(hit-start).dot(d)/d.length_squared<1-1e-5:return True
 return False
def mesh(m):
 vv=[Vector(m['positions'][i:i+3])for i in range(0,len(m['positions']),3)];ii=m['indices']or list(range(len(vv)));return vv,[ii[i:i+3]for i in range(0,len(ii),3)]
variants=[]
for row in data['variants']:
 vv,ff=mesh(row['body']);variants.append({'name':row['name'],'center':Vector(row['headCenter']),'size':Vector(row['headSize']),'tree':BVHTree.FromPolygons(vv,ff,all_triangles=True),'triangles':[[vv[i]for i in f]for f in ff],'helmets':{h['id']:[mesh(m)for m in h['meshes']]for h in row['helmets']}})
defaultsize=variants[0]['size'];profiles=[]
for id in variants[0]['helmets']:
 if selected and id not in selected:continue
 start=time.time();cache={};target_y={'knights':-.035,'viking_helmet':.025,'steel_helmet':-.02,'winged':.008}.get(id,0)
 def evaluate(v,all_variants=True):
  key=tuple(round(x,5)for x in v)+(all_variants,)
  if key in cache:return cache[key]
  sx,sy,sz,dy,dz,*extra=v;forward=extra[0]if extra else 0;counts={}
  for row in variants:
   if not all_variants and row['name']not in ['default','thin_short','heavy_tall']:continue
   center=row['center'];scale=row['size'];offset=Vector((0,dy*scale.y/defaultsize.y,dz*scale.z/defaultsize.z));count=0
   for vv,ff in row['helmets'][id]:
    pp=[Vector(((p.x-center.x)*sx+center.x,(p.y-center.y)*sy+center.y,(p.z-center.z)*sz+center.z))+offset for p in vv]
    if forward:
     def smooth(a,b,x):
      t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
     for p in pp:
      y=(p.y-center.y)*defaultsize.y/scale.y;z=(p.z-center.z)*defaultsize.z/scale.z
      p.z+=forward*(1-smooth(-.08,-.025,y))*smooth(0,.06,z)*scale.z/defaultsize.z
    other=BVHTree.FromPolygons(pp,ff,all_triangles=True)
    for x,y in row['tree'].overlap(other):
     if crosses(row['triangles'][x],[pp[i]for i in ff[y]]):count+=1
   counts[row['name']]=count
  cost=sum((s-1)**2 for s in v[:3])+((dy-target_y)*5)**2+(dz*5)**2+(forward*5)**2
  result=(sum(counts.values()),cost,counts);cache[key]=result;return result
 baseline=evaluate([1,1,1,0,0],True);print(json.dumps({'id':id,'baseline':baseline[2]}),flush=True)
 if verify:
  profiles.append({'id':id,'intersections':baseline[2]});out.write_text(json.dumps({'asset':data['asset'],'scope':'Independently re-exported final runtime geometry; complete neutral body; '+str(len(variants))+' appearance variants','passed':all(not any(p['intersections'].values())for p in profiles),'checked_combinations':sum(len(p['intersections'])for p in profiles),'results':profiles},indent=2)+'\n');continue
 candidates=[]
 for s in [1,1.05,1.1,1.15,1.2,1.25]:
  for dz in [0,.01,.02,-.01]:candidates.append([s,1 if s==1 else 1.05,s,target_y,dz,.025 if id=='knights'else 0])
 best=min(candidates,key=lambda v:evaluate(v)[:2])
 for step in [.05,.025,.0125]:
  for cycle in range(3):
   changed=False
   for axis in range(6 if id=='knights'else 5):
    delta=step if axis<3 else step*.2;trials=[best]
    for sign in [-1,1]:
     v=best.copy();v[axis]+=sign*delta
     if axis<3 and not 1<=v[axis]<=1.3:continue
     if id=='knights'and axis==1 and v[axis]>1.1:continue
     if axis==3 and(abs(v[axis]-target_y)>.015001 or abs(v[axis])>.05):continue
     if axis==4 and abs(v[axis])>.03:continue
     if axis==5 and not 0<=v[axis]<=.045:continue
     trials.append(v)
    choice=min(trials,key=lambda v:evaluate(v)[:2])
    if choice!=best:best=choice;changed=True
   if not changed:break
  if evaluate(best)[0]==0:break
 final=evaluate(best,True);profile={'id':id,'additional_scale':best[:3],'offset_m':[0,best[3],best[4]],'reference_head_size':list(defaultsize),'baseline':baseline[2],'intersections':final[2],'evaluations':len(cache),'seconds':round(time.time()-start,2)}
 if best[5]:profile['local_deformations']=[{'type':'lower_face_clearance','height_fade_m':[-.08,-.025],'front_fade_m':[0,.06],'forward_m':best[5]}]
 profiles.append(profile)
 out.write_text(json.dumps({'asset':data['asset'],'coordinateSystem':data['coordinateSystem'],'scope':'Actual rig, all 7 helmets, complete neutral body, 8 signed face corners plus low/high body/height. Non-coplanar geometric intersections; no comfort or phone performance claim.','profiles':profiles},indent=2)+'\n');print(json.dumps(profile),flush=True)
if verify and any(any(p['intersections'].values())for p in profiles):sys.exit(1)
