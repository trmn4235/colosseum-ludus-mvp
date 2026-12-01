# V301 armor source credits

All four source GLBs were obtained through Sketchfab's normal signed-in download interface on 1 December 2026. The source listings license the models under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Their creators do not endorse this game. Source and output hashes, sizes and measured geometry are retained in the reports in this directory.

| Use | Source model | Creator | License |
| --- | --- | --- | --- |
| Existing gate guard Marcus's outfit | [Roman Centurion Armor](https://sketchfab.com/3d-models/roman-centurion-armor-d0c6de99f16c49f386a9f8d7c3120dec) | Tactical_Beard | CC BY 4.0 |
| `roman_chest` inventory item | [Roman armor](https://sketchfab.com/3d-models/roman-armor-b1775128255145479b5571f8d584b04a) | Martin Beauchamp | CC BY 4.0 |
| Prepared Story enemy `story_hoplite` | [Hoplite Warrior](https://sketchfab.com/3d-models/hoplite-warrior-62d5291dd0454cb28a29a37056a59013) | Casey DeDore | CC BY 4.0 |
| `manica_support` inventory item | [Leather Arm Guard with Support](https://sketchfab.com/3d-models/leather-arm-guard-with-support-2ceaf152c27243c99b2c79da3c5115cb) | Multipainkiller Studio | CC BY 4.0 |

## Adaptations

- Centurion: simplified from 13,866 to 6,067 triangles, fitted to Marcus's existing 190 cm standing body, and joined into one static mesh/material. Color texture resized to 1024px; normal and roughness to 512px. Existing Marcus face, beard and brows retained; profile portrait rendered from the actual fitted model.
- Roman chest: original 496 triangles and UVs retained, centered and scaled, with textures reduced from 4096px to 1024/512px. The worn variant conforms to the captured torso rest surface and shares its skeleton; the inventory and dropped mesh keep the source shape and motif. Icon rendered from the actual prepared model.
- Leather support guard: original 992 triangles and UVs retained, centered and scaled to the right forearm, textures reduced from 2048px to 512px. Original reinforced leather/metal design retained. Icon rendered from the actual prepared model.
- Hoplite: source scene stripped of its display scenery and separate held equipment; character geometry simplified, textures resized, and a new compatible skin prepared from the source's frozen pose. Detailed final rig validation and measured output are recorded in `hoplite-story-report.json`. The Story campaign is a separate pending feature.

Centurion is a military-themed set, Hoplite is Greek-inspired, and the standalone items are artist interpretations. They are not presented as museum-verified reconstructions of a particular Roman gladiator class.

The user excluded **Bronze Breastplate by watsonben768** (selection 2); it was not acquired or included.
