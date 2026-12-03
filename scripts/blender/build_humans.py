# Builds the two realistic exercise models (woman, man) with MPFB / MakeHuman CC0 assets and
# exports them as rigged glTF binaries for the app (public/models/<model>.glb).
#
#   blender -b --python scripts/blender/build_humans.py -- <output dir> [female|male|female-barefoot|male-barefoot]
#
# Body shape comes from MakeHuman macros; skin, eyes, hair and clothes are CC0 system assets.
# The rig is MPFB's Mixamo-compatible skeleton (mixamorig:* bone names), which the app drives
# from the exercise poses. Targets and helper geometry are baked away so the file is a plain
# skinned mesh; textures are downscaled to 1024 px and stored as WebP to keep the download small.
import os
import sys

import bpy

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.exportservice import ExportService
from bl_ext.blender_org.mpfb.services.objectservice import ObjectService

args = sys.argv[sys.argv.index("--") + 1:]
out_dir = args[0]
which = args[1:] or ["female", "male"]

COMMON = {
    "eyes": "high-poly/high-poly.mhclo",
    "eyebrows": "eyebrow001/eyebrow001.mhclo",
    "eyelashes": "eyelashes01/eyelashes01.mhclo",
    "teeth": "teeth_base/teeth_base.mhclo",
    "tongue": "",
    "rig": "mixamo",
    "skin_material_type": "MAKESKIN",
    "eyes_material_type": "MAKESKIN",
    "eyes_material_settings": {},
    "skin_material_settings": {},
    "alternative_materials": {},
    "targets": [],
    "expressions": [],
    "proxy": "",
}


def both(central, sided):
    """Target stack: central targets as given, sided ones applied to the left and right alike."""
    out = [{"target": k, "value": v} for k, v in central.items()]
    for k, v in sided.items():
        out += [{"target": f"l-{k}", "value": v}, {"target": f"r-{k}", "value": v}]
    return out


MODELS = {
    "female": {
        "phenotype": {"gender": 0.0, "age": 0.5, "muscle": 0.62, "weight": 0.42, "proportions": 1.0, "height": 0.55,
                      "cupsize": 0.45, "firmness": 0.7, "race": {"asian": 0.1, "caucasian": 0.8, "african": 0.1}},
        "skin_mhmat": "young_caucasian_female/young_caucasian_female.mhmat",
        "hair": "ponytail01/ponytail01.mhclo",
        "clothes": ["female_sportsuit01/female_sportsuit01.mhclo", "shoes05/shoes05.mhclo"],
        # an active woman: toned abdomen, defined shoulders, thighs and calves, slight V
        "targets": both({"stomach-tone-incr": 0.5, "buttocks-volume-incr": 0.15, "torso-vshape-incr": 0.08},
                        {"upperarm-shoulder-muscle-incr": 0.25, "upperarm-muscle-incr": 0.15, "upperleg-muscle-incr": 0.2,
                         "lowerleg-muscle-incr": 0.3}),
    },
    "male": {
        "phenotype": {"gender": 1.0, "age": 0.5, "muscle": 0.7, "weight": 0.45, "proportions": 1.0, "height": 0.55,
                      "cupsize": 0.5, "firmness": 0.5, "race": {"asian": 0.1, "caucasian": 0.8, "african": 0.1}},
        "skin_mhmat": "young_caucasian_male/young_caucasian_male.mhmat",
        "hair": "short04/short04.mhclo",
        # MakeHuman has no men's sportswear: a fitted tee and running shorts are cut from the body itself
        "clothes": ["shoes06/shoes06.mhclo"],
        "sportswear": True,
        # an athletic man: chest, lats and a V-shaped back, shoulders, arms, thighs and calves
        "targets": both({"stomach-tone-incr": 0.6, "torso-muscle-pectoral-incr": 0.4, "torso-muscle-dorsi-incr": 0.35,
                         "torso-vshape-incr": 0.3},
                        {"upperarm-shoulder-muscle-incr": 0.45, "upperarm-muscle-incr": 0.35, "lowerarm-muscle-incr": 0.3,
                         "upperleg-muscle-incr": 0.3, "lowerleg-muscle-incr": 0.4}),
    },
}

