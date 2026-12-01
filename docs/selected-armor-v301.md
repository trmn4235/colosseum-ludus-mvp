# V301 — selected armor integration

The approved selection adds two craftable player items and dresses the existing gate guard Marcus. Selection 2 (Bronze Breastplate) is excluded. Hoplite is prepared solely for the planned Story campaign; there is no Story encounter entry in the current game.

| Selection | Delivered asset | Triangles | GLB bytes | Runtime use |
| --- | --- | ---: | ---: | --- |
| 1. Roman Centurion Armor | `centurion_guard.glb` | 6,067 (source 13,866) | 1,056,940 | Marcus only; static cached outfit |
| 3. Roman armor | `roman_chest.glb` | 496 (unchanged) | 378,840 | Chest item `roman_chest`, SKU `roman-chest` |
| 4. Hoplite Warrior | `hoplite_story.glb` | 9,997 (source scene 59,194) | 1,607,620 | Prepared Story enemy; no encounter assigned |
| 5. Leather Arm Guard with Support | `manica_support.glb` | 992 (unchanged) | 206,272 | Right forearm item `manica_support`, SKU `manica-support` |

## Items

Both identities are registered in artwork, crafting, shared equipment rendering, inventory names, combat names and authoritative catalog/recipes. Each uses its existing equipment kind's stats, enhancement rules, sapphires and four distinct emerald sockets. No player inventory, gems, currency, learned papyri or item balances are rewritten. Chest materials match the existing plate recipe; reinforced leather materials match the existing leather manica recipe.

The Roman breastplate keeps the selected source motif. The worn mesh is narrowed to the real torso and pushed outside the captured skin surface with 18 mm clearance, then transfers the torso skin weights. The rigid inventory/drop mesh remains unchanged. Fitted geometry is shared across characters while skeletons remain independent. The bracer uses a single named `fore` mesh on the right forearm; it does not add shoulder or upper-arm geometry. Both assets use the common model-delivery helper, including its R2 recovery route, and load only when needed. The GLB catalog path retains a direct-fetch fallback when that helper is unavailable.

Actual-model icons preserve exact model identity and existing top-right enhancement badges. `tools/armor-v301/ITEMS.md` documents the source optimization, texture handling and reproducible icon/worn rendering commands.

## Guard

Centurion is fitted to Marcus's existing 190 cm standing body. The outfit is one static mesh/material, without an added active skeleton or animation. Existing face, beard, brows, position, name and role are retained. The old tunic, sandals and crop hair are hidden only after the outfit loads successfully; a failed download keeps the existing dressed guard. The other five workers do not load this armor.

The 300×400 guard portrait is rendered from the actual dressed model and has a new cache key. Staff UI and approved NPC conversation dimensions remain unchanged. Preparation, measurements and render evidence are in `centurion-guard-report.json`.

## Story boundary

The source Hoplite is a frozen pose without a rig. Its scenery and separate source-held props are removed, geometry/textures optimized and a compatible character skin prepared. `story-enemies-v301.js` is a dormant Story-only asset registry; it adds no requests or encounters to normal arena, ranked, naval, pit, caravan or animal practice. `campaignAvailable` and `encounterAssigned` remain false. The prepared asset's final rig/visual readiness is recorded separately in `hoplite-story-report.json` and the registry. A future concrete Story chapter must consume that registry and assign its encounter; this release does not create a campaign.

## Validation and publication

- `tests/selected-armor-v301.cjs`: six actual character renderers, nine motion states, shared geometry, stable forearm mount, torso clearance, loading/recovery routes, item identity and upgrade/socket rules.
- `tests/centurion-guard-v301.cjs`: measured static asset budgets, lazy single download, shared clone buffers, preserved Marcus identity, other-worker isolation and safe clothing fallback.
- `tests/hoplite-rig-v301.cjs`: actual imported character pose/skin checks and Story registry isolation.
- Existing officer, arm, helmet/cache, item identity, staff combat and merge-gate regressions pass locally. Production PGlite validates all recipes, debits, replay protection and legacy state; ranked staff checks pass 181 assertions/calls.
- Exact runtime geometry is exported and rendered in Blender for visual inspection. Local Chromium is unavailable; browser/WebKit suites run in GitHub CI. These checks do not establish physical iPhone frame rate.
- Migration `20261201062557_selected_armor_v301.sql` was applied and catalog/production/legacy recipe rows read back. It extends the existing ranked right-arm papyrus allowlist only. The matching caravan defense Edge Function was deployed as version 8, preserving its previous authentication configuration and all other deployed files; the changed file was read back byte-for-byte.
- Optimized GLBs are tracked for Pages and mirrored to the existing R2 bucket. Authenticated R2 GETs verify exact bytes and SHA-256. The executor's public R2 request receives Cloudflare 403/1010, so it is not recorded as a successful browser-origin fetch.

Source creators, CC BY 4.0 links and adaptations are in `assets/armor-v301/CREDITS.md` and the game's existing `asset-credits-v21.txt`. The source manifest contains final per-asset measurements and readiness, not estimates.
