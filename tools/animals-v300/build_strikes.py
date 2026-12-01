"""Export actual head/jaw-marker paths from the optimized arena skeletons."""
import argparse
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'animals-v298'))
from glb import Model, np

# Names, contact intervals, weighted anatomical markers, radius, AI range,
# damage, root lunge and target region. Marker paths are sampled at 36 Hz.
STRIKES={
 'rhino':{
  'horn':('Boynuz savuruşu',(.27,.46),[(34,1)],.34,2.30,43,.25,'chest'),
  'charge':('Çift boynuz darbesi',(.31,1.19),[(34,1)],.34,2.65,48,.65,'chest')},
 'hyena':{
  'bite':('Atılarak ısırık',(.46,.66),[(33,1)],.24,1.45,29,.70,'legs')},
 'crocodile':{
  'bite':('Çene kapanı',(.33,.62),[(40,.5),(45,.5)],.23,2.05,33,.30,'legs'),
  'stomp':('Başla bastırma',(.75,.84),[(45,1)],.25,1.85,28,.26,'legs')}
}

def build(models):
 result={}
 for animal,entries in STRIKES.items():
  m=Model(models/(animal+'.glb'));result[animal]={}
  # The hyena jaw joint sits behind its front teeth. Bind a fixed contact point
  # inside the muzzle in jaw-local space, so it follows authored jaw rotation.
  offset=None
  if animal=='hyena':
   idle=m.worlds(m.pose(m.tracks('bite',[0]),0))
   offset=np.linalg.inv(idle[33])@np.array([0,.38,.72,1])
  for key,(name,window,markers,radius,reach,damage,lunge,region) in entries.items():
   start,end=window
   times=np.linspace(start,end,max(3,round((end-start)*36)+1))
   tracks=m.tracks(key,times);samples=[]
   for i in range(len(times)):
    world=m.worlds(m.pose(tracks,i))
    marker=(world[33]@offset)[:3] if offset is not None else sum(world[b,:3,3]*w for b,w in markers)
    samples.append(marker)
   result[animal][key]=dict(name=name,start=start,end=end,duration=round(m.duration(key),5),
       samples=np.round(samples,4).tolist(),radius=radius,reach=reach,damage=damage,lunge=lunge,region=region)
 return result

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('models',type=Path);args=p.parse_args()
 result=build(args.models)
 (args.models/'strikes.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 (args.models/'strikes.js').write_text('/* Sampled from the shipped V300 skeletons; see tools/animals-v300/build_strikes.py. */\n'
     'globalThis.ArenaAnimalStrikesV300='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n'
     'Object.assign(globalThis.ArenaAnimalStrikesV298||={},globalThis.ArenaAnimalStrikesV300);\n')
