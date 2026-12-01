"""Inspect legally downloaded GLBs before assigning anatomy/animation mappings."""
import argparse
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'animals-v298'))
from glb import Model, mesh_points, np

p = argparse.ArgumentParser()
p.add_argument('models', type=Path, nargs='+')
a = p.parse_args()
for filename in a.models:
    m = Model(filename)
    points = mesh_points(m, m.world)
    print(json.dumps({'file': str(filename), 'bytes': filename.stat().st_size,
      'bounds': [points.min(0).tolist(), points.max(0).tolist()],
      'clips': [{'name': name, 'duration': m.duration(name),
                 'tracks': len(clip['channels'])} for name, clip in m.clips.items()],
      'nodes': [{'i': i, 'parent': m.parents.get(i), 'name': n.get('name'),
                 'position': m.world[i,:3,3].round(6).tolist(), 'mesh': n.get('mesh')}
                for i,n in enumerate(m.nodes)]}, ensure_ascii=False, indent=2))
