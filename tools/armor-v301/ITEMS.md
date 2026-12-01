# Selected item preparation

These scripts prepare the downloaded Roman armor (`b1775128255145479b5571f8d584b04a`) and Leather Arm Guard with Support (`2ceaf152c27243c99b2c79da3c5115cb`). Source identification and license attribution are in `assets/armor-v301/CREDITS.md` and `source-manifest.json`.

| Item | Source bytes | Shipped bytes | Triangles | Centered dimensions (x, y, z) |
|---|---:|---:|---:|---|
| `roman_chest` | 18,287,304 | 378,840 | 496 | 0.620, 0.605, 0.280 |
| `manica_support` | 12,886,116 | 206,272 | 992 | 0.180, 0.250, 0.180 |

Both retain the selected source topology, UVs and material appearance. No decimation or invented replacement artwork is used. Vertex positions and custom normals are transformed into the game's orientation. The chest faces +Z. The arm mesh is named `fore`, has its long axis on Y and its larger elbow end at +Y, and has all transforms baked into geometry. Runtime fitting binds the chest to the body and mounts the forearm on the existing right-arm bones.

The chest base and normal maps are 1024 px; its metallic/roughness map is 512 px. The arm's maps are 512 px. Normal vectors are renormalized after resizing. The GLBs use `EXT_texture_webp`, already supported by the game's loader. Source alpha is retained.

Run from the repository root, with Blender 4.3 and Python with Pillow and NumPy. `SOURCE` contains `roman-armor-source.glb` and `arm-support-source.glb`; `WORK` is temporary output:

```sh
blender -b --factory-startup --python-exit-code 1 --python tools/armor-v301/prepare_items.py -- "$SOURCE" "$WORK"
python tools/armor-v301/pack_item_textures.py "$WORK" assets/armor-v301 "$SOURCE"
blender -b --factory-startup --python-exit-code 1 --python tools/armor-v301/render_items.py -- assets/armor-v301 "$WORK/icons"
python tools/armor-v301/pack_item_icons.py "$WORK/icons" assets/armor-v301 assets/items-v301
```

Inventory icons are 320 px transparent WebPs rendered from the final shipped GLBs in Blender Cycles, matching the existing transparent item-art convention. They are 29,046 and 15,560 bytes. Model and icon reports include SHA-256 hashes, texture dimensions, measured bounds and byte sizes.

The final GLBs round-trip through Blender, load their WebP textures and render correctly. Accessor values are finite; normal vector lengths remain approximately 1. The exported nodes have identity transforms. The exact posed runtime geometry can be inspected using `render_worn_items.py`, whose input is a JSON dump of world-space positions, UVs, triangle indices and material names from the existing rig. This validates fit separately from the source-item render; it is not a browser or GPU performance test.

```sh
node tools/armor-v301/export_item_fit.cjs idle "$WORK/worn-idle.json"
blender -b --factory-startup --python-exit-code 1 --python tools/armor-v301/render_worn_items.py -- "$WORK/worn-idle.json" "$PWD" "$WORK/worn-idle"
```

The exporter accepts `idle`, `guard` or `attack`. Worn fitting uses the existing chest offset (-0.010, -0.078, 0.039), narrows this front breastplate to 0.54 m, and conforms its vertices to the captured torso front with 18 mm clearance. Unsupported lower edges are brought onto the torso silhouette using a torso-only ray mesh, so the plate does not project onto arm geometry. The lower panel transfers a consistent torso blend at each height; shoulder tips retain flexible skinning. This fixes the source shell's sternum intersection and side overhang while retaining the rigid inventory/drop asset. Both source/output vertex counts match (293 chest, 662 forearm); maximum UV difference after round-trip is below 3e-8.

Final visual review covered the exact runtime idle pose from the front and right side, plus guard and mid-attack poses from three quarters. The revised chest covers the torso without the original visible penetration or side flare. The arm guard and its straps remain centered around the forearm in all three inspected poses. These are offline Blender render checks of runtime-deformed geometry, not browser screenshots.
