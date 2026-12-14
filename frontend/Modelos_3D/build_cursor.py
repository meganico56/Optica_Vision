"""
Cursor dorado - BASE (Sesion 1)
Ejecutar en Blender (Scripting > Run Script) o via el MCP de Blender.
Todo lo ajustable esta en el diccionario P.
"""
import bpy, bmesh, math, os

# ---------------- PARAMETROS ----------------
P = dict(
    depth=0.22,            # altura del pliegue central (relieve facetado)
    thickness=0.10,        # grosor del solido
    bevel=0.012,           # bisel de aristas (brillo en los bordes)
    gold=(1.0, 0.62, 0.05, 1.0),
    rough=0.22,
    emission=0.6,          # brillo propio del oro
    glow=(1.0, 0.55, 0.05, 1.0),
    glow_power=6.0,        # intensidad del charco de luz en el piso
    floor_z=-1.45,
    frames=120, fps=30,
    res=(1920, 1080),
    transparent=True,      # fondo transparente para el header web
)
OUT = os.path.expanduser("~/cursor_dorado")
os.makedirs(OUT, exist_ok=True)

scene = bpy.context.scene

# ---------------- LIMPIEZA ----------------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for d in list(coll):
        if d.users == 0:
            coll.remove(d)

def new_coll(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in scene.collection.children:
        scene.collection.children.link(c)
    return c

c_model, c_light, c_cam = new_coll("01_Modelo"), new_coll("02_Luces"), new_coll("03_Camara")

# ---------------- MODELO ----------------
# Puntos tomados del diseno de referencia (pixeles) y normalizados
def conv(x, y):
    return ((x - 700) / 200.0, -(y - 500) / 200.0)

A = conv(510, 278)   # esquina superior izquierda
B = conv(918, 548)   # punta
C = conv(745, 578)   # muesca interior
D = conv(632, 724)   # base inferior
E = conv(705, 505)   # pliegue central (se eleva)

verts = [(*A, 0), (*B, 0), (*C, 0), (*D, 0), (*E, P["depth"])]
faces = [(0, 3, 4), (3, 2, 4), (2, 1, 4), (1, 0, 4)]

mesh = bpy.data.meshes.new("CursorMesh")
mesh.from_pydata(verts, [], faces)
mesh.update()
bm = bmesh.new(); bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(mesh); bm.free()

cursor = bpy.data.objects.new("Cursor", mesh)
c_model.objects.link(cursor)

sol = cursor.modifiers.new("Grosor", 'SOLIDIFY')
sol.thickness = -P["thickness"]
sol.offset = 1
bev = cursor.modifiers.new("Bisel", 'BEVEL')
bev.width = P["bevel"]
bev.segments = 2
bev.limit_method = 'ANGLE'

# Rig: el cursor se para vertical mirando a la camara (-Y) y todo se anima en el rig
rig = bpy.data.objects.new("CursorRig", None)
c_model.objects.link(rig)
cursor.parent = rig
cursor.rotation_euler = (math.radians(90), 0, 0)

# ---------------- MATERIALES ----------------
def set_in(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return

mat = bpy.data.materials.new("Oro")
mat.use_nodes = True
b = mat.node_tree.nodes["Principled BSDF"]
set_in(b, ["Base Color"], P["gold"])
set_in(b, ["Metallic"], 1.0)
set_in(b, ["Roughness"], P["rough"])
set_in(b, ["Emission Color", "Emission"], P["gold"])
set_in(b, ["Emission Strength"], P["emission"])
cursor.data.materials.append(mat)

# Charco de luz en el piso (disco con degradado radial)
n = 64
cv = [(0, 0, 0)] + [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n), 0) for i in range(n)]
cf = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
gm = bpy.data.meshes.new("GlowMesh"); gm.from_pydata(cv, [], cf); gm.update()
glow = bpy.data.objects.new("GlowFloor", gm)
glow.location = (0, 0, P["floor_z"])
glow.scale = (1.3, 1.3, 1)
c_model.objects.link(glow)
glow.parent = rig

