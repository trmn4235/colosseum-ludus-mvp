# Hoplite prepared for Story — V301

The approved **Hoplite Warrior** by **Casey DeDore** is prepared as a separate Story enemy asset. `story-enemies-v301.js` is a data registry; it does not add Hoplite to the Colosseum's solo20/4x5 enemy pools, Ranked, naval combat, or the pit. No campaign encounter, mission sequence, reward or drop table has been invented.

The repository still has no playable Story campaign entry. `campaignAvailable:false` and `encounterAssigned:false` deliberately record this. Asset readiness means that the shipped mesh and rig passed the checks below; it does not mean that Story is implemented or that the enemy already spawns in a live encounter.

## Source and changes

- Source: [Hoplite Warrior](https://sketchfab.com/3d-models/hoplite-warrior-62d5291dd0454cb28a29a37056a59013), [Casey DeDore](https://sketchfab.com/caseydedore).
- License: [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- Original official GLB: 68,194,560 bytes, 59,194 scene triangles; no skin or animations. Source SHA-256 is pinned by the rebuild script and asset report.
- Removed the authored sword, spear, shield, pedestal, rain and background. The full human, eyes, eyelashes, cuirass, helmet, tunic, greaves and sandals remain.
- Retained human before reduction: 45,936 triangles. Shipped human: **9,997 triangles**, four textured mesh primitives, 35 joints, at most four normalized influences per vertex.
- Textures are capped at 1024 px. JPEG quality 88 is used for opaque maps; alpha textures remain PNG. No required texture/compression extension is needed.
- A fitted anatomical rig uses the source's original posed bind geometry. The frozen arms require dominant arm/hand weights and the existing swing-only arm stabilization. This preserves volume and avoids the collapsed elbow/wrist seen with broad linear blends. Joint transitions and the original closed hands remain a low-poly visual tradeoff.
- Helmet/chest/greave/shoe components use rigid anatomical assignments. Cloth receives body-surface weights. The skin does not depend on source props.

## Runtime boundary

A future Story entry can request the definition explicitly:

```js
const enemy = StoryEnemyAssetsV301.get('hoplite', {
  mode: 'story', singlePlayer: true
});
// After the future Story loader has loaded enemy.file:
const model = ImportedGladiator.create(id, 'hoplomachus', scene, 'hoplite');
```

Only an explicit single-player Story context returns a ready definition. The registry has no fetch, arena hook, player-data mutation or spawn side effect. The future encounter implementation must load `enemy.file`, then pass its cloned template and the key `hoplite` to the existing `ImportedGladiator.create` path so the compatible arm stabilization runs. The runtime continues to provide actual inventory weapons and shield; authored handheld props were removed to avoid duplicates.

`arena.html` changes only the existing Aegis stabilization condition to also recognize `hoplite`. No new enemy is inserted into existing rosters.

## Rebuild and verification

```bash
blender -b --threads 4 --python-exit-code 1 \
  --python tools/armor-v301/prepare_hoplite.py -- \
  --input /path/to/hoplite-source.glb \
  --output assets/armor-v301/hoplite_story.glb \
  --report assets/armor-v301/hoplite-story-report.json
node --test tests/hoplite-rig-v301.cjs
```

The rebuild emits `ready:false` until the new output has been tested and visually reviewed. Do not copy a previous readiness result to a changed output hash.

The shipped release report records the measured output hash and approval. The actual `ImportedGladiator` runtime is exercised in idle, walk, run, sword, spear, block, hurt, roll and death poses. Motion tests cover 48 scenarios / 6,000 frames at 30 and 60 FPS with eight headings and three weapon classes. Skin-weight, bounded-geometry, palm/foot/cadence and arm-stabilization regressions run directly against the shipped asset.

The visual proof in `docs/qa-v301/hoplite-runtime-poses.png` was rendered in Blender from the **actual runtime's skinned vertex positions**, not from a separately authored animation. No working Chromium binary was available in this environment, so GPU/browser rendering and a future live Story encounter are still unverified. The nine runtime pose renders and skin deformation were reviewed independently by two agents.
