"""Package transparent inventory icons rendered from the final shipped models."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

renders, models, output = map(Path, sys.argv[1:4])
output.mkdir(parents=True, exist_ok=True)
records = []
for name in ("roman_chest", "manica_support"):
    source = renders / (name + ".png")
    target = output / (name + ".webp")
    image = Image.open(source).convert("RGBA")
    image = image.resize((320, 320), Image.Resampling.LANCZOS)
    image.save(target, "WEBP", quality=95, method=6, exact=True)
    model = models / (name + ".glb")
    records.append({
        "id": name,
        "file": target.name,
        "width": 320,
        "height": 320,
        "bytes": target.stat().st_size,
        "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
        "modelSha256": hashlib.sha256(model.read_bytes()).hexdigest(),
        "alphaRange": image.getchannel("A").getextrema(),
        "alphaBounds": image.getchannel("A").getbbox(),
        "source": "Blender Cycles render of shipped GLB; no generated imagery",
    })
(output / "item-icon-report.json").write_text(
    json.dumps({"version": 301, "icons": records}, indent=2) + "\n"
)
print(json.dumps(records, indent=2))
