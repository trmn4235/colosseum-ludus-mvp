"""Real-source static fit regression; requires Node and Blender on PATH.

python3 tests/helmet-static-fit.py
Checks both the cropped fixture and the entire neutral Male Muscle OBJ. This
does NOT certify rig motion, facial morphs, hairstyle compatibility or pixels.
"""
import copy
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
IDS = {'gladiator', 'knights', 'winged', 'roman', 'sylvain_helmet', 'viking_helmet', 'steel_helmet'}


class StaticHelmetFit(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix='helmet-static-fit-')
        cls.addClassCleanup(cls.temp.cleanup)
        cls.out = Path(cls.temp.name)
        cls.run_tool('node', 'tools/helmet-fit/export.cjs',
                     'tests/fixtures/male-muscle-head', str(cls.out))
        cls.raw = json.loads((cls.out / 'geometry.json').read_text())
        cls.profiles = json.loads((ROOT / 'tools/helmet-fit/candidates.json').read_text())
        cls.run_tool('python3', 'tools/helmet-fit/apply_candidates.py',
                     str(cls.out / 'geometry.json'), 'tools/helmet-fit/candidates.json',
                     str(cls.out / 'fitted.json'))
        cls.fitted = json.loads((cls.out / 'fitted.json').read_text())

    @classmethod
    def run_tool(cls, *args):
        result = subprocess.run(args, cwd=ROOT, capture_output=True, text=True,
                                env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'}, timeout=90)
        if result.returncode:
            raise AssertionError(result.stdout + result.stderr)

    def test_cropped_head_and_uncropped_neck_clear_all_seven(self):
        for kind, source in [('head', 'tests/fixtures/male-muscle-head/head.glb'),
                             ('body', 'tools/helmet-fit/source/male_muscle_13290.obj')]:
            with self.subTest(source=kind):
                report = self.out / (kind + '.json')
                self.run_tool('blender', '-b', '-t', '4', '-P', 'tools/helmet-fit/intersections.py',
                              '--', source, str(self.out / 'fitted.json'), str(report))
                rows = json.loads(report.read_text())['results']
                self.assertEqual({r['id'] for r in rows}, IDS)
                self.assertEqual({r['id']: r['intersecting_triangle_pairs'] for r in rows},
                                 {key: 0 for key in IDS})

    def test_local_corrections_preserve_eye_region_topology_and_other_helmets(self):
        spec = importlib.util.spec_from_file_location('fit_candidates', ROOT / 'tools/helmet-fit/apply_candidates.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        no_local = copy.deepcopy(self.profiles)
        for profile in no_local['profiles']:
            profile.pop('local_deformations', None)
        previous = module.apply(copy.deepcopy(self.raw), no_local)
        for before, after in zip(previous['rows'], self.fitted['rows']):
            with self.subTest(helmet=after['id']):
                changed = 0
                for old_mesh, new_mesh in zip(before['meshes'], after['meshes']):
                    self.assertEqual(old_mesh['indices'], new_mesh['indices'])
                    self.assertEqual(len(old_mesh['positions']), len(new_mesh['positions']))
                    old, new = old_mesh['positions'], new_mesh['positions']
                    for i in range(0, len(old), 3):
                        a, b = old[i:i+3], new[i:i+3]
                        delta = [b[k]-a[k] for k in range(3)]
                        if after['id'] == 'knights':
                            self.assertEqual(delta[:2], [0, 0])
                            self.assertTrue(0 <= delta[2] <= .012000001)
                        elif after['id'] == 'steel_helmet':
                            self.assertEqual((delta[0], delta[2]), (0, 0))
                            self.assertTrue(0 <= delta[1] <= .010000001)
                        else:
                            self.assertEqual(a, b)
                        # The eye slit, crown and ornaments must stay identical.
                        if a[1] >= before['headCenter'][1] - .025:
                            self.assertEqual(a, b)
                        changed += a != b
                self.assertEqual(changed > 0, after['id'] in ('knights', 'steel_helmet'))


if __name__ == '__main__':
    unittest.main(verbosity=2)
