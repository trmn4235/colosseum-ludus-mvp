"""Package the reviewed, actual-model portrait. Run after prepare_guard.py.

python tools/armor-v301/package_guard.py /path/to/assets-v301-source --reviewed
The flag records human/model visual review; omit it for an unreviewed build.
"""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
p=argparse.ArgumentParser();p.add_argument('render_dir',type=Path);p.add_argument('--reviewed',action='store_true');a=p.parse_args()
source=a.render_dir/'guard-portrait.png';portrait=ROOT/'assets/staff-v288/guard.webp'
im=Image.open(source).convert('RGB').resize((300,400),Image.Resampling.LANCZOS)
im.save(portrait,'WEBP',quality=90,method=6)
report_path=ROOT/'assets/armor-v301/centurion-guard-report.json';report=json.loads(report_path.read_text())
report.update({'visualVerified':a.reviewed,'portrait':{'path':'assets/staff-v288/guard.webp','width':300,'height':400,'bytes':portrait.stat().st_size,'sha256':hashlib.sha256(portrait.read_bytes()).hexdigest(),'source':'actual fitted Marcus runtime geometry, original face materials, Cycles CPU render'},'reviewEvidence':['guard-fit.png: full body, front three-quarter view, 700x900','guard-portrait.png: head and torso, 600x800, downsampled to 300x400'],'reviewNotes':['190cm runtime body and existing face/beard/brows retained','cuffs centered on resting forearms','sandals centered on feet; toes intentionally exposed','tunic, sandals and crop hair replaced only when armor loads successfully','portrait() respects guard role portrait URL; staff UI size and layout unchanged'],'reproduce':['node tools/armor-v301/export_guard_fit.cjs /path/to/assets-v301-source/guard-pose.json','blender -b -t 8 --python tools/armor-v301/prepare_guard.py -- /path/to/assets-v301-source/centurion-source.glb','python tools/armor-v301/package_guard.py /path/to/assets-v301-source --reviewed']})
report_path.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'portraitBytes':portrait.stat().st_size,'visualVerified':a.reviewed}))
