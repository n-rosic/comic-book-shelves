"""Renders the ice of a frozen shelf with Blender's Cycles.
pip install bpy pillow scipy, then: python tools/render-ice.py OUT_DIR [--draft]
Every picture is rendered before a black and before a white card; the difference says how much shows through, bent light included."""
import math, os, sys, tempfile
import bpy, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT, DRAFT = sys.argv[1], '--draft' in sys.argv
W, D, H = 3.2, .34, 1.0
RX, RY = (560, 175) if DRAFT else (1040, 325)
rng = np.random.default_rng(11)
TMP = tempfile.mkdtemp()

# ---------- frost map: feathers that creep in from the edges; the value is the moment they arrive, 0 to 1 ----------
MW, MH, S = 1600, 500, 2
arrive = Image.new('L', (MW * S, MH * S), 0); pen = ImageDraw.Draw(arrive)  # 255 = first, 0 = never


def feather(x, y, a, length, t0, depth=0):
    bend, n = rng.normal(0, .012), int(length / 4)
    for i in range(n):
        f = i / n; x2, y2 = x + math.cos(a) * 4, y + math.sin(a) * 4
        ink = int(np.clip(255 * (1 - t0 - f * (.45 if depth == 0 else .12)), 12, 255))
        pen.line([x * S, y * S, x2 * S, y2 * S], fill=ink, width=max(2, round((5 - 3 * f) if depth == 0 else 2)))
        for side in (-1, 1):
            reach = (length * .2 + 6) * (1 - f) ** .7 * rng.uniform(.5, 1.2); b = a + side * rng.normal(1.0, .08)
            if depth == 0 and i % 5 == 2 and reach > 14: feather(x, y, b, reach * 1.5, min(.85, t0 + f * .45), 1)
            else: pen.line([x * S, y * S, (x + math.cos(b) * reach) * S, (y + math.sin(b) * reach) * S], fill=max(10, ink - 14), width=1)
        a += bend + rng.normal(0, .02); x, y = x2, y2


for _ in range(120):
    e = rng.random()
    if e < .45: feather(rng.uniform(0, MW), MH, -math.pi / 2 + rng.normal(0, .6), rng.uniform(80, 330), rng.uniform(0, .3))
    elif e < .72: feather(rng.uniform(0, MW), 0, math.pi / 2 + rng.normal(0, .6), rng.uniform(60, 220), rng.uniform(.05, .4))
    elif e < .86: feather(0, rng.uniform(0, MH), rng.normal(0, .6), rng.uniform(120, 360), rng.uniform(0, .25))
    else: feather(MW, rng.uniform(0, MH), math.pi + rng.normal(0, .6), rng.uniform(120, 360), rng.uniform(0, .25))
arrive = np.asarray(arrive.resize((MW, MH), Image.LANCZOS)) / 255.
noise = lambda sx, sy: (lambda n: n / n.std())(nd.gaussian_filter(rng.standard_normal((MH, MW)), (sy, sx)))
yy, xx = np.mgrid[0:MH, 0:MW]
rim = np.minimum(np.minimum(xx, MW - xx), np.minimum(yy * 1.2, MH - yy)) + noise(24, 18) * 15 + noise(6, 6) * 7
grain = np.clip(.72 + noise(1.1, 1.1) * .22, 0, 1)
runs = noise(12, 110) * .8 + noise(34, 70) + noise(6, 14) * .15
Image.fromarray((np.clip(.5 + runs * .13, 0, 1) * 255).astype('uint8')).save(f'{TMP}/runs.png')


def frost_map(s):
    ferns = np.clip((arrive - (1 - s) * .98) * 9, 0, 1) * (arrive > .03)
    crust = np.clip((85 * s - rim) / 30, 0, 1)
    haze = nd.gaussian_filter(ferns, 9) * .35
    Image.fromarray((np.clip(np.maximum(ferns * .85, crust) * grain + haze * .5 + .05 * s, 0, 1) * 255).astype('uint8')).save(f'{TMP}/frost.png')


# ---------- scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; cy.samples = 24 if DRAFT else 48; cy.use_denoising = True; cy.max_bounces = 14; cy.transmission_bounces = 12; cy.transparent_max_bounces = 12
cy.caustics_refractive = False; cy.caustics_reflective = False
sc.render.resolution_x, sc.render.resolution_y = RX, RY
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = W; cam.location = (W / 2, -4, H / 2); cam.rotation_euler = (math.pi / 2, 0, 0)
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.74, .84, .93, 1)


def lamp(loc, look, sx, sy, power, color=(1, 1, 1)):
    from mathutils import Vector
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, power, color
    o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


lamp((-.6, -2.4, 2.6), (1.4, 0, .5), 1.6, 1.0, 125, (1, .98, .95))
lamp((4.6, -1.6, .8), (1.8, 0, .4), .5, 1.8, 55, (.78, .90, 1))
lamp((1.6, 1.2, 1.9), (1.6, 0, .6), 3.0, .5, 60, (.80, .92, 1))


