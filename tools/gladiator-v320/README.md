# Male Muscle gladiator asset — V320

`gladiator-male-muscle-v320.glb` uses the actual MakeHuman **Male Muscle 13290** topology, fitted through its official proxy to the existing adult male HM08 anatomy and Mixamo rig. The source prototype OBJ's proportions are not preserved. The output has 13,290 distinct body vertices, 26,576 body triangles and 15,804 exported body vertices after UV seam duplication. It is a new body mesh, with the existing licensed eyes, hair, facial hair, eyebrows and adapted garment reused from `owner-makehuman-v27.glb`.

The frozen artifact is **8,191,884 bytes**, SHA-256 `a1241e07d62782165b9e9645fcac6ddd40a909f1f134535df22f7ef2077627f2`. `build-report.json` records the complete mesh and texture counts. `source/SOURCE.json` records the input provenance, licensing and output identity; `source/face-SOURCE.json` pins the facial targets to a specific upstream commit and records both compressed and decoded hashes.

## Geometry and rig transfer

1. Match every one of the 14,517 exported owner skin vertices to the original HM08 base using its UV coordinates, with the glTF V-coordinate flip and six decimal places. Each match must resolve to exactly one base index. This covers 13,380 unique HM08 base vertices; all 13,150 unique indices required by the Male Muscle proxy are present. Positions, skeletal joints/weights and the four existing body morphs must be identical across duplicated UV seams.
2. Evaluate the official proxy's three source indices, barycentric coefficients, local offsets and axis ruler lengths on the adult HM08 shape. Preserve the original Male Muscle faces and UV layout. Recompute smooth body normals before duplicating vertices at its UV seams.
3. Transfer skeletal weights through those exact proxy coefficients. Accumulate weights per bone, keep the four largest influences and normalize. The largest discarded sum is `0.02927117246`; the mean is `0.00001770229`. Rig weights do not use nearest-surface matching. Retain the existing 52 bones, inverse bind matrices and `mixamorig:` names.
4. Refit the proxy for each bounded body shape. Existing accessory body targets use the same factors. Appearance changes do not define combat statistics or collision dimensions.

The embedded clips are `GladiatorWalk` and `GladiatorIdle`, reused from the owner asset with their names changed. This file does not supply newly authored combat clips. `GladiatorRig`, `GladiatorSkin`, `GladiatorEyes` and `GladiatorWrap` are the exported main node names.

## Appearance contract

All mesh target lists use this order:

| Target | Source and adjustment |
| --- | --- |
| `Thin` | Existing owner target, factor 0.45 |
| `Heavy` | Existing owner target, factor 0.35 |
| `Muscular` | Existing owner target, factor 0.80 |
| `Soft` | Existing owner target, factor 0.45 |
| `JawWide` | Official `chin-width-incr.target` |
| `JawNarrow` | Official `chin-width-decr.target` |
| `NoseLong` | Official `nose-scale-depth-incr.target` |
| `NoseShort` | Official `nose-scale-depth-decr.target` |
| `CheekFull` | Official left and right `cheek-volume-incr.target`, combined |
| `CheekLean` | Official left and right `cheek-volume-decr.target`, combined |

The six facial shapes use independently authored positive/negative target files, not an inverted positive target. Raw HM08 deltas are multiplied by 0.1 to obtain Y-up metres. The owner-space mapping removes non-head deltas below 1.35 m, including tiny stray non-head indices in the published chin narrowing target. Validation requires every changed output body vertex to be above 1.35 m. The largest single-target body displacement is approximately 11.904 mm.

Facial targets keep the proxy offset ruler scales fixed. Recomputing those rulers for chin-width changes would move unrelated body vertices because a chin vertex is itself a ruler endpoint. The facial body deltas therefore use only the exact proxy barycentric sum. For retained accessory meshes, only these new facial deltas are interpolated from the three nearest owner skin vertices with normalized inverse-squared distance weights; their existing rig weights remain intact. The downloaded `nose-volume-*.target` files are retained as source evidence but are not used in the exported six shapes.

