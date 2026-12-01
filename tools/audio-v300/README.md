# V300 audio preparation

The runtime pack contains 13 mono MP3 clips at 44.1 kHz and 96 kbps, totaling
125,013 bytes. Source URLs, authors, licenses, edit parameters, source hashes,
output hashes, and measured levels are recorded in
`assets/audio-v300/animal-sources.json`, `archer-sources.json`, and `credits.json`.
`CREDITS.md` contains the human-readable attribution.

## Rebuild

Requires Python 3.9+, NumPy, FFmpeg with `libmp3lame`, and FFprobe. Run from the
repository root. Source caches should remain outside the repository:

```sh
python tools/audio-v300/build_animals.py --sources /tmp/v300-animal-sources --fetch
python tools/audio-v300/build_archer.py --sources /tmp/v300-archer-sources --fetch
```

Omit `--fetch` to rebuild from an existing cache. Downloads use only the explicit
public URLs in the source records. Each builder trims, filters, fades, normalizes,
encodes, decodes, checks finite PCM and safe peaks, then updates its source
manifest. Byte-identical output depends on the FFmpeg/libmp3lame version. After an
intentional source or encoder change, refresh the combined `credits.json` records
and runtime manifest byte total from the two generated source manifests.

## Provenance and intended use

- Rhinoceros: actual Indian rhinoceros calls, CC0.
- Hyena: actual spotted-hyena calls from published research recordings, CC BY 2.0.
  Keep the author and license attribution with distribution.
- Crocodile: recorded physical instrument-rubbing foley made as a crocodilian
  growl, CC0. It is **not an authentic crocodile field recording**.
- Hurt variants: short edits of ordinary calls/foley used as a game reaction;
  these are not recordings of injured animals.
- Bow draw, release, and target hit: recorded effects, CC0.
- Arrow flight: recorded whip foley designed as an arrow flyby, CC0.

All clips have edge fades and peaks below 0.58 after decoding. The runtime gains
in `manifest.json` are starting values for the game mix, not file normalization
targets.

## Verification performed

All 13 delivered files were decoded by FFmpeg and Chromium 158 Web Audio
`decodeAudioData`. Browser checks confirmed successful HTTP loads, mono channels,
44.1 kHz PCM, finite samples, durations above 0.2 seconds, and peaks below 0.8.
All delivered byte counts and SHA-256 hashes match `credits.json`. Highest decoded
peak: 0.573233. Aggregate runtime audio size: 125,013 bytes.