def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear()
    n = m.node_tree.nodes; new = lambda t, **k: (lambda x: [setattr(x, a, b) for a, b in k.items()] and x or x)(n.new(t))
    out = new('ShaderNodeOutputMaterial')
    return m, new, (lambda a, b: m.node_tree.links.new(a, b)), out


def add(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces]); me.materials.append(mat)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o


# the card that shows what is behind the ice; it lights nothing
card_m, new, link, out = material('card'); glow = new('ShaderNodeEmission'); link(glow.outputs[0], out.inputs[0])
card = add('card', [(-2, .5, -1.6), (W + 2, .5, -1.6), (W + 2, .5, H + 1.6), (-2, .5, H + 1.6)], [(0, 1, 2, 3)], card_m)
card.visible_diffuse = False; card.visible_shadow = False

# clear ice
ice_m, new, link, out = material('ice'); g = new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = 1.31; g.inputs['Roughness'].default_value = .015
g.inputs['Color'].default_value = (1, 1, 1, 1); nz = new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 26; nz.inputs['Detail'].default_value = 5
bp = new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .012
link(nz.outputs['Fac' if 'Fac' in nz.outputs else 0], bp.inputs['Height']); link(bp.outputs[0], g.inputs['Normal'])
ab = new('ShaderNodeVolumeAbsorption'); ab.inputs['Color'].default_value = (.55, .82, .95, 1); ab.inputs['Density'].default_value = .5
milk = new('ShaderNodeBsdfTranslucent'); milk.inputs[0].default_value = (.95, .98, 1, 1); mx = new('ShaderNodeMixShader'); mx.inputs[0].default_value = .16
link(g.outputs[0], mx.inputs[1]); link(milk.outputs[0], mx.inputs[2]); link(mx.outputs[0], out.inputs['Surface']); link(ab.outputs[0], out.inputs['Volume'])

# snow and hoarfrost: white grains that let light in
snow_m, new, link, out = material('snow'); p = new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.96, .98, 1, 1); p.inputs['Roughness'].default_value = .5
p.inputs['Subsurface Weight'].default_value = .6; p.inputs['Subsurface Radius'].default_value = (.03, .045, .06); p.inputs['Subsurface Scale'].default_value = .5
nz = new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 170; nz.inputs['Detail'].default_value = 4; bp = new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = .006
link(nz.outputs[0], bp.inputs['Height']); link(bp.outputs[0], p.inputs['Normal']); link(p.outputs[0], out.inputs['Surface'])

# the frozen pane: clear where the map is black, frosted where it is white
pane_m, new, link, out = material('pane'); tc = new('ShaderNodeTexCoord')
tex = new('ShaderNodeTexImage', extension='EXTEND'); run = new('ShaderNodeTexImage', extension='EXTEND'); run.image = bpy.data.images.load(f'{TMP}/runs.png'); run.image.colorspace_settings.name = 'Non-Color'
link(tc.outputs['UV'], tex.inputs[0]); link(tc.outputs['UV'], run.inputs[0])
b1 = new('ShaderNodeBump'); b1.inputs['Strength'].default_value = .35; b1.inputs['Distance'].default_value = .035; link(run.outputs[0], b1.inputs['Height'])
g = new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value = 1.31; g.inputs['Roughness'].default_value = .05; g.inputs['Color'].default_value = (.86, .95, 1, 1); link(b1.outputs[0], g.inputs['Normal'])
b2 = new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .9; b2.inputs['Distance'].default_value = .02; link(tex.outputs[0], b2.inputs['Height'])
p = new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (.95, .98, 1, 1); p.inputs['Roughness'].default_value = .34; link(b2.outputs[0], p.inputs['Normal'])
mix = new('ShaderNodeMixShader'); link(tex.outputs[0], mix.inputs[0]); link(g.outputs[0], mix.inputs[1]); link(p.outputs[0], mix.inputs[2]); link(mix.outputs[0], out.inputs['Surface'])
pane = add('pane', [(0, 0, 0), (W, 0, 0), (W, 0, H), (0, 0, H)], [(0, 1, 2, 3)], pane_m, False)
uv = pane.data.uv_layers.new(); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
sol = pane.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .03


def wave(x, seed):
    r = np.random.default_rng(seed); return sum(r.uniform(.3, 1) / k * np.sin(x * k * 2.3 + r.uniform(0, 6.3)) for k in range(1, 12))


