import hashlib
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

asset, output = (Path(p) for p in sys.argv[sys.argv.index("--") + 1:])
output.mkdir(parents=True, exist_ok=True)
derived = output / "mounted-billy-roundtrip.glb"

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def import_asset(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {"FINISHED"}

def bounds(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    corners = []
    for obj in scene.objects:
        if obj.type == "MESH":
            evaluated = obj.evaluated_get(graph)
            corners.extend(evaluated.matrix_world @ Vector(co) for co in evaluated.bound_box)
    low = Vector([min(co[i] for co in corners) for i in range(3)])
    high = Vector([max(co[i] for co in corners) for i in range(3)])
    return low, high

def render_pair(label, center, extent):
    scene = bpy.context.scene
    scene.frame_set(1)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 3
    scene.render.resolution_x = scene.render.resolution_y = 160
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    material = bpy.data.materials.new("QA silhouette")
    material.use_nodes = True
    emission = material.node_tree.nodes.new("ShaderNodeEmission")
    material.node_tree.links.new(emission.outputs[0], next(n for n in material.node_tree.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
    bpy.context.view_layer.material_override = material
    camera = bpy.data.objects.new("QA camera", bpy.data.cameras.new("QA camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = extent
    files = {}
    for name, vector in {"front": (0, -1, 0.22), "side": (1, 0, 0.22)}.items():
        camera.location = center + Vector(vector).normalized() * extent * 4
        camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
        path = output / f"{name}-{label}.png"
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        files[name] = path
    return files

def pixels(path):
    image = bpy.data.images.load(str(path), check_existing=False)
    raw = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(raw)
    bpy.data.images.remove(image)
    return raw.reshape((-1, 4))[:, 3].copy()

original = digest(asset)
import_asset(asset)
bpy.context.scene.frame_set(1)
low, high = bounds(bpy.context.scene)
center = (low + high) / 2
extent = max(high - low) * 1.35
assert bpy.ops.export_scene.gltf(filepath=str(derived), export_format="GLB") == {"FINISHED"}
before = render_pair("source", center, extent)
import_asset(derived)
after = render_pair("roundtrip", center, extent)
matches = {}
for name in before:
    a, b = pixels(before[name]) >= 0.5, pixels(after[name]) >= 0.5
    mask_union = np.logical_or(a, b).sum()
    ratio = float(np.logical_and(a, b).sum() / mask_union)
    assert mask_union > 100 and ratio >= 0.99, (name, mask_union, ratio)
    matches[name] = {"intersectionOverUnion":ratio,"sourcePixels":int(a.sum()),"roundTripPixels":int(b.sum()),
                     "sourcePngSha256":digest(before[name]),"roundTripPngSha256":digest(after[name])}
assert digest(asset) == original
(output / "roundtrip-result.json").write_text(json.dumps({
    "asset":"assets/models/mounted-billy.glb","blenderVersion":bpy.app.version_string,
    "sourceSha256":original,"sourceBytes":asset.stat().st_size,"sourceUnchanged":True,
    "derivedQaCopy":"mounted-billy-roundtrip.glb","derivedSha256":digest(derived),"derivedBytes":derived.stat().st_size,
    "render":"orthographic fixed front and side cameras, frame 1, 160×160 alpha silhouette",
    "threshold":0.99,"comparisons":matches
},indent=2)+"\n")