gmat = bpy.data.materials.new("GlowMat")
gmat.use_nodes = True
nt = gmat.node_tree
for nd in list(nt.nodes):
    nt.nodes.remove(nd)
tc = nt.nodes.new("ShaderNodeTexCoord")
gr = nt.nodes.new("ShaderNodeTexGradient"); gr.gradient_type = 'SPHERICAL'
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
ramp.color_ramp.elements[1].position = 0.9
ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Color"].default_value = P["glow"]
em.inputs["Strength"].default_value = P["glow_power"]
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
mx = nt.nodes.new("ShaderNodeMixShader")
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(tc.outputs["Object"], gr.inputs["Vector"])
nt.links.new(gr.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], mx.inputs["Fac"])
nt.links.new(tr.outputs["BSDF"], mx.inputs[1])
nt.links.new(em.outputs["Emission"], mx.inputs[2])
nt.links.new(mx.outputs["Shader"], out.inputs["Surface"])
for attr, val in (("blend_method", 'BLEND'), ("surface_render_method", 'BLENDED')):
    try:
        setattr(gmat, attr, val)
    except Exception:
        pass
glow.data.materials.append(gmat)
glow.visible_shadow = False

# ---------------- LUCES ----------------
def add_light(name, kind, loc, energy, color=(1, 1, 1), size=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = tuple(color)[:3]
    if size is not None:
        ld.size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    c_light.objects.link(lo)
    return lo

key = add_light("Key", 'AREA', (-3, -5, 4), 600, (1.0, 0.95, 0.85), 3)
rim = add_light("Rim", 'AREA', (4, 2, 3), 400, (1.0, 0.7, 0.3), 2)
low = add_light("LuzInferior", 'POINT', (0, -0.6, P["floor_z"] + 0.5), 250, P["glow"])
target = bpy.data.objects.new("Target", None)
target.location = (0, 0, -0.2)
c_cam.objects.link(target)
for lo in (key, rim):
    c = lo.constraints.new('TRACK_TO')
    c.target = target
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'

# ---------------- CAMARA ----------------
cd = bpy.data.cameras.new("Cam"); cd.lens = 50
cam = bpy.data.objects.new("Camera", cd)
cam.location = (0, -9, 1.6)
c_cam.objects.link(cam)
tc2 = cam.constraints.new('TRACK_TO')
tc2.target = target
tc2.track_axis = 'TRACK_NEGATIVE_Z'
tc2.up_axis = 'UP_Y'
scene.camera = cam

# ---------------- MUNDO ----------------
w = scene.world or bpy.data.worlds.new("World")
scene.world = w
w.use_nodes = True
bg = w.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.01, 0.008, 0.005, 1)
    bg.inputs["Strength"].default_value = 1.0

# ---------------- ANIMACION (loop flotante) ----------------
scene.frame_start, scene.frame_end = 1, P["frames"]
scene.render.fps = P["fps"]
mid = P["frames"] // 2 + 1
for f, z, rz in ((1, 0.0, -8), (mid, 0.12, 8), (P["frames"], 0.0, -8)):
    rig.location.z = z
    rig.rotation_euler.z = math.radians(rz)
    rig.keyframe_insert("location", index=2, frame=f)
    rig.keyframe_insert("rotation_euler", index=2, frame=f)
scene.frame_set(1)

# ---------------- RENDER ----------------
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        continue
scene.render.resolution_x, scene.render.resolution_y = P["res"]
scene.render.resolution_percentage = 100
scene.render.film_transparent = P["transparent"]
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

# ---------------- GUARDAR ----------------
blend_path = os.path.join(OUT, "cursor_dorado.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
result = {"saved": blend_path, "engine": scene.render.engine, "objects": [o.name for o in bpy.data.objects]}
print(result)
