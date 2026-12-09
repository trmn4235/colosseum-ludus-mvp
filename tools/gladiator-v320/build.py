"""Build the licensed Male Muscle topology on the existing HM08 Mixamo rig.

python3 tools/gladiator-v320/build.py
Requires numpy, Pillow and scipy (offline tools only). Source mappings are rebuilt
and verified from source UVs; no nearest-neighbour weight transfer is used.
"""
from pathlib import Path
import copy, hashlib, io, json, struct
from collections import defaultdict
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
ROOT=Path(__file__).resolve().parents[2]
SOURCE=Path(__file__).resolve().parent/'source'
OWNER=ROOT/'owner-makehuman-v27.glb'
OUT=ROOT/'gladiator-male-muscle-v320.glb'
TYPES={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}
DIMS={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
BODY_FACTORS=[.45,.35,.8,.45]
FACE_NAMES=['JawWide','JawNarrow','NoseLong','NoseShort','CheekFull','CheekLean']
blob=OWNER.read_bytes();length=struct.unpack_from('<I',blob,12)[0];src=json.loads(blob[20:20+length]);binary=blob[28+length:]

def raw(view,off,count,dtype,dims):
 v=src['bufferViews'][view];off+=v.get('byteOffset',0);dt=np.dtype(dtype)
 return np.ndarray((count,dims),dtype=dt,buffer=binary,offset=off,strides=(v.get('byteStride',dt.itemsize*dims),dt.itemsize)).copy()
def accessor(index):
 a=src['accessors'][index];dtype=TYPES[a['componentType']];dims=DIMS[a['type']]
 v=raw(a['bufferView'],a.get('byteOffset',0),a['count'],dtype,dims) if 'bufferView'in a else np.zeros((a['count'],dims),dtype=dtype)
 if 'sparse'in a:
  s=a['sparse'];ix=s['indices'];vv=s['values'];indices=raw(ix['bufferView'],ix.get('byteOffset',0),s['count'],TYPES[ix['componentType']],1).ravel()
  v[indices]=raw(vv['bufferView'],vv.get('byteOffset',0),s['count'],dtype,dims)
 return v

def obj(path):
 verts=[];uv=[];faces=[]
 for line in path.read_text().splitlines():
  p=line.split()
  if not p:continue
  if p[0]=='v':verts.append([float(x) for x in p[1:4]])
  elif p[0]=='vt':uv.append([float(x) for x in p[1:3]])
  elif p[0]=='f':faces.append([tuple(int(x)-1 if x else None for x in v.split('/')) for v in p[1:]])
 return np.array(verts),np.array(uv),faces
base,base_uv,base_faces=obj(SOURCE/'hm08-base.obj')
proxy_verts,proxy_uv,proxy_faces=obj(ROOT/'tools/helmet-fit/source/male_muscle_13290.obj')
records=[];rulers={};started=False
for line in (ROOT/'tools/helmet-fit/source/male_muscle_13290.proxy').read_text().splitlines():
 p=line.split()
 if not p:continue
 if p[0] in ['x_scale','y_scale','z_scale']:rulers[p[0]]=(int(p[1]),int(p[2]),float(p[3]))
 if p[0]=='verts':started=True;continue
 if started:
  if not p[0].lstrip('-').isdigit():break
  records.append(([int(p[0])]*3,[1.,0.,0.],[0.,0.,0.]) if len(p)==1 else (list(map(int,p[:3])),list(map(float,p[3:6])),list(map(float,p[6:9]))))
refs=np.array([r[0] for r in records]);coef=np.array([r[1] for r in records]);offset=np.array([r[2] for r in records])
assert len(records)==len(proxy_verts)==13290
body_node=next(n for n in src['nodes'] if n.get('name')=='OwnerSkin');body_prim=src['meshes'][body_node['mesh']]['primitives'][0]
pos=accessor(body_prim['attributes']['POSITION']);uv=accessor(body_prim['attributes']['TEXCOORD_0']);weights=accessor(body_prim['attributes']['WEIGHTS_0']);joints=accessor(body_prim['attributes']['JOINTS_0'])
uv_map=defaultdict(set)
for face in base_faces:
 for v,vt,*_ in face:uv_map[tuple(np.round([base_uv[vt,0],1-base_uv[vt,1]],6))].add(v)
owner_to_base=[];base_to_owner={};seams=defaultdict(list)
for i,u in enumerate(uv):
 matches=uv_map[tuple(np.round(u.astype(float),6))]
 if len(matches)!=1:raise ValueError('HM08 UV correspondence is ambiguous')
 b=next(iter(matches));owner_to_base.append(b);base_to_owner[b]=i;seams[b].append(i)
source_morphs=[accessor(t['POSITION']) for t in body_prim['targets']]
for ii in seams.values():
 for values in [pos,weights,joints,*source_morphs]:
  if not np.array_equal(values[ii],np.repeat(values[ii[:1]],len(ii),axis=0)):raise ValueError('Inconsistent UV seam data')
assert not set(refs.ravel())-base_to_owner.keys()
owner_refs=np.array([[base_to_owner[int(i)]for i in row]for row in refs])
def fit_proxy(shape):
 scales=np.array([abs(shape[base_to_owner[rulers[key][0]],axis]-shape[base_to_owner[rulers[key][1]],axis])/rulers[key][2]for axis,key in enumerate(['x_scale','y_scale','z_scale'])])
 return np.sum(shape[owner_refs]*coef[:,:,None],axis=1)+offset*scales
proxy_pos=fit_proxy(pos)
body_deltas=[fit_proxy(pos+d*factor)-proxy_pos for d,factor in zip(source_morphs,BODY_FACTORS)]
# Official authored target deltas are Y-up decimetres; existing rig is metres.
face_files=[['chin-width-incr.target'],['chin-width-decr.target'],['nose-scale-depth-incr.target'],['nose-scale-depth-decr.target'],['l-cheek-volume-incr.target','r-cheek-volume-incr.target'],['l-cheek-volume-decr.target','r-cheek-volume-decr.target']]
face_base=[];face_owner=[]
for files in face_files:
 delta=np.zeros_like(base)
 for file in files:
  for line in (SOURCE/file).read_text().splitlines():
   p=line.split()
   if p and p[0].isdigit():delta[int(p[0])]+=np.array(list(map(float,p[1:4])))*.1
 mapped=delta[np.array(owner_to_base)]
 # The published chin-width-decr target contains tiny stray non-head offsets.
 # Facial controls are explicitly localized above the adult rig's neck base.
 mapped[pos[:,1]<1.35]=0
 face_owner.append(mapped);face_base.append(delta)
 # Facial targets do not rescale the global proxy offset rulers: chin width is
 # itself a ruler endpoint, so recomputing rulers would move unrelated body skin.
 body_deltas.append(np.sum(mapped[owner_refs]*coef[:,:,None],axis=1))
# Exact official proxy barycentric interpolation of skeletal weights; retain four strongest.
proxy_joints=np.zeros((len(proxy_pos),4),dtype='<u2');proxy_weights=np.zeros((len(proxy_pos),4),dtype='<f4');discarded=[]
for v,(ids,cc) in enumerate(zip(owner_refs,coef)):
 total=defaultdict(float)
 for ix,c in zip(ids,cc):
  for bone,w in zip(joints[ix],weights[ix]):total[int(bone)]+=float(w)*c
 sorted_weights=sorted(total.items(),key=lambda x:x[1],reverse=True);best=sorted_weights[:4];norm=sum(w for _,w in best)
 if norm<=0:raise ValueError('Unweighted proxy vertex')
 discarded.append(sum(w for _,w in sorted_weights[4:]))
 for k,(bone,w) in enumerate(best):proxy_joints[v,k]=bone;proxy_weights[v,k]=w/norm
# One smooth normal per true proxy vertex, duplicated only at source UV seams.
triangles=[]
for face in proxy_faces:
 for i in range(1,len(face)-1):triangles.append((face[0][0],face[i][0],face[i+1][0]))
triangles=np.array(triangles);normal=np.zeros_like(proxy_pos)
cross=np.cross(proxy_pos[triangles[:,1]]-proxy_pos[triangles[:,0]],proxy_pos[triangles[:,2]]-proxy_pos[triangles[:,0]])
for k in range(3):np.add.at(normal,triangles[:,k],cross)
normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-12)
lookup={};original=[];body_uv=[];body_indices=[]
for face in proxy_faces:
 row=[]
 for v,vt,*_ in face:
  key=(v,vt)
  if key not in lookup:lookup[key]=len(original);original.append(v);body_uv.append([proxy_uv[vt,0],1-proxy_uv[vt,1]])
  row.append(lookup[key])
 for i in range(1,len(row)-1):body_indices.extend((row[0],row[i],row[i+1]))
