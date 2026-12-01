# V300 animal asset build

Download the three credited GLB files through their normal Sketchfab download links. Name them `rhino.glb`, `hyena.glb` and `crocodile.glb` in a source directory outside the repository. Source/license links are in `assets/animals-v300/CREDITS.md`; hashes in `source-manifest.json` identify the inputs used for this build.

Requires Python 3, NumPy, SciPy and Pillow. The builder reuses the checked-in GLB and animation utilities in `tools/animals-v298/`.

```sh
python tools/animals-v300/build_models.py /path/to/sources assets/animals-v300
python tools/animals-v300/build_strikes.py assets/animals-v300
python tools/animals-v300/write_manifest.py /path/to/sources assets/animals-v300
```

The GLBs are self-contained, +Z forward, with meters as units and idle feet on Y=0. `width` in the build report is the mesh half-width; `front` and `back` are mesh extents. `collisionHalfExtents` are separate body dimensions excluding snouts/tails. `gait` is the measured median rearward velocity of low stance feet in walk/run clips, for matching movement to playback speed.

Each model contains idle, walk, run, hit and death. Attack keys are rhino `horn`/`charge`, hyena `bite`, and crocodile `bite`/`stomp`. The source rhino `2HitAttack` is retained as a two-sweep performance under the runtime `charge` key. The strike path covers both sweeps and the existing runtime applies one hit per attack. Hyena also includes authored `taunt`.

The crocodile source contains idle, run, bite and stomp only. Its slow crawl adapts the authored run while retaining full leg motion. Its added hit uses articulated head/body recoil, and death settles into a grounded side collapse with relaxed legs and a curled tail. These added animations are explicitly credited as arena adaptations, not source-authored clips.

`build_strikes.py` uses the authored rhino horn collider, a point bound to the hyena jaw, and crocodile upper/lower jaw markers. Its 36 Hz samples use the same exported transforms as Three.js. `strikes.js` defines `ArenaAnimalStrikesV300` and additively merges it into the existing arena strike map.

Validation used Khronos glTF Validator plus the application's actual Three.js r160 GLTFLoader in Chromium, decoded textures, and skinned vertex checks at five times in all 21 clips. Each GLB has zero validation errors and one inherited `NODE_SKINNED_MESH_NON_ROOT` hierarchy warning; actual runtime skinning is verified. Idle, attack and death render snapshots were visually reviewed. `validation-summary.json` records the checks without bundling temporary screenshots or original source files.
