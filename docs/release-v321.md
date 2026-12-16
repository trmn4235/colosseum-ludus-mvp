# V321 — four-piece Medusa armor set

Adds four independent, obtainable equipment choices: `helmet-medusa`, `chest-medusa`, `manica-medusa`, and `legs-medusa`. Their gold, plum and snake motifs follow the supplied helmet reference. The runtime models and inventory icons are actual mesh assets, not concept-image placeholders. The set has no weapon or shield entry and adds no combat-stat bonus.

The same exact item/model identities flow through production, market, inventory, upgrades, training, courtyard, arena, preparation, multiplayer, ranked and caravan loadouts. Greaves now preserve their selected model through dropped items, pickup and corpse equipment. Default legacy greaves remain the fallback. Learned protection keeps the existing right-arm coverage rule.

Models load on demand and reuse resources. The authored helmet pivot is retained so its crest does not distort head fitting. The cuirass uses its actual V320 Spine2 coordinate frame with close leather shoulder bridges; arms and paired greaves mount to their own bones. New versioned asset URLs and changed loader query revisions invalidate old cached code.

## Delivery

- GitHub: existing PR checks and gated Pages deployment; a preparation branch alone is not a published release.
- Supabase: additive `medusa_armor_set_v321` catalog/recipe migration plus propagation in the three existing caravan Edge Functions. Existing item-kind stats, upgrade rules and player-owned inventory remain unchanged.
- Cloudflare: mirror the eight GLB/WebP files to the existing R2 bucket when object-write permission is available. The current connector rejected the first upload with HTTP 403 / code 10000; no successful Cloudflare delivery is claimed by this document. GitHub Pages serves the shipped assets directly.

## Validation

`tests/medusa-set-v321.cjs` verifies four-slot identity, recipe parity, learned protection and actual shipped mesh/texture/icon budgets. `tests/medusa-runtime-v321.cjs` exercises actual model loading, swaps, independent removal, shared resources, skeletal attachment and dropped-item identity in the existing renderers. The established equipment regressions and full required GitHub gate remain enabled.

Actual set geometry is about 1.2 MB and 26,782 instantiated triangles; exact per-file hashes are in `assets/armor-v321/manifest.json`. CPU fit/motion checks are not a physical iPhone performance measurement. Use the successful workflow and deployment record to determine the final live revision.

## Supabase verified checkpoint

Applied migration `20261216121952_medusa_armor_set_v321` was verified against all four baseline recipes and six protection cases. Three existing functions were deployed and fetched back with exact source parity: `caravan-combat-v126` version 17, `caravan-defense-v230` version 9, and `bot-runner-v233` version 6. Existing authentication settings were preserved. The migration is additive and does not write player inventory.
