"""Renders a fruit bat's wing in eight positions of one beat, and the fur behind the face, with Blender's Cycles.
pip install bpy pillow scipy, then: python tools/render-wing.py OUT_DIR [--draft]"""
import math, sys, tempfile
import bpy, numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT, DRAFT = sys.argv[1], '--draft' in sys.argv
FRAMES = 8; RX, RY = (330, 300) if DRAFT else (660, 600)
rng = np.random.default_rng(4); TMP = tempfile.mkdtemp()
P = lambda x, y: np.array([x / 100., 0, (400 - y) / 100.])  # laid out on paper, a hundred to a unit


def bez(a, b, c, lift=0.):
    a, b, c = P(*a), P(*b), P(*c)
    def f(t):
        t = np.asarray(t, float)[..., None]; p = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c
        p = p.copy(); p[..., 1] -= lift * np.sin(np.pi * t[..., 0]); return p
    return f


SH, EL, WR = (30, 320), (190, 440), (400, 130)
line = lambda a, b: bez(a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b)
F2, F3, F4, F5 = bez(WR, (560, 60), (720, 96), .15), bez(WR, (740, 40), (1000, 300), .3), bez(WR, (700, 270), (850, 610), .35), bez(WR, (550, 380), (600, 730), .3)
LEG, BODY = bez(EL, (190, 580), (110, 735)), bez(SH, (14, 540), (24, 740))
PATCHES = [(line(EL, WR), line(EL, SH), .34, .12), (LEG, BODY, .10, .10), (F5, LEG, .27, .55), (F4, F5, .30, .50), (F3, F4, .30, .42), (F2, F3, .42, .06)]


def beat(v, phase):
    """Where a point of the wing is during the beat: the tip lags behind the arm, and the wing folds a little on its way up."""
    r = np.clip((v[:, 0] - .3) / 9.5, 0, 1); x, y, z = v[:, 0] - .3, v[:, 1], v[:, 2] - .8
    a = math.radians(27) * np.sin(phase - r * 1.15) * (.55 + .6 * r) + math.radians(4)
    up = max(0., math.cos(phase)); fold = 1 - .20 * up * r
    x = x * fold; y = y - 1.5 * r * math.cos(phase - 1.0) * r - .8 * up * r
    return np.stack([x * np.cos(a) - z * np.sin(a) + .3, y, x * np.sin(a) + z * np.cos(a) + .8], -1)


# ---------- the picture on the skin: colour in warm browns, vessels, elastic fibres ----------
TW, TH = 2048, 1500
nz = lambda sx, sy: (lambda n: n / n.std())(nd.gaussian_filter(rng.standard_normal((TH, TW)), (sy, sx)))
vein = Image.new('L', (TW, TH)); pen = ImageDraw.Draw(vein); K = TW / 1060.
def tree(x, y, a, w, n):
    for _ in range(n):
        a += rng.normal(0, .15); x2, y2 = x + math.cos(a) * 7, y + math.sin(a) * 7
        pen.line([x * K, y * K, x2 * K, y2 * K], fill=int(min(255, 90 + 50 * w)), width=max(1, round(w * 1.7))); x, y = x2, y2
        if w > .55 and rng.random() < .17: tree(x, y, a + rng.choice([-1, 1]) * rng.uniform(.4, .95), w * .62, int(n * .65))
for c, sp in ((F3, 1.9), (F4, 2.2), (F5, 2.4), (F5, .9), (LEG, .4), (F4, 1.0), (LEG, -.2)):
    for t in np.linspace(.05, .8, 8):
        q = c(t); tree(q[0] * 100, 400 - q[2] * 100, sp + rng.normal(0, .3), rng.uniform(1.3, 2.6), int(rng.uniform(16, 34)))
