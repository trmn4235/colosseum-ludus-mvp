"""Build the real Male Muscle source-head fixture with Blender; no production rig.

From the repository root:
  blender -b -P tools/helmet-fit/prepare.py -- \
    --source tools/helmet-fit/source/male_muscle_13290.obj \
    --output tests/fixtures/male-muscle-head

Positional `-- source.obj output-directory` arguments are also accepted.
Only head.glb and measurements.json are written. No render, .blend, full body,
generated anatomy, rig, body morph, or face morph is added.
"""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys

import bpy


HEIGHT_M = 1.78
HEAD_CUT_Y_M = 1.545
OLD_SKULL_SIZE_M = (0.1978765, 0.2702729, 0.22554745)


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_pos", nargs="?", type=Path)
    parser.add_argument("output_pos", nargs="?", type=Path)
    parser.add_argument("--source", type=Path, help="Original MakeHuman proxy OBJ")
    parser.add_argument("--output", type=Path, help="Directory for the two fixture files")
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(argv)
    if args.source and args.source_pos or args.output and args.output_pos:
        parser.error("Use either named or positional source/output arguments, not both")
    source, output = args.source or args.source_pos, args.output or args.output_pos
    if source is None or output is None:
        parser.error("Both source and output are required")
    if not source.is_file():
        parser.error(f"Source OBJ does not exist: {source}")
    return source, output


def read_obj(source):
    vertices, faces = [], []
    for line in source.read_text(encoding="utf-8").splitlines():
        fields = line.split()
        if not fields or fields[0].startswith("#"):
            continue
        if fields[0] == "v":
            vertices.append(tuple(float(value) for value in fields[1:4]))
        elif fields[0] == "f":
            indices = [int(value.split("/")[0]) for value in fields[1:]]
            face = tuple(i - 1 if i > 0 else len(vertices) + i for i in indices)
            if len(face) < 3 or any(i < 0 or i >= len(vertices) for i in face):
                raise ValueError("Invalid source OBJ face")
            faces.append(face)
    if not vertices or not faces:
        raise ValueError("Source OBJ must contain real vertices and faces")
    return vertices, faces


def bounds(points):
    lower = [min(point[axis] for point in points) for axis in range(3)]
    upper = [max(point[axis] for point in points) for axis in range(3)]
    return {
        "min": lower,
        "max": upper,
        "size": [upper[i] - lower[i] for i in range(3)],
        "center": [(upper[i] + lower[i]) / 2 for i in range(3)],
    }


