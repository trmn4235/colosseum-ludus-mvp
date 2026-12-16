import bpy,json,sys,math,hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=Path(__file__).resolve().parent;args=sys.argv[sys.argv.index('--')+1:]
if len(args)<3:raise SystemExit('Usage: blender -b --python audit_chest.py -- ASSET_GLB TORSO_JSON OUTPUT_JSON [RADIAL_SCALE]')
candidate=Path(args[0]).resolve();reference=Path(args[1]).resolve();out=Path(args[2]).resolve();out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(candidate))
ref=json.loads(reference.read_text());rv=[Vector(v) for v in ref['vertices']];rf=ref['faces'];rb=BVHTree.FromPolygons(rv,rf,all_triangles=True,epsilon=1e-8)
# Segment/triangle crossing excluding grazing, coplanar and endpoint-only contacts.
def hit(a,b,v0,v1,v2):
 d=b-a;e1=v1-v0;e2=v2-v0;h=d.cross(e2);det=e1.dot(h)
 if abs(det)<1e-13:return None
 inv=1/det;s=a-v0;u=inv*s.dot(h)
 if u < -1e-7 or u > 1+1e-7:return None
 q=s.cross(e1);v=inv*d.dot(q)
 if v < -1e-7 or u+v > 1+1e-7:return None
 t=inv*e2.dot(q)
 if 1e-7<t<1-1e-7:return a+d*t
 return None
def cross(t1,t2):
 for a,b in [(0,1),(1,2),(2,0)]:
  x=hit(t1[a],t1[b],*t2)
  if x is not None:return x
  x=hit(t2[a],t2[b],*t1)
  if x is not None:return x
 return None
rows=[];deps=bpy.context.evaluated_depsgraph_get();allvs=[]
for obj in bpy.context.scene.objects:
 if obj.type!='MESH':continue
 rf=ref.get('shoulderFaces',ref['faces']) if 'bridges' in obj.name else ref['faces'];rb=BVHTree.FromPolygons(rv,rf,all_triangles=True,epsilon=1e-8)
 e=obj.evaluated_get(deps);mesh=e.to_mesh();mesh.calc_loop_triangles();vs=[obj.matrix_world@v.co for v in mesh.vertices];fs=[list(t.vertices) for t in mesh.loop_triangles];
 scale=float(args[3]) if len(args)>3 else 1
 vs=[Vector((v.x*scale,-.075+(v.y+.075)*scale,v.z)) for v in vs];allvs.extend(vs)
 if not fs:continue
 tree=BVHTree.FromPolygons(vs,fs,all_triangles=True,epsilon=1e-8);pairs=tree.overlap(rb);hits=[]
 for i,j in pairs:
  x=cross([vs[k] for k in fs[i]],[rv[k] for k in rf[j]])
  if x is not None:hits.append({'armorTriangle':i,'bodyTriangle':j,'point':[round(float(c),7) for c in x]})
 rows.append({'name':obj.name,'triangles':len(fs),'bvhCandidates':len(pairs),'nonCoplanarCrossings':len(hits),'sampleCrossings':hits[:30],'crossingBounds':[[min(h['point'][k] for h in hits) for k in range(3)],[max(h['point'][k] for h in hits) for k in range(3)]] if hits else None,'frontCrossings':sum(h['point'][1]<0 for h in hits),'rearCrossings':sum(h['point'][1]>=0 for h in hits)})
 e.to_mesh_clear()
report={'asset':str(candidate),'sha256':hashlib.sha256(candidate.read_bytes()).hexdigest(),'bytes':candidate.stat().st_size,'reference':'Actual V320 neutral character transformed into Spine2-neutral chest coordinates using current runtime','scope':'Static referenced torso mesh triangle crossings; does not certify poses, smartphone performance or integration. Grazing/coplanar contacts are not counted.', 'referenceFile':str(reference), 'radialScale':float(args[3]) if len(args)>3 else 1,'coordinateSystem':'Blender X right/Y back/Z up; metres','objects':rows,'crossingPairs':sum(r['nonCoplanarCrossings'] for r in rows),'bounds':[[min(v[k] for v in allvs) for k in range(3)],[max(v[k] for v in allvs) for k in range(3)]]}
out.write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False))
