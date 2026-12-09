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
- Cloudflare: the immutable GLB is mirrored in the existing `colosseumludus` R2
  bucket. `releases/v320.json` records the actual delivered revision and service
  verification after publication. Existing bucket origins are preserved.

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