vein = nd.gaussian_filter(np.asarray(vein) / 255., 1.2)
mottle = np.clip(.5 + nz(14, 14) * .10 + nz(60, 60) * .12 + nz(2.5, 2.5) * .05, 0, 1)
skin = np.array([.115, .052, .036]) * (.6 + .8 * mottle[..., None]) * (1 - vein[..., None] * .72)
Image.fromarray((np.clip(skin, 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(f'{TMP}/skin.png')
Image.fromarray((np.clip(.5 + nz(3, 3) * .06 + nz(1.2, 1.2) * .05 + vein * .3, 0, 1) * 255).astype('uint8')).save(f'{TMP}/relief.png')

# ---------- scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; cy.samples = 24 if DRAFT else 64; cy.use_denoising = True; cy.max_bounces = 8
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.rotation_euler = (math.pi / 2, 0, 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .50, .50, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55


def lamp(loc, look, size, power, color):
    l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy, l.color = size, power, color; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


lamp((-1, -9, 9), (4, 0, 0), 3, 1900, (1, .95, .88))
lamp((5, 8, 3), (4.5, 0, 0), 5, 900, (1, .62, .45))  # from behind, through the skin
lamp((12, -3, 1), (5, 0, 0), 2, 450, (.75, .85, 1))


def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); n = m.node_tree.nodes
    return m, n.new, (lambda a, b: m.node_tree.links.new(a, b)), n.new('ShaderNodeOutputMaterial')


skin_m, new, link, out = material('skin'); uvn = new('ShaderNodeUVMap'); im = new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{TMP}/skin.png'); link(uvn.outputs[0], im.inputs[0])
rl = new('ShaderNodeTexImage'); rl.image = bpy.data.images.load(f'{TMP}/relief.png'); rl.image.colorspace_settings.name = 'Non-Color'; link(uvn.outputs[0], rl.inputs[0])
b = new('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .06; link(rl.outputs[0], b.inputs['Height'])
p = new('ShaderNodeBsdfPrincipled'); link(im.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .46; link(b.outputs[0], p.inputs['Normal'])
tr = new('ShaderNodeBsdfTranslucent'); boost = new('ShaderNodeMixRGB'); boost.blend_type = 'MULTIPLY'; boost.inputs[0].default_value = 1; boost.inputs[2].default_value = (2.5, 1.15, .8, 1); link(im.outputs[0], boost.inputs[1]); link(boost.outputs[0], tr.inputs[0]); link(b.outputs[0], tr.inputs['Normal'])
mx = new('ShaderNodeMixShader'); mx.inputs[0].default_value = .36; link(p.outputs[0], mx.inputs[1]); link(tr.outputs[0], mx.inputs[2]); link(mx.outputs[0], out.inputs[0])
bone_m, new, link, out = material('bone'); p = new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.085, .042, .032, 1); p.inputs['Roughness'].default_value = .40
n = new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 8; b = new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .04; link(n.outputs[0], b.inputs['Height']); link(b.outputs[0], p.inputs['Normal']); link(p.outputs[0], out.inputs[0])
claw_m, new, link, out = material('claw'); p = new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.012, .010, .010, 1); p.inputs['Roughness'].default_value = .22; link(p.outputs[0], out.inputs[0])
fur_m, new, link, out = material('fur'); h = new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'MELANIN'
h.inputs['Melanin'].default_value = .62; h.inputs['Melanin Redness'].default_value = .78; h.inputs['Roughness'].default_value = .36; h.inputs['Random Color'].default_value = .45; link(h.outputs[0], out.inputs[0])


def mesh(name, v, f, mats, slots=None, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, q)) for q in v], [], [tuple(map(int, q)) for q in f])
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if slots is not None: me.polygons.foreach_set('material_index', slots)
    if uv is not None:
        l = me.uv_layers.new(); idx = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); l.data.foreach_set('uv', uv[idx].ravel())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o


V, F, SL = [], [], []
def grid(p, slot, closed=False):
    n, m = p.shape[:2]; i = np.arange(n * m).reshape(n, m) + sum(len(q) for q in V); j = np.roll(i, -1, 1) if closed else None
    f = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4) if closed else np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    V.append(p.reshape(-1, 3)); F.append(f); SL.extend([slot] * len(f))


wav = lambda u, seed, k: sum(np.random.default_rng(seed + q).uniform(-1, 1) * np.sin(u * math.pi * q + seed) / q ** .55 for q in range(2, k))
for i, (a, c, sag, deep) in enumerate(PATCHES):
    u, v = np.meshgrid(np.linspace(0, 1, 110), np.linspace(0, 1, 130)); vv = v * (1 - sag * np.sin(np.pi * u) ** .8)
    q = a(vv) * (1 - u[..., None]) + c(vv) * u[..., None]
    folds = wav(u + .05 * np.sin(v * 5 + i), 10 * i + 1, 34) * .040 * (.25 + v) * np.sin(np.pi * u) ** .6  # the skin gathers in folds that run to the free edge
    cross = wav(v * 1.7 + .06 * np.sin(u * 9), 10 * i + 5, 40) * .011 * np.sin(np.pi * u)
    q[..., 1] += deep * np.sin(np.pi * u) ** .8 * (.25 + .9 * v) + folds + cross; grid(q, 0)


def bone(c, r0, r1, joints=(), slot=1, swell=None):
    t = np.linspace(0, 1, 90); q = c(t); r = r0 + (r1 - r0) * t ** .8
    for j in joints: r = r + r0 * .55 * np.exp(-((t - j) / .025) ** 2)
    if swell: r = r + swell * np.sin(np.pi * np.clip(t * 1.25, 0, 1)) ** 1.5
    r[-1] *= .1; r[0] *= .6
    d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, [0, 1, 0]); s /= np.linalg.norm(s, axis=1, keepdims=True); n = np.cross(s, d)
    a = np.linspace(0, 2 * np.pi, 16, endpoint=False)
    grid(q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * s[:, None] + np.sin(a)[None, :, None] * n[:, None]), slot, True)


