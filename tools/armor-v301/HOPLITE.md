# Hoplite source build

Run `prepare_hoplite.py` with Blender 4.3.2 and the official Casey DeDore source GLB. The script pins the audited source SHA, preserves the full authored human, removes its props/environment, reduces it to 9,997 triangles, fits a 35-joint skin, preserves the authored bind pose and caps textures at 1024 px. It writes an unapproved report until the resulting hash has passed runtime and visual checks.

```bash
blender -b --threads 4 --python-exit-code 1 \
  --python tools/armor-v301/prepare_hoplite.py -- \
  --input /path/to/hoplite-source.glb \
  --output assets/armor-v301/hoplite_story.glb \
  --report assets/armor-v301/hoplite-story-report.json
node --test tests/hoplite-rig-v301.cjs
```

An optional `--blend /path/to/review.blend` saves the complete reproducible result for review. The source download itself is not committed; source/author/license/hash and modification details are recorded in the shipped report and [Story asset notes](../../docs/story-enemy-v301.md).

The compatible runtime creation call is:

```js
ImportedGladiator.create(id, 'hoplomachus', scene, 'hoplite');
```

The final argument is required: it enables the swing-only arm stabilizer used by this skin. Dominant arm/hand weights prevent linear-skin collapse in the source's deeply bent bind pose. Do not substitute a different key or broaden the existing arena enemy roster. A future Story loader must use the separate Story registry and provide its own explicitly designed encounter. Story is currently absent; `campaignAvailable:false` remains intentional.
