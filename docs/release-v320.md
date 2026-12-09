# V320 — individual gladiator appearance and names

The courtyard gladiator detail opens a four-tab appearance editor. Each owned
gladiator keeps an independent name, body, face, skin, hair, facial-hair and brow
selection. Cancel discards the draft; failed saves retain it. The save response is
authoritative and optimistic revisions prevent one editor overwriting another.

The new `gladiator-male-muscle-v320.glb` uses the actual Male Muscle proxy topology,
fitted to the adult MakeHuman base and transferred to the existing Mixamo rig.
It includes a short linen wrap, ten hair meshes plus the bald option, five facial
hair meshes plus clean-shaven, seven brows, and body/facial morphs. Hair and beard
colors are independent. Source, licence, build script and hashes are in
`tools/gladiator-v320/`; helmet-source evidence remains in `docs/helmet-fit/`.

Cosmetics travel with the gladiator row to courtyard, preparation, arena,
multiplayer, ranked lineup and caravan presentation. Equipment remains a separate
loadout. Cosmetic values are never used as combat-stat inputs. Changing a body
rebuilds its neutral visual fit while retaining the actor/root identity.

## Delivery components

- GitHub: versioned runtime/editor files, source asset, reproducible build evidence,
  integration tests and the existing required-check/Pages gate.
- Supabase: `gladiator_appearance_v320` adds appearance/revision columns, an
  authenticated owner-only atomic rename/save RPC and the ranked cosmetic
  projection. Existing combat snapshots stay immutable.
- Cloudflare: delivery requires mirroring the immutable GLB and native LOD in the
  existing `colosseumludus` R2 bucket. `releases/v320.json` will record the actual
  delivered revision and service verification. Existing origins are preserved.

The three caravan Edge Function source copies contain the same cosmetic snapshot
fields for repository parity. Those fields do not affect server simulation; the
existing deployed functions already carry full gladiator rows in their snapshots.

## Verification

The equipment workflow has a dedicated V320 group running appearance normalization,
editor transaction, profile bridge, ownership/RLS SQL, projection, real-rig and
helmet checks, plus real Chromium and WebKit preview/editor flows. Browser fixtures
use a local save adapter and block external traffic. Screenshots cover phone
landscape, phone portrait and desktop. They are fixture evidence, not a live user
account or physical iPhone performance measurement.

Use the workflow result and R2 release record to determine publication status;
the presence of this document or a preparation branch does not prove a live release.

## Service checkpoint

The Supabase migration is applied as `20261209144517_gladiator_appearance_v320`.
Its 10,498-byte SQL SHA256 is
`3ed1c1403460cc7e2717b796fbcbca2e9646c575a12400a591f8e1ca93e6a9ac`.
The stored live migration and local file match; owner checks, authenticated/anonymous
privileges and ranked projection were verified without modifying player records.

Cloudflare R2 is **pending**: the existing OAuth connection grants
`workers-r2-bucket-item.read` but no object-write scope. A bounded object PUT was
rejected with HTTP 403 / code 10000. Neither the final GLB nor staging objects were
created, and CORS is unchanged. The dashboard fallback requires sign-in. The
ChatGPT app permission already allows actions; that does not add Cloudflare OAuth
write scopes. Publish the same frozen GLB, native naval LOD indices and `releases/v320.json` once an authorized
write route is available.

The exact new GLB is already available at the pinned GitHub asset commit
`059e024dd3352504ab986696a61938c61c5f027c` and registered with its full SHA256 in all
loaders. Pull request #142 carries the implementation through the existing gate.

Native crowded-scene body LOD uses index-only 13,980 / 7,960 triangle levels;
original skin weights, UVs, normals and all morph attributes remain shared. The
player and selected nearby opponents keep full detail. Native contact regressions
cover all seven classes, four frame rates, shield/net/Scissor/dual/Sica behavior
and both appearance extremes without changing contact thresholds.

## Publication gate follow-up

The V217 comparison now injects its tracking loader into a local function scope,
so it cannot replace the page loader and recursively call itself. Its original
seven-class pose, texture, bone, grip and pixel limits are unchanged.

Native eyes and flat eyebrows keep their color passes while the head supplies
their shadow silhouette. The shadow scheduler preserves that choice after gear
updates and appearance rebuilds. The caravan hood's eleven rigid pieces are
batched by their two existing materials, preserving their transformed geometry,
UVs and head attachment. The original full-scene performance budgets still apply.
