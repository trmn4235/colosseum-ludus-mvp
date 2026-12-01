# V301 — selected armor and prepared Story enemy

Marcus now wears the approved Roman Centurion outfit, fitted to his existing body and face with an updated actual-model portrait. The outfit is reduced from 13,866 to 6,067 triangles and from 10,449,020 to 1,056,940 bytes, with one static mesh/material.

Roman armor and Leather Arm Guard with Support are complete craftable items (`roman_chest` and `manica_support`). Their original 496/992 triangles are retained; texture optimization reduces their GLBs to 378,840/206,272 bytes. Actual-model icons, worn torso/forearm fitting, all six character renderers, production recipes, inventory identity, enhancement/stone rules and existing papyrus effects are connected. Bronze Breastplate is excluded.

Hoplite is prepared as a Story-only enemy asset: the 59,194-triangle, 68,194,560-byte source scene is cleaned and reduced to 9,997 triangles/1,607,620 bytes. A compatible 35-bone skin and the existing swing stabilization support the actual runtime motions. The registry has no arena hooks or network side effects. **The Story campaign and encounter assignment are not implemented**; this release prepares the validated enemy for those chapters and does not insert it into unrelated arena modes.

Local validation includes 18 final selected/Officer/arm-fit regressions, item identity/cache/guard checks, authoritative production replay/ownership checks and 181 ranked-staff assertions/calls. Hoplite passes 48 actual motion scenarios/6,000 simulated frames, arm-volume regressions and nine visually reviewed runtime poses. All four source derivatives were visually reviewed from exact runtime geometry. Browser/WebKit coverage is required in the GitHub gate; no physical-phone performance claim is made.

The idempotent SQL migration is applied with catalog/recipe readback. Caravan defense Edge Function version 8 contains the matching one-line right-arm allowlist change; its deployed file was verified. All four GLBs are in Pages source and the existing R2 bucket, with exact authenticated readback hashes in `assets/armor-v301/publication-checks.json`. License attribution is included in the game's existing credits.