bone(F5, .085, .022, (.36, .68)); bone(F4, .085, .022, (.38, .70)); bone(F3, .10, .024, (.38, .70)); bone(F2, .075, .02, (.45,)); bone(LEG, .10, .05)
bone(line(SH, EL), .20, .15, (), 1, .10); bone(line(EL, WR), .16, .11, (.02, .97), 1, .07)
bone(bez(WR, (388, 92), (412, 62), .1), .075, .045, (.95,)); bone(bez((412, 62), (436, 44), (438, 82), .05), .05, .004, (), 2)
rest, faces = np.concatenate(V), np.concatenate(F); UV = np.stack([rest[:, 0] * 100 * K / TW, 1 - (400 - rest[:, 2] * 100) * K / TH], -1)


def coat(roots, comb, length, seed=1):
    """One strand after another: `comb` is the way each one lies."""
    r = np.random.default_rng(seed); n, m = len(roots), 7; t = np.linspace(0, 1, m)[None, :, None]
    clump = nd.gaussian_filter1d(r.standard_normal((n, 3)), 3, axis=0) * .55  # neighbours stick together
    d = comb + clump * .5 + r.normal(0, .16, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    L = length * r.uniform(.45, 1.15, (n, 1))[:, None]; curl = r.normal(0, .10, (n, 1, 3)); fall = np.array([0, 0, -.32])
    q = roots[:, None] + d[:, None] * t * L + (curl * np.sin(t * 5) * .5 + fall * t ** 2) * L
    c = bpy.data.hair_curves.new('fur'); c.add_curves([m] * n); c.points.foreach_set('position', q.astype('f').ravel())
    c.points.foreach_set('radius', np.tile(np.linspace(.0085, .0012, m), n).astype('f')); c.materials.append(fur_m)
    o = bpy.data.objects.new('fur', c); sc.collection.objects.link(o); return o


def shoot(name, q=84):
    sc.render.filepath = f'{TMP}/o.png'; bpy.ops.render.render(write_still=True); im = Image.open(f'{TMP}/o.png').convert('RGBA'); im.save(f'{OUT}/{name}.webp', quality=q, alpha_quality=85, method=6); print(name, im.size, flush=True)


only = [a for a in sys.argv[2:] if not a.startswith('--')]
sc.render.resolution_x, sc.render.resolution_y = RX, RY; cam.data.ortho_scale = 11; cam.location = (5.2, -20, .3)
for k in range(FRAMES):
    if only and f'wing-{k + 1}' not in only: continue
    now = beat(rest, 2 * math.pi * k / FRAMES); o = mesh('wing', now, faces, [skin_m, bone_m, claw_m], SL, UV)
    r = np.random.default_rng(2); up, el = P(*SH), P(*EL); ab = el - up; t = np.clip(((rest - up) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(rest - up - t[:, None] * ab, axis=1)
    thick = np.maximum(np.clip(1.15 - rest[:, 0] / 1.25, 0, 1), np.clip(1.6 - d / .30, 0, 1) * (1 - t * .45)) * (rest[:, 0] < 2.6)
    pick = r.choice(len(rest), 9000 if DRAFT else 34000, p=thick / thick.sum()); pick = pick[np.argsort(pick)]
    h = coat(now[pick] + r.normal(0, .02, (len(pick), 3)) - [0, .03, 0], np.array([.45, -.42, -.62]), .50)
    shoot(f'wing-{k + 1}'); bpy.data.objects.remove(o); bpy.data.objects.remove(h)
if not only or 'fur' in only:
    sc.render.resolution_x, sc.render.resolution_y = (230, 280) if DRAFT else (460, 560); cam.data.ortho_scale = 5.6; cam.location = (0, -20, 0)
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 64, endpoint=False), np.linspace(.02, np.pi - .02, 48)); q = np.stack([1.45 * np.sin(b) * np.cos(a), 1.1 * np.sin(b) * np.sin(a), 1.95 * np.cos(b)], -1)
    V.clear(); F.clear(); SL.clear(); grid(q, 0, True); mesh('ruff', V[0], F[0], [bone_m])
    n = 16000 if DRAFT else 60000; r = np.random.default_rng(8); a, z = np.sort(r.uniform(np.pi, 2 * np.pi, n)), r.uniform(-1, 1, n); s = np.sqrt(1 - z ** 2)
    at = np.stack([1.45 * s * np.cos(a), 1.1 * s * np.sin(a), 1.95 * z], -1); coat(at, at * [.42, .25, .10] + [0, 0, -.55], .72, 3); shoot('fur', 82)