def main():
    source, output = arguments()
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    manifest_path = source.parent / "SOURCE.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.is_file() else {}
    asset_record = manifest.get("asset_files", {}).get(source.name)
    if asset_record and asset_record["sha256"] != source_hash:
        raise ValueError("Source OBJ SHA-256 does not match SOURCE.json")

    vertices, faces = read_obj(source)
    raw = bounds(vertices)
    if raw["size"][1] <= 0:
        raise ValueError("Source must be a Y-up mesh with nonzero height")
    scale = HEIGHT_M / raw["size"][1]
    # Raw Y-up -> Blender Z-up. The glTF exporter converts it back to Y-up.
    blender_vertices = [
        (x * scale, -z * scale, (y - raw["min"][1]) * scale)
        for x, y, z in vertices
    ]

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    # Use Blender's actual stored vertex precision for the crop and measurements.
    source_mesh = bpy.data.meshes.new("SourceMeasurementMesh")
    source_mesh.from_pydata(blender_vertices, [], faces)
    source_mesh.update()
    source_points = [(v.co.x, v.co.z, -v.co.y) for v in source_mesh.vertices]
    head_faces = [
        face for face in faces
        if all(source_points[i][1] >= HEAD_CUT_Y_M for i in face)
    ]
    used = sorted({i for face in head_faces for i in face})
    if not used:
        raise ValueError("Head crop is empty; inspect source orientation and stature")
    remap = {index: position for position, index in enumerate(used)}
    head_mesh = bpy.data.meshes.new("MaleMuscle13290_HeadOriginalFaces")
    head_mesh.from_pydata(
        [source_mesh.vertices[i].co for i in used], [],
        [tuple(remap[i] for i in face) for face in head_faces],
    )
    head_mesh.update()
    for polygon in head_mesh.polygons:
        polygon.use_smooth = True

    head = bpy.data.objects.new("MaleMuscle13290_HeadFixture", head_mesh)
    bpy.context.collection.objects.link(head)
    head["fixture_only"] = True
    head["source"] = source.name
    head["source_sha256"] = source_hash
    head["crop"] = "Original faces whose vertices all have glTF Y >= 1.545 m"
    head["not_validated"] = "No real rig, animation, body or face morph test"
    material = bpy.data.materials.new("NeutralInspectionClay_NotSourceSkin")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (0.47, 0.34, 0.25, 1)
    shader.inputs["Roughness"].default_value = 0.72
    head_mesh.materials.append(material)
    head.select_set(True)
    bpy.context.view_layer.objects.active = head
    output.mkdir(parents=True, exist_ok=True)
    glb_path = output / "head.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path.resolve()), export_format="GLB", use_selection=True,
        export_extras=True, export_animations=False, export_skins=False,
        export_morph=False, export_draco_mesh_compression_enable=False,
    )

    head_bounds = bounds([source_points[i] for i in used])
    report = {
        "fixture_version": 1,
        "generator": "tools/helmet-fit/prepare.py",
        "blender_version": bpy.app.version_string,
        "source": source.name,
        "source_sha256": source_hash,
        "source_bytes": source.stat().st_size,
        "source_manifest": manifest_path.name if manifest else None,
        "source_manifest_hash_verified": bool(asset_record),
        "source_license": manifest.get("license"),
        "source_vertices": len(vertices),
        "source_faces": len(faces),
        "source_face_vertex_counts": dict(Counter(map(len, faces))),
        "source_triangles": sum(len(face) - 2 for face in faces),
        "raw_bounds": raw,
        "raw_to_meters_scale": scale,
        "gltf_transform": {
            "formula": "[raw_x * s, (raw_y - floor_y) * s, raw_z * s]",
            "s": scale, "floor_y": raw["min"][1],
            "up": "+Y", "facing": "+Z", "units": "meters",
        },
        "target_height_m": HEIGHT_M,
        "full_body_metric_bounds": bounds(source_points),
        "helmet_fit_head": {
            "file": glb_path.name,
            "cut_y_m": HEAD_CUT_Y_M,
            "crop_method": (
                "Retain original faces only when all vertices Y>=1.545 m. "
                "No generated cap; lower neck excluded. Cut is an approximate "
                "jaw-to-neck reference, not an anatomical source annotation."
            ),
            "vertices": len(used),
            "faces": len(head_faces),
            "triangles": sum(len(face) - 2 for face in head_faces),
            "bbox_min": head_bounds["min"], "bbox_max": head_bounds["max"],
            "size": head_bounds["size"], "center": head_bounds["center"],
            "reference_old_skull_size": OLD_SKULL_SIZE_M,
            "relative_scale_to_old_skull": [
                head_bounds["size"][i] / OLD_SKULL_SIZE_M[i] for i in range(3)
            ],
        },
        "files": {
            glb_path.name: {
                "bytes": glb_path.stat().st_size,
                "sha256": hashlib.sha256(glb_path.read_bytes()).hexdigest(),
            },
        },
        "limitations": [
            "Original proxy template shape; no muscle, weight or face targets applied.",
            "No skeleton, skin weights, animations or morph targets.",
            "Neutral inspection material; source OBJ has no separate eye geometry.",
            "Static fit fixture only; not a production character or mobile benchmark.",
        ],
    }
    (output / "measurements.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"head": report["helmet_fit_head"], "files": report["files"]}))


if __name__ == "__main__":
    main()
