# Kuro · Colosseum & Magnus

Original parametric mesh construction for the project's V320 gladiator, using the owner's supplied samurai silhouette and colour reference. Face inlay, raised gold guardian, rear neck lames, buckles and bindings are original interpretations. No reference photograph, third-party character or texture is bundled. The four icons are orthographic renders of the individual meshes.

## Rebuild from the repository root

    mkdir -p out
    node tools/kuro-v322/export_torso.cjs "$PWD" '{}' out/torso-reference.json
    blender -b --factory-startup --python-exit-code 3 -P tools/kuro-v322/forge.py -- "$PWD/out"

Use Blender 4.3.2. Copy the GLBs and manifest from out. Convert icons to 320 px WebP with quality 91. The manifest counts every instance in the original GLB. The runtime reuses both arm components and mirrors the thigh and foot models. All surfaces use embedded PBR factors and geometric detail. Texture image memory for the four meshes is zero. No private rig is added.

    node --test tests/kuro-runtime-v322.cjs tests/kuro-set-v322.cjs