def drift(s):
    """Snow blown up on the board, higher in the corners."""
    nx, ny = 420, 60; x = np.linspace(-.02, W + .02, nx); y = np.linspace(-.17, .05, ny)
    side = np.exp(-x / .16) + np.exp(-(W - x) / .16)
    top = (.07 + .022 * wave(x, 1) + .012 * wave(x * 4, 2) + .17 * side) * s
    X, Y = np.meshgrid(x, y); f = np.clip((y + .17) / .13, 0, 1); f = np.sqrt(1 - (1 - f) ** 2)
    n = nd.gaussian_filter(rng.standard_normal((ny, nx)), 2.2); n /= n.std()
    Z = np.maximum(.012, top) * f[:, None] + n * .006 * s - .05 * (1 - f[:, None]) - .004
    v = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx)
    return add('drift', v, np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), snow_m)


NEEDLES = 15000
seeds = np.random.default_rng(5); n_edge = seeds.random(NEEDLES); n_along = seeds.random(NEEDLES); n_in = seeds.gamma(1.3, .035, NEEDLES); n_dir = seeds.normal(0, .75, NEEDLES); n_out = seeds.uniform(.15, 1, NEEDLES); n_len = seeds.gamma(3, .011, NEEDLES)


def needles(s):
    """Hoarfrost: thin crystals that stand out from every edge."""
    v, f = [], []
    for e, a, d, w, o, l in zip(n_edge, n_along, n_in, n_dir, n_out, n_len):
        d *= s * 1.25; l *= (.35 + .65 * s)
        if e < .34: x, z, q = a * W, H - d, -math.pi / 2
        elif e < .62: x, z, q = a * W, .05 * s + d * .7, math.pi / 2
        elif e < .81: x, z, q = d, a * H, 0
        else: x, z, q = W - d, a * H, math.pi
        q += w; r = l * .055 + .0011; c = np.array([x, -.012, z]); t = c + l * np.array([math.cos(q), -o, math.sin(q)])
        side = np.array([-math.sin(q), 0, math.cos(q)]) * r; b = len(v)
        v += [c + side, c - side, c + (0, -r, 0), t]; f += [(b, b + 2, b + 3), (b + 2, b + 1, b + 3), (b + 1, b, b + 3)]
    return add('needles', v, f, snow_m, False)


def icicles():
    x = .03
    while x < W - .02:
        r0 = rng.uniform(.013, .042); L = float(np.clip(rng.gamma(2.0, .12) + r0 * 5, .09, .88)); n, m = max(30, int(L * 120)), 22
        t = np.linspace(0, 1, n); r = r0 * (1 - t) ** .66 * (1 + .045 * np.sin(t * L * 95 + rng.uniform(0, 6)) + .03 * wave(t * 5, rng.integers(1e6))) + .03 * np.exp(-t * L / .022) + .0022
        r[-1] = .0004; bx, by = np.cumsum(rng.normal(0, .0007, n)), np.cumsum(rng.normal(0, .0007, n)); y0 = rng.uniform(-.13, -.05)
        a = np.arange(m) * 2 * np.pi / m; lump = 1 + .07 * np.sin(a[None] * 2 + rng.uniform(0, 6) + t[:, None] * 3) + .04 * np.sin(a[None] * 3 + t[:, None] * 9)
        V = np.stack([x + bx[:, None] + r[:, None] * np.cos(a) * lump, y0 + by[:, None] + r[:, None] * np.sin(a) * lump, H + .01 - np.repeat(t[:, None] * L, m, 1)], -1).reshape(-1, 3)
        i = np.arange(n * m).reshape(n, m); j = np.roll(i, -1, 1)
        F = [tuple(q) for q in np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)] + [tuple(i[0][::-1]), tuple(i[-1])]
        add('icicle', V, F, ice_m); x += r0 * rng.uniform(1.6, 4.6)


def shoot(name, q=82):
    shots = []
    for v in (0, 1):
        glow.inputs[0].default_value = (v, v, v, 1); sc.render.filepath = f'{TMP}/{v}.png'; bpy.ops.render.render(write_still=True)
        shots.append(np.asarray(bpy_read(f'{TMP}/{v}.png'), float))
    b, w = shots; through = np.clip((w - b).mean(-1), 0, 1); a = np.clip(1 - through, 0, 1)
    rgb = np.clip(b / np.maximum(a, .02)[..., None], 0, 1)
    Image.fromarray((np.dstack([rgb, a]) * 255).round().astype('uint8')).save(f'{OUT}/{name}.webp', quality=q, alpha_quality=80, method=6); print(name, flush=True)


def bpy_read(path):
    im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = a.reshape(h, w, 4)[::-1, :, :3]; return a


only = [a for a in sys.argv[2:] if not a.startswith('--')]
for k in range(1, 6):
    if only and f'frost-{k}' not in only: continue
    s = k / 5; frost_map(s); tex.image = bpy.data.images.load(f'{TMP}/frost.png', check_existing=False); tex.image.colorspace_settings.name = 'Non-Color'; tex.image.reload()
    made = [drift(s), needles(s)]; shoot(f'frost-{k}', 74)
    for o in made: bpy.data.objects.remove(o)
if not only or 'icicles' in only:
    pane.hide_render = True; icicles(); shoot('icicles')
