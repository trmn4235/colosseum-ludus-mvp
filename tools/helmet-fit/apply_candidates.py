"""Apply documented static fit candidates to exported world-space geometry.
Usage: python tools/helmet-fit/apply_candidates.py geometry.json candidates.json output.json
This never changes production helmet assets or character loadouts.
"""
import sys,json
from pathlib import Path

def smoothstep(low, high, value):
 t=max(0.0,min(1.0,(value-low)/(high-low)))
 return t*t*(3.0-2.0*t)

def apply(data,cfg):
 mapping={p['id']:p for p in cfg['profiles']}
 for row in data['rows']:
  p=mapping[row['id']];center=row['headCenter'];scale=p['additional_scale'];offset=p['offset_m']
  for mesh in row['meshes']:
   values=mesh['positions'];values=[(v-center[i%3])*scale[i%3]+center[i%3]+offset[i%3] for i,v in enumerate(values)]
   # Feather a local forward clearance into the lower face. This does not
   # enlarge the crown/ornaments or move the eye slit, and adds no vertices.
   for deform in p.get('local_deformations',[]):
    if deform['type'] not in ('lower_face_clearance','rear_neck_clearance'):raise ValueError('Unknown deformation')
    for i in range(0,len(values),3):
     y=values[i+1]-center[1];z=values[i+2]-center[2]
     low=1-smoothstep(*deform['height_fade_m'],y)
     if deform['type']=='lower_face_clearance':
      values[i+2]+=deform['forward_m']*low*smoothstep(*deform['front_fade_m'],z)
     else:
      values[i+1]+=deform['up_m']*low*(1-smoothstep(*deform['rear_fade_m'],z))
   mesh['positions']=values
  row['candidate_profile']=p
 data['scope']=cfg['scope']
 return data

if __name__=='__main__':
 source,profiles,out=map(Path,sys.argv[1:])
 out.write_text(json.dumps(apply(json.loads(source.read_text()),json.loads(profiles.read_text())))+'\n')