The GLB contains ten `Hair_*` meshes, five `Beard_*` meshes and seven `Brow_*` meshes. The runtime must select one mesh per category; bald and clean-shaven use no corresponding mesh. This gives 11 hair choices including bald, 6 facial-hair choices including clean-shaven and 7 eyebrow choices. Natural skin and strand textures are reused from the owner asset. Embedded skin textures are limited to 1024 px, hair/facial hair/brows to 512 px and eyes to 256 px; hair/facial-hair/brow materials use double-sided alpha masking.

`GladiatorWrap` is the waist section of Donitz's existing monk robe, clipped per triangle between Y = 0.66 m and Y = 1.04 m, with interpolated boundary attributes and morphs. It is a beige, double-sided waist covering, not a newly sourced historical garment. The owner sandals are omitted; this model is barefoot. The base mesh remains anatomical under the wrap, so the runtime must keep the covering visible.

## Sources and attribution

The source download date is 2026-12-09. SHA-256 values in `source/SOURCE.json` lock the downloaded bytes where upstream URLs use a moving branch.

| Included content | Source / author | Licence |
| --- | --- | --- |
| Male Muscle OBJ/proxy, HM08 base, inherited body targets, Mixamo rig, eyes, brows, hair and male skin | [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), MakeHuman community | CC0 1.0 |
| Six authored facial shapes | [MPFB targets at commit `3dd4b202ab5c2f1ac47e391d89302e0258ca3803`](https://github.com/makehumancommunity/mpfb2/tree/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/src/mpfb/data/targets) | CC0 1.0 |
| Selected beard/moustache and faun beard | [Bodyparts 05](https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html), Rehman Polanski and culturalibre | Selected source files CC0 / CC-0 |
| `Beard_scruffy`, source `elvs_beard1_longscruffy3` | [Bodyparts 06](https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html), **Elvaerwyn** | **CC-BY**, as recorded in the source header |
| `Beard_handlebar`, source Dal moustache | [Bodyparts 06](https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html), **culturalibre** | **CC-BY**, as recorded in the source header |
| Waist wrap adapted from `donitz_monk_robe` | [Suits 02](https://static.makehumancommunity.org/assets/assetpacks/suits02.html), Donitz | Selected source header CC0 |
| Embedded normal walk and idle motion | [MakeHuman 2](https://github.com/makehumancommunity/makehuman2), punkduck; reused through the existing owner rig | Source pose metadata CC0 |

**Attribution: Scruffy beard by Elvaerwyn; Dal moustache by culturalibre.** Both CC-BY assets are reused from the owner GLB, with bounded body targets, new facial deformation targets and texture recompression. Keep this attribution with distributions. The recorded upstream headers do not specify a CC-BY version here, so this document does not invent one. The combined output must not be represented as entirely CC0. Other included source assets listed above are CC0; removed CC-BY sandals are not part of this output.

Further inherited source details are in `OWNER_ASSETS.md`. The [MakeHuman output policy](https://static.makehumancommunity.org/about/license.html) and [MPFB licence policy](https://github.com/makehumancommunity/mpfb2/blob/3dd4b202ab5c2f1ac47e391d89302e0258ca3803/LICENSE.md) distinguish graphical assets from GPL authoring code. MPFB was used offline to produce the owner source; its GPL implementation is not embedded in this GLB. `source/LICENSE.ASSETS.md` preserves the upstream CC0 asset licence.

## Build and checks

Run from the repository root. Building requires Python 3, NumPy, Pillow and SciPy and reads only the local pinned source files. It rewrites the GLB and `build-report.json`; a rebuild under different imaging-library versions can change encoded image bytes. Preserve the frozen identity above until intentionally producing a new reviewed artifact.

```sh
python3 tools/gladiator-v320/build.py
node tools/gladiator-v320/validate.cjs
blender --background --python tools/gladiator-v320/render.py
```

The Node check requires no Blender, authoring libraries or network. It checks the committed artifact hash/size, source hashes, genuine proxy vertex/triangle counts, finite geometry/morph values, normalized skin weights, bone names, accessory counts, ten target names, bounded head-localized facial deltas, exact waist/hem clipping and embedded clip structure. It is a structural check, not a visual or device performance certificate.

## Native crowded-scene detail levels

`assets/naval/gladiator-lod-v320.bin` contains only two index arrays addressing the frozen body's original 15,804 exported vertices. Medium detail has 13,980 triangles; distant detail has 7,960. The 263,300-byte file has SHA-256 `f5973389033188e2e82b8b466df19aef131268172490a28f6603427bcfa9882a`. Source geometry fingerprints and measured simplifier errors are recorded in `assets/naval/gladiator-lod-v320.json`.

The offline generator uses `meshoptimizer@0.23.0`, with normals, UVs, bone indices/weights, all four body morph displacements and facial activity in its error metric. All 1,069 vertices touched by the six facial controls are locked and retained at both levels. No position, normal, UV, skinning, morph or bone buffer is regenerated. The runtime must share those original buffers, preserve morph metadata, select this data only for the native `GladiatorSkin` topology, and keep full detail for the player/focused nearby fighters.

```sh
# Install the pinned offline dependency outside the repository; point to its index.js.
MESHOPT_MODULE=/path/to/meshoptimizer/index.js node tools/gladiator-v320/build-lod.cjs
node tools/gladiator-v320/validate-lod.cjs --self-test
```

The independent Node validator checks frozen source and index fingerprints, strict binary layout, triangle budgets, all retained face-control vertices, and rejection of ten corrupt/stale contract variants. Reported simplification error is an algorithm metric, not a claim of measured device performance.

The Blender script renders `front.png`, `quarter.png` and `face.png` to `/tmp/gladiator-v320-render` using the actual GLB, short hair, natural brows, no beard and a moderate muscular shape. Those static views do not exercise all morph/accessory combinations or moving combat poses.

`helmet-fit-profiles.json` records calibration of all seven actual game helmets against the complete neutral body. `runtime-helmet-stress-verification.json` independently re-exports the final runtime and confirms **301/301 checks with zero detected non-coplanar crossings**: default, eight signed face corners, thin/short, heavy/tall, and all32 combined weight/muscle/face-sign corners (43 appearances). The final profiles include Knights lower-face relief and Steel rear-neck relief. The evidence records this frozen GLB, the exported geometry, and current appearance/fit/profile source SHA-256 hashes. The earlier77-check report is superseded by this combined stress result.

The default-head front/quarter calibration sheet was visually inspected. No obvious skin breakthrough was visible in those views. The Gladiator shell is visibly broad/deep and the Knights lower face guard remains bulky; numerical clearance alone does not approve those proportions. The sheet includes body skin and helmet geometry but omits the separate eyeball meshes, so it cannot establish precise pupil alignment or an unobstructed sight line.

Moving-pose geometric clearance, every hairstyle/beard combination, precise pupil sight lines, clustered naval fallback helmet meshes and hardware performance are outside this neutral full-body evidence. Runtime attachment/pose regressions are separate tests; they do not certify all-animation surface clearance. All subsequent geometry tests must use this frozen final asset rather than the original prototype OBJ or earlier owner mesh. These source documents do not claim a verified live release or device frame rate.

Reproduce final geometry verification (Node runtime export, then Blender BVH intersections):

```sh
node tools/gladiator-v320/export-helmets.cjs /tmp/gladiator-v320-final-runtime.json --stress
blender --background --python tools/gladiator-v320/calibrate-helmets.py -- /tmp/gladiator-v320-final-runtime.json /tmp/gladiator-v320-check.json --verify
```

For an unfitted baseline export used in calibration research, add `--baseline`; omit it for final runtime verification. `render-helmets.py` reads `/tmp/gladiator-v320-helmets.json` and respects the export’s `calibrationApplied` marker to avoid applying profiles twice. The current sheet uses neutral inspection materials, not the in-game helmet textures.
