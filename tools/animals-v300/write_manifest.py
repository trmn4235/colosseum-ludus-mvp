"""Record the licensed source and exact source/output fingerprints."""
import argparse
import hashlib
import json
from pathlib import Path

SOURCES={
 'rhino':('Indian Rhinoceros','indian-rhinoceros-dd9e26696bd84211ae4b09f0d5dfb162'),
 'hyena':('Hyena','hyena-134831b49ca54a1ab8f5bf28441fc2fc'),
 'crocodile':('Crocodile','crocodile-172fe452ff70488191ba92779e5f4c31')
}
def record(path):
 return {'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
 report=json.loads((args.output/'build-report.json').read_text())
 manifest={
  'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
  'creator':'planeta-elefante','creatorUrl':'https://sketchfab.com/planeta-elefante',
  'acquisition':'Downloaded using Sketchfab signed-in normal Download 3D Model interface; GLB format.',
  'modifications':['Height and forward-axis normalization; grounded and horizontally centered origin.',
    'Selected authored skeleton animation clips baked at 24 Hz with in-place locomotion and seam blending.',
    'Embedded base-color textures resized to 1024 px JPEG; geometry and weighted skin retained.',
    'Unused animation tracks, UV sets and zero-weight joint indices removed.',
    'Crocodile slow walk adapted from run; articulated hit and settled side-collapse death authored.',
    'Hyena death retimed to 0.88 s; crocodile bite/stomp retimed to 0.98/0.85 s.',
    'Actual horn/jaw/head marker strike paths sampled at 36 Hz.'],
  'models':{}
 }
 for key,(title,slug) in SOURCES.items():
  manifest['models'][key]={'title':title,'url':'https://sketchfab.com/3d-models/'+slug,
     'source':record(args.sources/(key+'.glb')),'output':record(args.output/(key+'.glb')),**report[key]}
 (args.output/'source-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
