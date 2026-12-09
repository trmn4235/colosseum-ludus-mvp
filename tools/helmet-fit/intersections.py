"""Find non-coplanar triangle intersections between the static source head and helmets.
These are geometric candidates, not a visibility or comfort certification.
blender -b -P tools/helmet-fit/intersections.py -- HEAD_GLB_OR_SOURCE_OBJ GEOMETRY_JSON OUTPUT_JSON
The original OBJ option checks the entire neutral body, including the neck below
the head fixture's cut, using the same 1.78 m normalization as prepare.py.
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector,geometry
from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:];head,data,out=map(Path,a)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
if head.suffix.lower()=='.obj':
 sys.path.insert(0,str(Path(__file__).resolve().parent))
 from prepare import read_obj,bounds,HEIGHT_M
 source_vertices,source_faces=read_obj(head);raw=bounds(source_vertices);s=HEIGHT_M/raw['size'][1]
 mesh=bpy.data.meshes.new('WholeNeutralSource')
 mesh.from_pydata([(x*s,-z*s,(y-raw['min'][1])*s) for x,y,z in source_vertices],[],source_faces);mesh.update()
 ob=bpy.data.objects.new('WholeNeutralSource',mesh);bpy.context.collection.objects.link(ob)
 scope='Whole original neutral body including neck; no rig, morph, hair or animation validation'
else:
 bpy.ops.import_scene.gltf(filepath=str(head))
 scope='Static neutral head fixture; lower neck excluded; no rig, morph, hair or animation validation'
bpy.context.view_layer.update()
verts=[];faces=[]
for ob in bpy.context.scene.objects:
 if ob.type!='MESH':continue
 base=len(verts);ob.data.calc_loop_triangles()
 for v in ob.data.vertices:
  p=ob.matrix_world@v.co;verts.append(Vector((p.x,p.z,-p.y)))
 faces += [tuple(base+i for i in t.vertices) for t in ob.data.loop_triangles]
tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
def crosses(aa,bb):
 for tri,other in [(aa,bb),(bb,aa)]:
  for i in range(3):
   start,end=tri[i],tri[(i+1)%3];d=end-start
   if d.length<1e-10:continue
   hit=geometry.intersect_ray_tri(*other,d,start,True)
   if hit is not None:
    t=(hit-start).dot(d)/d.length_squared
    if 1e-5<t<1-1e-5:return hit
 return None
result=[]
for row in json.loads(data.read_text())['rows']:
 points=[]
 for m in row['meshes']:
  p=m['positions'];vv=[Vector(p[i:i+3]) for i in range(0,len(p),3)];ii=m['indices'] or list(range(len(vv)));ff=[ii[i:i+3] for i in range(0,len(ii),3)];other=BVHTree.FromPolygons(vv,ff,all_triangles=True)
  for x,y in tree.overlap(other):
   hit=crosses([verts[i] for i in faces[x]],[vv[i] for i in ff[y]])
   if hit is not None:points.append(list(hit))
 result.append({'id':row['id'],'intersecting_triangle_pairs':len(points),'points_m':points})
out.write_text(json.dumps({'scope':scope+'; non-coplanar surface intersection candidates only',
 'source_sha256':hashlib.sha256(head.read_bytes()).hexdigest(),
 'geometry_sha256':hashlib.sha256(data.read_bytes()).hexdigest(),
 'results':result},indent=2)+'\n')
print(json.dumps([{k:r[k] for k in ['id','intersecting_triangle_pairs']} for r in result]))