original=np.array(original)

class Writer:
 def __init__(self):self.data=bytearray();self.views=[];self.accessors=[]
 def view(self,data):
  while len(self.data)%4:self.data.append(0)
  offset=len(self.data);self.data.extend(data);self.views.append({'buffer':0,'byteOffset':offset,'byteLength':len(data)});return len(self.views)-1
 def add(self,values,kind=None,sparse=False,bounds=False):
  a=np.asarray(values);a=a.reshape((-1,1))if a.ndim==1 else a
  if a.dtype.kind=='f':a=a.astype('<f4');component=5126
  elif a.dtype.itemsize<=2:a=a.astype('<u2');component=5123
  else:a=a.astype('<u4');component=5125
  kind=kind or {1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[a.shape[1]]
  record={'componentType':component,'count':len(a),'type':kind}
  nonzero=np.where(np.any(abs(a)>1e-8,axis=1))[0]if sparse else None
  if sparse and len(nonzero)<len(a)*.65:
   if len(nonzero):record['sparse']={'count':len(nonzero),'indices':{'bufferView':self.view(nonzero.astype('<u2'if len(a)<65536 else'<u4').tobytes()),'componentType':5123 if len(a)<65536 else 5125},'values':{'bufferView':self.view(a[nonzero].tobytes())}}
  else:record['bufferView']=self.view(a.tobytes())
  if bounds:record.update(min=a.min(0).astype(float).tolist(),max=a.max(0).astype(float).tolist())
  self.accessors.append(record);return len(self.accessors)-1
w=Writer();dest={'asset':{'version':'2.0','generator':'Colosseum Male Muscle exact HM08 proxy/rig transfer V320','copyright':'MakeHuman system assets CC0; facial targets CC0; selected facial-hair attribution in tools/gladiator-v320/README.md'},'scene':0,'scenes':copy.deepcopy(src['scenes']),'nodes':copy.deepcopy(src['nodes']),'meshes':[],'skins':copy.deepcopy(src['skins']),'animations':[],'materials':[],'textures':[],'images':[],'samplers':copy.deepcopy(src.get('samplers',[]))}
# Remove sandals (52K triangles) completely. Keep anatomy feet; no shoe equipment/stat change.
removed={i for i,n in enumerate(dest['nodes'])if n.get('name')=='OwnerSandals'}
for n in dest['nodes']:n['children']=[i for i in n.get('children',[])if i not in removed]if'children'in n else n.get('children',[])
for scene in dest['scenes']:scene['nodes']=[i for i in scene['nodes']if i not in removed]
material_map={};texture_map={};image_map={};texture_report=[]
def material(index,part):
 key=(index,'wrap'if part=='GladiatorWrap'else'normal')
 if key in material_map:return material_map[key]
 m=copy.deepcopy(src['materials'][index]);m.pop('normalTexture',None);m.pop('occlusionTexture',None)
 pbr=m.setdefault('pbrMetallicRoughness',{});pbr['metallicFactor']=0;pbr['roughnessFactor']=.85
 m['alphaMode']='MASK'if part.startswith(('Hair_','Beard_','Brow_'))else'OPAQUE'
 m['doubleSided']=part.startswith(('Hair_','Beard_','Brow_'))or part=='GladiatorWrap'
 if m['alphaMode']=='MASK':m['alphaCutoff']=.1
 if part=='GladiatorWrap':pbr.pop('baseColorTexture',None);pbr['baseColorFactor']=[.78,.70,.56,1]
 for texture in [pbr.get('baseColorTexture'),pbr.get('metallicRoughnessTexture'),m.get('emissiveTexture')]:
  if not texture:continue
  old=texture['index']
  if old not in texture_map:
   tex=copy.deepcopy(src['textures'][old]);oi=tex['source']
   if oi not in image_map:
    img=src['images'][oi];bv=src['bufferViews'][img['bufferView']];content=binary[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
    im=Image.open(io.BytesIO(content)).convert('RGBA');limit=512 if part.startswith(('Hair_','Beard_','Brow_')) else(1024 if part=='GladiatorSkin'else 256);im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
    opaque=im.getextrema()[3]==(255,255);out=io.BytesIO()
    if opaque:im.convert('RGB').save(out,format='JPEG',quality=88,optimize=True);mime='image/jpeg'
    else:im.quantize(colors=256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(out,format='PNG',optimize=True);mime='image/png'
    packed=out.getvalue();image_map[oi]=len(dest['images']);dest['images'].append({'name':img.get('name'),'mimeType':mime,'bufferView':w.view(packed)});texture_report.append({'name':img.get('name'),'size':list(im.size),'bytes':len(packed)})
   tex['source']=image_map[oi];texture_map[old]=len(dest['textures']);dest['textures'].append(tex)
  texture['index']=texture_map[old]
 material_map[key]=len(dest['materials']);dest['materials'].append(m);return material_map[key]
mesh_report=[];near_tree=cKDTree(pos)
def clip_wrap(attrs,ix,targets,low=.66,high=1.04):
 """Clip source robe triangles exactly at two planes, interpolating all attributes.

 Preserve both sides of every edge intersection; centroid selection leaves long
 hanging triangle tips. Skin influences at intersections are merged and reduced.
 """
 result={k:[]for k in attrs};morphs=[[]for _ in targets];indices=[]
 def point(i):return ({k:v[i].copy()for k,v in attrs.items()},[t[i].copy()for t in targets])
 def mix(a,b,t):
  av,am=a;bv,bm=b;v={k:av[k]*(1-t)+bv[k]*t for k in av if k not in ['JOINTS_0','WEIGHTS_0']}
  influences=defaultdict(float)
  for values,factor in [(av,1-t),(bv,t)]:
   for j,wgt in zip(values['JOINTS_0'],values['WEIGHTS_0']):influences[int(j)]+=float(wgt)*factor
  best=sorted(influences.items(),key=lambda x:x[1],reverse=True)[:4];total=sum(x[1]for x in best)
  v['JOINTS_0']=np.array([x[0]for x in best]+[0]*(4-len(best)),dtype='<u2');v['WEIGHTS_0']=np.array([x[1]/total for x in best]+[0]*(4-len(best)))
  v['NORMAL']/=max(np.linalg.norm(v['NORMAL']),1e-12)
  return v,[x*(1-t)+y*t for x,y in zip(am,bm)]
 cache={}
 for tri in ix.reshape(-1,3):
  poly=[point(i)for i in tri]
  for plane,sign in [(low,1),(high,-1)]:
   clipped=[]
   for a,b in zip(poly,poly[1:]+poly[:1]):
    ya=a[0]['POSITION'][1];yb=b[0]['POSITION'][1];ia=(ya-plane)*sign>=0;ib=(yb-plane)*sign>=0
    if ia:clipped.append(a)
    if ia!=ib:clipped.append(mix(a,b,(plane-ya)/(yb-ya)))
   poly=clipped
   if not poly:break
  row=[]
  for values,deltas in poly:
   key=b''.join(np.round(values[k],7).tobytes()for k in sorted(values))+b''.join(np.round(d,7).tobytes()for d in deltas)
   if key not in cache:
    cache[key]=len(result['POSITION'])
    for k,v in values.items():result[k].append(v)
    for k,d in enumerate(deltas):morphs[k].append(d)
   row.append(cache[key])
  for i in range(1,len(row)-1):indices.extend([row[0],row[i],row[i+1]])
 return {k:np.asarray(v,dtype=attrs[k].dtype)for k,v in result.items()},np.array(indices,dtype='<u4'),[np.array(d)for d in morphs]
for ni,node in enumerate(dest['nodes']):
 if ni in removed:node.pop('mesh',None);node.pop('skin',None);node['name']='UnusedRemovedSandals';continue
 if 'mesh'not in node:continue
 part=node['name'];source_mesh=src['meshes'][node['mesh']];part={'OwnerSkin':'GladiatorSkin','OwnerEyes':'GladiatorEyes','OwnerWhiteTunic':'GladiatorWrap'}.get(part,part)
 node['name']=part;node['extras']={'part':part,'helmetFitBody':part=='GladiatorSkin','source':'MakeHuman/MPFB licensed asset','gladiatorV320':True}
 m={'name':part,'primitives':[],'weights':[0]*10,'extras':{'targetNames':['Thin','Heavy','Muscular','Soft',*FACE_NAMES]}}
 for primitive in source_mesh['primitives']:
  if part=='GladiatorSkin':
   attrs={'POSITION':proxy_pos[original],'NORMAL':normal[original],'TEXCOORD_0':np.array(body_uv),'JOINTS_0':proxy_joints[original],'WEIGHTS_0':proxy_weights[original]};ix=np.array(body_indices,dtype='<u4');targets=[d[original]for d in body_deltas]
  else:
   attrs={k:accessor(v)for k,v in primitive['attributes'].items()if k!='TANGENT'};ix=accessor(primitive['indices']).ravel();targets=[accessor(t['POSITION'])*factor for t,factor in zip(primitive.get('targets',[]),BODY_FACTORS)]
   while len(targets)<4:targets.append(np.zeros_like(attrs['POSITION']))
   # Small authored facial adjustments propagate to facial accessories by surface
   # interpolation only. Skeletal weights remain the original authored data.
   dist,near=near_tree.query(attrs['POSITION'],k=3);blend=1/np.maximum(dist,.001)**2;blend/=blend.sum(1)[:,None]
   for delta in face_owner:targets.append(np.sum(delta[near]*blend[:,:,None],axis=1))
   if part=='GladiatorWrap':
    attrs,ix,targets=clip_wrap(attrs,ix,targets)
  new={'attributes':{k:w.add(v,bounds=k=='POSITION')for k,v in attrs.items()},'indices':w.add(ix.astype('<u2'if len(attrs['POSITION'])<65536 else'<u4')),'material':material(primitive['material'],part),'targets':[{'POSITION':w.add(d,sparse=True,bounds=True)}for d in targets]}
  m['primitives'].append(new)
  mesh_report.append({'name':part,'vertices':len(attrs['POSITION']),'triangles':len(ix)//3})
 node['mesh']=len(dest['meshes']);dest['meshes'].append(m)
for skin in dest['skins']:skin['name']='GladiatorRig';skin['inverseBindMatrices']=w.add(accessor(skin['inverseBindMatrices']),'MAT4')
for old in src.get('animations',[]):
 anim=copy.deepcopy(old);anim['name']=anim['name'].replace('Owner','Gladiator')
 for sampler in anim['samplers']:
  sampler['input']=w.add(accessor(sampler['input']),bounds=True);sampler['output']=w.add(accessor(sampler['output']))
 dest['animations'].append(anim)
for n in dest['nodes']:
 if n.get('name')=='OwnerRig':n['name']='GladiatorRig';n['extras']={'maleMuscleV320':True,'gladiatorModel':'male_muscle','sourceHeightMeters':float(proxy_pos[:,1].max()-proxy_pos[:,1].min())}
 if not n.get('children'):n.pop('children',None)
dest['bufferViews']=w.views;dest['accessors']=w.accessors
for scene in dest['scenes']:scene.setdefault('extras',{})['gladiatorModel']='male_muscle'
while len(w.data)%4:w.data.append(0)
dest['buffers']=[{'byteLength':len(w.data)}]
js=json.dumps(dest,separators=(',',':'),ensure_ascii=True).encode();js+=b' '*((-len(js))%4)
result=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(w.data))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(w.data),0x004E4942)+w.data
OUT.write_bytes(result)
report={'output':OUT.name,'bytes':len(result),'sha256':hashlib.sha256(result).hexdigest(),'source_owner_sha256':hashlib.sha256(blob).hexdigest(),'source_proxy_sha256':hashlib.sha256((ROOT/'tools/helmet-fit/source/male_muscle_13290.obj').read_bytes()).hexdigest(),'source_base_sha256':hashlib.sha256((SOURCE/'hm08-base.obj').read_bytes()).hexdigest(),'correspondence':{'owner_vertices':len(pos),'matched_by_exact_uv':len(pos),'base_vertices_used':len(base_to_owner),'proxy_vertices':len(proxy_pos),'proxy_source_indices_needed':len(set(refs.ravel())),'missing':0,'seam_data_identical':True},'skin_transfer':'Official proxy barycentric weights from exactly mapped HM08 vertices, four largest bone influences normalized','discarded_bone_weight_max':float(max(discarded)),'discarded_bone_weight_mean':float(np.mean(discarded)),'body_morph_factors':dict(zip(['Thin','Heavy','Muscular','Soft'],BODY_FACTORS)),'body_bounds':{'min':proxy_pos.min(0).tolist(),'max':proxy_pos.max(0).tolist()},'face_target_names':FACE_NAMES,'face_delta_max_m':{name:float(np.linalg.norm(d,axis=1).max())for name,d in zip(FACE_NAMES,body_deltas[4:])},'meshes':mesh_report,'texture_images':texture_report,'animations':[x['name']for x in dest['animations']],'bones':len(dest['skins'][0]['joints']),'important':'True Male Muscle topology fitted to adult-male HM08 anatomical base via official proxy. Raw source prototype proportions are not preserved; all new rig/helmet validation must use this final asset. Facial accessory target interpolation uses nearest surface vertices; no nearest-neighbor rig weights.'}
(SOURCE.parent/'build-report.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:report[k]for k in ['output','bytes','sha256','bones','animations','body_bounds','discarded_bone_weight_max']}))