# Barefoot variants for yoga and Pilates (done barefoot, as in a studio class): the same body and
# clothes without the trainers, so the body keeps its feet (clothes delete the skin they cover).
for _base in ("female", "male"):
    _v = dict(MODELS[_base])
    _v["clothes"] = [c for c in _v["clothes"] if not c.startswith("shoes")]
    MODELS[f"{_base}-barefoot"] = _v


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def fabric(name, rgb, rough=0.88):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    return m


def sportswear(body, rig):
    """A fitted T-shirt and loose running shorts, cut from the skinned body so they bend with it.

    Each garment is a copy of the body kept only where the cloth goes, pushed out along the normals
    (shorts flare toward the hem, sleeves a little), given a thin rim, and the skin hidden under it is
    removed so it can never poke through. Names end in "suit" so the app treats them as clothes."""
    import bmesh
    from mathutils import Vector

    W = rig.matrix_world
    bone = lambda n: rig.data.bones[f"mixamorig:{n}"]
    head = lambda n: W @ bone(n).head_local
    tail = lambda n: W @ bone(n).tail_local
    hips_z = head("Hips").z
    neck_z = head("Neck").z
    groups = {g.index: g.name.replace("mixamorig:", "") for g in body.vertex_groups if g.name.startswith("mixamorig:")}

    def along(p, a, b):
        d = b - a
        return (p - a).dot(d) / d.length_squared

    tee, shorts, flare = set(), set(), {}
    for v in body.data.vertices:
        ws = sorted(((g.weight, groups[g.group]) for g in v.groups if g.group in groups), reverse=True)
        if not ws:
            continue
        dom = ws[0][1]
        p = body.matrix_world @ v.co
        side = "Left" if dom.startswith("Left") else "Right" if dom.startswith("Right") else ""
        if dom in (f"{side}Arm",) and side:
            t = along(p, head(f"{side}Arm"), tail(f"{side}Arm"))
            if t < 0.42:
                tee.add(v.index)
                flare[("tee", v.index)] = max(0.0, t) / 0.42
        elif dom == f"{side}UpLeg" and side:
            t = along(p, head(f"{side}UpLeg"), tail(f"{side}UpLeg"))
            if t < 0.5:
                shorts.add(v.index)
                flare[("shorts", v.index)] = max(0.0, t) / 0.5
        elif dom.startswith(("Spine", "Hips", "Neck")) or dom.endswith("Shoulder"):
            # the neckline dips a little in front (-Y is the front of the body)
            collar = neck_z - 0.015 - (0.035 if p.y < -0.02 else 0.0)
            if hips_z - 0.07 < p.z < collar and dom != "Neck":
                tee.add(v.index)
            if p.z < hips_z + 0.1:
                shorts.add(v.index)

    def garment(name, keep, base, extra, rgb, smooth):
        ob = body.copy()
        ob.data = body.data.copy()
        ob.name = name
        body.users_collection[0].objects.link(ob)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        kind = name.split("_")[1]
        bm.normal_update()
        push = [v.normal * (base + extra * flare.get((kind, v.index), 0.0) ** 1.5) for v in bm.verts]
        for v, d in zip(bm.verts, push):
            v.co += d
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context="VERTS")
        # cloth drapes over the muscles instead of painting them: relax the shape, hems stay put
        inner = [v for v in bm.verts if not v.is_boundary]
        for _ in range(smooth):
            bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.to_mesh(ob.data)
        bm.free()
        ob.data.materials.clear()
        ob.data.materials.append(fabric(f"{name}_mat", rgb))
        # a thin rim at the hems and collar, so the edges read as cloth with thickness
        sol = ob.modifiers.new("rim", "SOLIDIFY")
        sol.thickness = 0.004
        sol.offset = -1
        sol.use_rim = True
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.object.modifier_move_to_index(modifier="rim", index=0)
            bpy.ops.object.modifier_apply(modifier="rim")
        return ob

    garment("kanga_shorts_suit", shorts, 0.008, 0.016, (0.03, 0.032, 0.04), 6)
    garment("kanga_tee_suit", tee, 0.012, 0.008, (0.025, 0.05, 0.13), 12)

    # drop the skin well inside the cloth (two rings in from every hem)
    covered = tee | shorts
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.verts.ensure_lookup_table()
    inner = set(covered)
    for _ in range(2):
        edge = {v.index for v in bm.verts if v.index in inner and any(e.other_vert(v).index not in inner for e in v.link_edges)}
        inner -= edge
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.index in inner for v in f.verts)], context="FACES_ONLY")
    bm.to_mesh(body.data)
    bm.free()
    print(f"[kanga] sportswear: tee {len(tee)} verts, shorts {len(shorts)} verts")


