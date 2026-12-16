"""Preserve the reviewed LOD1 helmet geometry/pivot while toning its hair material.
Run after build_helmet.py:
python prepare_helmet_v321.py Medusa-Migferi-LOD1.glb medusa_helmet.glb
Only a glTF material multiplier changes; the binary geometry/texture chunk is copied exactly.
"""
import argparse,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');a=p.parse_args()
b=Path(a.source).read_bytes();assert struct.unpack_from('<II',b)==(0x46546c67,2)
n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
d=json.loads(b[20:20+n]);tail=b[20+n:];found=0
for mat in d.get('materials',[]):
 if 'Horsehair' in mat.get('name',''):
  mat['pbrMetallicRoughness']['baseColorFactor']=[.45,.35,.50,1];found+=1
assert found==1
j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4)
Path(a.output).write_bytes(struct.pack('<III',0x46546c67,2,20+len(j)+len(tail))+struct.pack('<II',len(j),0x4e4f534a)+j+tail)
