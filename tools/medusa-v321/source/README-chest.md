# Medusa chest source

Original procedural Blender geometry. User concept supplied in this task; no downloaded source armor geometry. Full shell with front, back, open neck and arm holes, separately editable shoulder bridges, same-set Medusa relief and snakes, side fastenings and inner lining.

## Rebuild

From the repository root, with Blender 4.3.2 and Node:

```sh
node tools/medusa-v321/source/export_torso.cjs . null /tmp/torso-reference-check.json
blender -b --threads 6 --python tools/medusa-v321/source/build_chest.py -- /tmp/medusa-chest-output
python3 -c "from PIL import Image; Image.open('/tmp/medusa-chest-output/medusa_chest_icon.png').convert('RGBA').save('/tmp/medusa-chest-output/medusa_chest.webp',quality=87,method=6)"
```

The checked-in torso-reference.json preserves the exact V320 default neutral reference used to author this shell. A freshly exported reference can be compared with it. To intentionally retarget another body, replace that reference only after inspection; build_chest.py reads it next to the script. helmet_ornaments.py is shared with the helmet source. No denoiser is required.

## Coordinate contract

Authored in metres in the neutral Spine2-centred world-axis frame. GLB +Y up, +Z front; Blender +Z up, -Y front. Spine2 world position during source sampling: [-0.0012091409080598671, 1.5380555784832495, -0.06433755801021951]. Do not recenter or normalize the model bounding box. Default group position is [0,0,0]. Runtime body-shape and height adaptation belongs to the equipment fitting layer.

The source samples the outside of the actual default body, leaves approximately 12 mm radial gap and adds 3.2 mm wall thickness. Upper shoulder bridges are raised over the measured skin. Default neutral torso triangle crossings were zero in the final GLB; this is not an animation or all-variants guarantee. Broad/stocky bodies require runtime fitting. Source .blend is saved before final geometry reduction; exported GLB is budgeted separately.

## Outputs

medusa_chest.glb; medusa_chest.blend; medusa_chest_icon.png; preview/front/back PNGs; stats.json. Exported source asset: 6,867 triangles, 3 materials, 286,624 bytes before transport; 320 px WebP icon: 10,802 bytes. None of these commands publishes the game.

## Static clearance audit

```sh
blender -b --threads 4 --python tools/medusa-v321/source/audit_chest.py -- /tmp/medusa-chest-output/medusa_chest.glb tools/medusa-v321/source/torso-reference.json /tmp/chest-clearance.json
```

This exact segment/triangle crossing audit uses the authored neutral torso triangles, excluding grazing and coplanar contacts. It does not replace posed runtime inspection. For a cosmetic body variant, export a corresponding reference and pass its path to the same command. An optional final radial factor expands X and Z about local glTF Z=0.075 m without moving Y. Runtime also applies the character height ratio.
