# Medusa armor set — V321

Four original procedural armor assets created for Colosseum & Magnus from the user-supplied helmet reference and approved set concept. The set contains helmet, cuirass, arm guard and paired greaves. Weapons and shields are not part of this set.

The helmet uses the 9,530-triangle production LOD, with opaque purple/burgundy horsehair and one embedded 1024 × 512 color texture. Cuirass and limb pieces use three shared material colors without external textures. All four inventory icons are rendered from the shipped meshes.

Authored in Blender 4.3.2, metres; glTF +Y up, +Z forward. The helmet origin is the canonical naked-head center, the cuirass is authored in the V320 neutral Spine2 frame. Manica nodes `upper` and `fore` have 0.25 m local spans; the single worn `greave` has 0.46 m local span and the linked pair is for inventory/drop display. Runtime fitting captures the neutral body shape and keeps skeletal movement.

The original helmet image is a visual reference supplied by the user, not an independently licensed third-party 3D mesh. Original source scripts are in `tools/medusa-v321/source/`. Geometry ownership/licensing of the existing game body remains as documented in `tools/gladiator-v320/`; no body geometry is distributed in these armor GLBs.

See `manifest.json` for exact bytes, hashes and instantiated scene triangle counts. No gameplay set bonus or hand-slot equipment is introduced.
