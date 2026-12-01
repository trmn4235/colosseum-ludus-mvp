"""Resize/repack GLB textures; preserve vertices, UVs and material channels."""
import io,json,struct,hashlib,sys
from pathlib import Path
import numpy as np
from PIL import Image
src=Path(sys.argv[1]);dst=Path(sys.argv[2]);sources=Path(sys.argv[3]);dst.mkdir(parents=True,exist_ok=True)
reports=[]
for item,original,uid in [('roman_chest','roman-armor-source.glb','b1775128255145479b5571f8d584b04a'),('manica_support','arm-support-source.glb','2ceaf152c27243c99b2c79da3c5115cb')]:
 raw=(src/(item+'-raw.glb')).read_bytes();jl=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+jl]);blob=raw[28+jl:];views=doc['bufferViews'];replacements={};texreport=[]
 role={}
 for mat in doc['materials']:
  for k,v in mat.get('pbrMetallicRoughness',{}).items():
   if isinstance(v,dict) and 'index'in v:role[doc['textures'][v['index']]['source']]='base' if k=='baseColorTexture' else 'orm'
  if 'normalTexture' in mat:role[doc['textures'][mat['normalTexture']['index']]['source']]='normal'
 for ix,img in enumerate(doc['images']):
  bv=views[img['bufferView']];start=bv.get('byteOffset',0);data=blob[start:start+bv['byteLength']];im=Image.open(io.BytesIO(data));channel=role.get(ix,'other');oldsize=im.size
  maxdim=1024 if item=='roman_chest' and channel in ['base','normal'] else 512
  im.thumbnail((maxdim,maxdim),Image.Resampling.LANCZOS)
  if channel=='normal':
   n=np.asarray(im.convert('RGB')).astype(np.float32)/127.5-1;length=np.linalg.norm(n,axis=2,keepdims=True);n=n/np.maximum(length,1e-8);im=Image.fromarray(np.clip((n+1)*127.5,0,255).astype('uint8'),'RGB')
  if im.mode=='RGBA' and im.getchannel('A').getextrema()==(255,255):im=im.convert('RGB')
  out=io.BytesIO();im.save(out,format='WEBP',quality=90 if channel=='base' else 97,method=6,lossless=False);data=out.getvalue();replacements[img['bufferView']]=data;img['mimeType']='image/webp'
  texreport.append({'role':channel,'sourceDimensions':oldsize,'dimensions':im.size,'bytes':len(data),'normalVectorsRenormalized':channel=='normal','encoding':'WebP lossy','quality':90 if channel=='base' else 97})
 for tex in doc['textures']:
  if 'source'in tex:tex.setdefault('extensions',{})['EXT_texture_webp']={'source':tex.pop('source')}
 for key in ['extensionsUsed','extensionsRequired']:
  doc[key]=list(dict.fromkeys(doc.get(key,[])+['EXT_texture_webp']))
 packed=bytearray()
 for i,v in enumerate(views):
  packed.extend(b'\0'*(-len(packed)%4));start=v.get('byteOffset',0);data=replacements.get(i,blob[start:start+v['byteLength']]);v['byteOffset']=len(packed);v['byteLength']=len(data);packed.extend(data)
 packed.extend(b'\0'*(-len(packed)%4));doc['buffers'][0]['byteLength']=len(packed)
 j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 data=struct.pack('<III',0x46546c67,2,28+len(j)+len(packed))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(packed),0x004e4942)+packed
 (dst/(item+'.glb')).write_bytes(data);originalbytes=(sources/original).read_bytes()
 originaljsonlen=struct.unpack_from('<I',originalbytes,12)[0];originaldoc=json.loads(originalbytes[20:20+originaljsonlen]);sourceTriangles=sum(originaldoc['accessors'][p['indices']]['count']//3 for m in originaldoc['meshes'] for p in m['primitives'])
 tris=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']);acc=next(p for m in doc['meshes'] for p in m['primitives']);pos=doc['accessors'][acc['attributes']['POSITION']]
 reports.append({'id':item,'sourceUid':uid,'sourceBytes':len(originalbytes),'sourceSha256':hashlib.sha256(originalbytes).hexdigest(),'sourceTriangles':sourceTriangles,'outputBytes':len(data),'outputSha256':hashlib.sha256(data).hexdigest(),'outputTriangles':tris,'outputMeshes':len(doc['meshes']),'materials':len(doc['materials']),'images':texreport,'meshName':doc['meshes'][0]['name'],'positionBounds':{'min':pos['min'],'max':pos['max']},'geometryDecimated':False,'uvsPreserved':True,'sourceCustomNormalsTransformed':True,'rigRequired':False})
(dst/'item-build-report.json').write_text(json.dumps({'version':301,'items':reports},indent=2)+'\n');print(json.dumps(reports))