def build(name):
    clear_scene()
    info = dict(COMMON)
    info.update(MODELS[name])
    wear = info.pop("sportswear", False)
    info["name"] = name
    settings = HumanService.get_default_deserialization_settings()
    # one level of subdivision, baked: rounder joints and muscles instead of a faceted low-poly look
    settings["subdiv_levels"] = 1
    settings["override_skin_model"] = "MAKESKIN"
    basemesh = HumanService.deserialize_from_dict(info, settings)

    # bake body shape and drop helper geometry (and the parts hidden under clothes)
    TargetService.bake_targets(basemesh)
    ExportService.bake_modifiers_remove_helpers(basemesh, bake_masks=True, bake_subdiv=True, remove_helpers=True, also_proxy=True)

    # small, web-friendly textures
    # (the skin keeps 2048 px: it covers the face, hands and arms seen up close)
    for img in bpy.data.images:
        limit = 2048 if "skin" in img.name.lower() or "caucasian" in img.name.lower() else 1024
        if img.size[0] > limit:
            img.scale(limit, max(1, int(img.size[1] * limit / img.size[0])))

    # Only hair-like parts need transparency, and a cutout (alpha clip) is enough: alpha *blending*
    # breaks depth sorting, letting inner surfaces show through the skin. Everything else is opaque.
    cutout = ("eyebrow", "eyelash", "ponytail", "short0", "hair", "high-poly")
    for o in list(bpy.data.objects):
        if o.type == "MESH" and ("teeth" in o.name or "tongue" in o.name):
            bpy.data.objects.remove(o, do_unlink=True)
    for m in bpy.data.materials:
        if not m.node_tree:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if any(c in m.name for c in cutout):
            m.surface_render_method = "DITHERED"
            m.blend_method = "CLIP"
            m.alpha_threshold = 0.4
        else:
            m.surface_render_method = "DITHERED"
            m.blend_method = "OPAQUE"
            if bsdf and bsdf.inputs["Alpha"].is_linked:
                m.node_tree.links.remove(bsdf.inputs["Alpha"].links[0])
                bsdf.inputs["Alpha"].default_value = 1.0

    rig = ObjectService.find_object_of_type_amongst_nearest_relatives(basemesh, "Skeleton")
    if wear:
        sportswear(basemesh, rig)
    print(f"[kanga] {name}: rig={rig.name if rig else None} bones={len(rig.data.bones) if rig else 0}")
    for o in bpy.data.objects:
        print(f"[kanga]   object {o.name} type={o.type} verts={len(o.data.vertices) if o.type == 'MESH' else '-'}")

    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_image_format="WEBP",
        export_image_quality=80,
        export_skins=True,
        export_morph=False,
        export_animations=False,
        export_apply=False,
        export_yup=True,
    )
    print(f"[kanga] wrote {path} ({os.path.getsize(path) // 1024} KB)")


for n in which:
    build(n)
