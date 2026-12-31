"""Taller común de los modelos 3D: materiales, piezas y estudio (luces y cámara). Medidas en metros. Ver modelos/LEEME.md"""
import bpy, math, os, random
import numpy as np
from mathutils import Matrix, Vector as V, Euler
pi = math.pi
AQUI = os.path.dirname(os.path.abspath(__file__))
sc = None; OBJ = []; PILA = [Matrix()]; MATS = {}; TONO = [(.78, .125, .006)]

def hexa(h):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h.lstrip('#')[i:i + 2], 16) / 255) for i in (0, 2, 4))

# ---------- materiales: color lineal, rugosidad, metal, grano (relieve), manchas de rugosidad ----------
FICHA = {
    'negro':   dict(c=(.038, .036, .038), r=.38, grano=.05, coat=.15),       # metal pintado
    'mate':    dict(c=(.024, .023, .024), r=.62, grano=.10),                  # plástico
    'goma':    dict(c=(.026, .025, .026), r=.68, grano=.18),
    'cuero':   dict(c=(.027, .025, .026), r=.46, grano=.35, esc=420),
    'tela':    dict(c=(.070, .066, .064), r=.85, grano=.55, esc=700),
    'telag':   dict(c=(.40, .37, .34), r=.90, grano=.6, esc=500),
    'gris':    dict(c=(.55, .52, .48), r=.55, grano=.05),
    'acero':   dict(c=(.67, .64, .60), r=.22, metal=1),
    'cromo':   dict(c=(.80, .78, .75), r=.10, metal=1),
    'acento':  dict(c=None, r=.42, coat=.15),
    'acentog': dict(c=None, r=.60, grano=.12),                                # el acento en goma
    'blanco':  dict(c=(.72, .69, .64), r=.5),
    'soga':    dict(c=(.36, .235, .125), r=.88, grano=.8, esc=260),
    'soganegra': dict(c=(.034, .031, .030), r=.80, grano=.8, esc=260),
    'pantalla': dict(c=(.005, .005, .006), r=.12),
    'ladrillo': dict(c=(.050, .043, .040), r=.80, grano=.9, esc=55),
    'mortero': dict(c=(.016, .014, .013), r=.95, grano=.6, esc=90),
    'luz':     dict(c=(1, .42, .22), r=.5, emite=1.0), 'luzb': dict(c=(.9, .85, .8), r=.5, emite=.9),
    'madera':  dict(c=(.50, .335, .195), r=.50, veta=(.34, .205, .105)), 'nogal': dict(c=(.20, .10, .045), r=.45, veta=(.10, .045, .02)),
}
def mat(n, eje=0):
    k = (n, eje if 'veta' in FICHA[n] else 0)
    if k in MATS: return MATS[k]
    f = FICHA[n]; m = MATS[k] = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; L = t.links; b = t.nodes['Principled BSDF']
    col = f['c'] or TONO[0]; N = lambda s: t.nodes.new('ShaderNode' + s)
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = f.get('metal', 0); b.inputs['Coat Weight'].default_value = f.get('coat', 0)
    m.diffuse_color = (*[min(1, .25 + c) for c in col], 1)
    tc = N('TexCoord').outputs['Object']
    def ruido(e, det=3, esc=None):
        x = N('TexNoise'); x.inputs['Scale'].default_value = e; x.inputs['Detail'].default_value = det
        if esc: p = N('Mapping'); p.inputs['Scale'].default_value = esc; L.new(tc, p.inputs['Vector']); L.new(p.outputs[0], x.inputs['Vector'])
        else: L.new(tc, x.inputs['Vector'])
        return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]
    # Rugosidad desigual: manchas de unos 25 mm (biblia, 4.10).
    r = N('MapRange'); L.new(ruido(38), r.inputs['Value'])
    for a, v in (('From Min', .3), ('From Max', .7), ('To Min', max(.04, f['r'] - .07)), ('To Max', min(1, f['r'] + .07))): r.inputs[a].default_value = v
    L.new(r.outputs[0], b.inputs['Roughness'])
    if f.get('veta'):
        e = [26, 26, 26]; e[eje] = 1.6; g = N('ValToRGB'); g.color_ramp.elements[0].position = .34; g.color_ramp.elements[1].position = .66
        g.color_ramp.elements[0].color = (*f['veta'], 1); g.color_ramp.elements[1].color = (*col, 1); L.new(ruido(1.6, 6, e), g.inputs[0]); L.new(g.outputs[0], b.inputs['Base Color'])
    if f.get('grano'):
        u = N('Bump'); u.inputs['Strength'].default_value = f['grano']; u.inputs['Distance'].default_value = .0012; L.new(ruido(f.get('esc', 300), 2), u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if f.get('emite'): b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = f['emite']
    return m

# ---------- colocar ----------
grados = lambda r: Euler([math.radians(x) for x in r]).to_matrix().to_4x4()
class en:
    """with en((x,y,z),(gx,gy,gz)): lo que se cree dentro va movido y girado."""
    def __init__(s, loc=(0, 0, 0), rot=(0, 0, 0), esc=1): s.m = Matrix.Translation(loc) @ grados(rot) @ Matrix.Scale(esc, 4)
    def __enter__(s): PILA.append(PILA[-1] @ s.m)
    def __exit__(s, *a): PILA.pop()
def hacia(d): return V(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()
def base(normal, arriba=(0, 0, 1)):
    z = V(normal).normalized(); x = V(arriba).cross(z).normalized(); y = z.cross(x); return Matrix((x, y, z)).transposed().to_4x4()
def pon(d, m, loc=(0, 0, 0), rot=None, eje=0, cuenta=True):
    o = bpy.data.objects.new('p', d); sc.collection.objects.link(o); o.matrix_world = PILA[-1] @ Matrix.Translation(loc) @ (rot or Matrix())
    if m: d.materials.append(mat(m, eje) if isinstance(m, str) else m)
    o['cuenta'] = cuenta; OBJ.append(o); return o
def malla(v, f, m, loc=(0, 0, 0), rot=None, ang=38, eje=0, **k):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(x) for x in v], [], f); me.update()
    for p in me.polygons: p.use_smooth = True
    if ang: me.set_sharp_from_angle(angle=math.radians(ang))
    return pon(me, m, loc, rot, eje, **k)

# ---------- piezas ----------
def caja(s, loc, m, b=.004, rot=(0, 0, 0), eje=0, R=None, seg=4, **k):
    x, y, z = [a / 2 for a in s]; v = [(i, j, l) for i in (-x, x) for j in (-y, y) for l in (-z, z)]
    o = malla(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, loc, R or grados(rot), 0, eje, **k)
    if b: q = o.modifiers.new('b', 'BEVEL'); q.width = min(b, min(s) * .49); q.segments = seg; q.limit_method = 'NONE'; q.harden_normals = True
    return o
def viga(a, b, w, h, m, bis=.004, arriba=(0, 0, 1)):
    """Perfil cuadrado de a a b; w de lado y h de alto."""
    a, b = V(a), V(b); d = b - a; u = V(arriba) if abs(d.normalized().dot(V(arriba))) < .98 else V((1, 0, 0)); return caja((w, h, d.length), (a + b) / 2, m, bis, R=base(d, u) @ Matrix(), eje=2)
def filete(p, r, n=7, cerrado=False):
    p = [V(x) for x in p]; o = []; N = len(p)
    for i in range(N):
        if not cerrado and i in (0, N - 1): o.append(p[i]); continue
        a, c, b = p[i - 1], p[i], p[(i + 1) % N]; d = min(r, (a - c).length * .49, (b - c).length * .49)
        s, e = c + (a - c).normalized() * d, c + (b - c).normalized() * d; o += [(1 - t) ** 2 * s + 2 * t * (1 - t) * c + t * t * e for t in [j / n for j in range(n + 1)]]
    return o
def curva(p, n=12, cerrado=False):
    p = [V(x) for x in p]; N = len(p); g = (lambda i: p[i % N]) if cerrado else (lambda i: p[max(0, min(N - 1, i))]); o = []
    for i in range(N if cerrado else N - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for j in range(n): t = j / n; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o if cerrado else o + [p[-1]]
def tubo(p, r, m, fil=0, cerrado=False, res=6, **k):
    p = filete(p, fil, 9, cerrado) if fil else [V(x) for x in p]; c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = cerrado; s.use_smooth = True
    for q, x in zip(s.points, p): q.co = (*x, 1)
    return pon(c, m, **k)
def aro(c, d, R, r, m, n=72):
    B = hacia(d); return tubo([V(c) + (B @ V((R * math.cos(2 * pi * i / n), R * math.sin(2 * pi * i / n), 0))) for i in range(n)], r, m, cerrado=True, res=4)
def torno(perfil, c, d, m, n=72, cerrado=False, fil=0, ang=38):
    """Perfil (radio, altura) girado alrededor de d."""
    if fil: perfil = [(q.x, q.y) for q in filete([(a, b, 0) for a, b in perfil], fil, 4, cerrado)]
    P = [(max(r, 1e-5), z) for r, z in perfil]; K = len(P); v = [(r * math.cos(2 * pi * i / n), r * math.sin(2 * pi * i / n), z) for r, z in P for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) % K * n + (i + 1) % n, (j + 1) % K * n + i) for j in range(K if cerrado else K - 1) for i in range(n)]
    return malla(v, f, m, c, hacia(d), ang, 2)
def cil(a, b, r, m, bis=.002, r2=None, n=48):
    a, b = V(a), V(b); L = (b - a).length; r2 = r2 or r; k = min(bis, r * .45, L * .45, r2 * .45)
    return torno([(0, 0), (r - k, 0), (r - .3 * k, .3 * k), (r, k), (r2, L - k), (r2 - .3 * k, L - .3 * k), (r2 - k, L), (0, L)], a, b - a, m, n)
def bola(c, r, m, esc=(1, 1, 1)): return torno([(r * math.sin(pi * i / 32), -r * math.cos(pi * i / 32)) for i in range(33)], c, (0, 0, 1), m, 64, ang=0) if esc == (1, 1, 1) else bulto([2 * r * e for e in esc], c, m, 1)
def bulto(s, c, m, e=.5, rot=(0, 0, 0), nu=72, nv=40):
    """Volumen blando: e=1 elipsoide, e pequeño casi caja redondeada."""
    g = lambda a: math.copysign(abs(a) ** e, a); v = []
    for j in range(nv + 1):
        q = -pi / 2 + pi * j / nv
        for i in range(nu): a = 2 * pi * i / nu; v.append((s[0] / 2 * g(math.cos(q)) * g(math.cos(a)), s[1] / 2 * g(math.cos(q)) * g(math.sin(a)), s[2] / 2 * g(math.sin(q))))
    return malla(v, [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)], m, c, grados(rot), 0)
def cinta(p, w, t, m, arriba=(0, 0, 1), cerrado=True, k=.45):
    """Banda plana de ancho w (según arriba) y grueso t que sigue el camino p."""
    p = [V(x) for x in p]; N = len(p); U = V(arriba).normalized(); c = t * k; v = []
    sec = [(-t / 2, -w / 2 + c), (-t / 2 + c, -w / 2), (t / 2 - c, -w / 2), (t / 2, -w / 2 + c), (t / 2, w / 2 - c), (t / 2 - c, w / 2), (-t / 2 + c, w / 2), (-t / 2, w / 2 - c)]
    for i in range(N):
        T = (p[(i + 1) % N] - p[i - 1]) if cerrado else (p[min(N - 1, i + 1)] - p[max(0, i - 1)]); S = T.cross(U).normalized(); W = S.cross(T).normalized(); v += [p[i] + S * a + W * b for a, b in sec]
    f = [(i * 8 + j, i * 8 + (j + 1) % 8, (i + 1) % N * 8 + (j + 1) % 8, (i + 1) % N * 8 + j) for i in range(N if cerrado else N - 1) for j in range(8)]
    return malla(v, f + ([] if cerrado else [tuple(range(8))[::-1], tuple(range(N * 8 - 8, N * 8))]), m, ang=50)
def soga(p, R, m, paso=None, hebras=3):
    """Cuerda trenzada de verdad: varias hebras en hélice alrededor del camino."""
    p = [V(x) for x in p]; paso = paso or R * 7; D = [0]
    for a, b in zip(p, p[1:]): D.append(D[-1] + (b - a).length)
    n = max(8, int(D[-1] / (R * .55))); X = np.interp(np.linspace(0, D[-1], n), D, range(len(p))); q = [p[int(x)].lerp(p[min(len(p) - 1, int(x) + 1)], x - int(x)) for x in X]
    T = [(q[min(n - 1, i + 1)] - q[max(0, i - 1)]).normalized() for i in range(n)]; A = T[0].orthogonal().normalized(); H = [[] for _ in range(hebras)]
    for i in range(n):
        A = (A - T[i] * A.dot(T[i])).normalized(); B = T[i].cross(A); s = D[-1] * i / (n - 1)
        for h in range(hebras): a = 2 * pi * (s / paso + h / hebras); H[h].append(q[i] + (A * math.cos(a) + B * math.sin(a)) * R * .5)
    for h in H: tubo(h, R * .54, m, res=4)
def texto(s, alto, loc, normal, m='blanco', arriba=(0, 0, 1), grueso=.0008):
    c = bpy.data.curves.new('x', 'FONT'); c.body = s; c.size = alto * 1.38; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = grueso
    for r in ('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(r): c.font = bpy.data.fonts.load(r, check_existing=True); break
    return pon(c, m, loc, base(normal, arriba))
def agarre(a, b, r, m='mate', topes='acento', n=0):
    """Puño de goma con un aro de color en cada punta."""
    a, b = V(a), V(b); d = (b - a).normalized(); cil(a, b, r, m, .004)
    if topes:
        for q in (a + d * .012, b - d * .012): cil(q - d * .007, q + d * .007, r * 1.10, topes, .003)
def moleteado(a, b, r, m='acero'):
    a, b = V(a), V(b); L = (b - a).length; K, n = max(6, int(L / .0016)), 120; v = []
    for j in range(K + 1):
        z = L * j / K
        for i in range(n): t = 2 * pi * i / n; h = max(abs(math.sin(10 * t + z * 420)), 0) * max(abs(math.sin(10 * t - z * 420)), 0); q = r + .0011 * h; v.append((q * math.cos(t), q * math.sin(t), z))
    return malla(v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(K) for i in range(n)], m, a, hacia(b - a), 0)
def disco(c, d, R, t, num=None, arriba=(0, 0, 1), m='goma'):
    """Disco de pesas: agujero, cubo de acero, rebaje, borde y aro de color por las dos caras."""
    h = .0255; cara = [(h, .50), (.27 * R, .50), (.31 * R, .27), (.78 * R, .27), (.83 * R, .50), (.965 * R, .50), (R, .36)]
    torno([(a, b * t) for a, b in cara] + [(a, -b * t) for a, b in cara[::-1]], c, d, m, 96, True, min(.006, R * .03)); D = V(d).normalized(); c = V(c)
    for s in (1, -1):
        torno([(.375 * R, 0), (.375 * R, .0032), (.425 * R, .0032), (.425 * R, 0)], c + D * s * .268 * t, D * s, 'acento', 96, fil=.001)
        if num:
            U = V(arriba); U = (U - D * U.dot(D)).normalized()
            for g in (1, -1): texto(num, R * .155, c + D * s * (.27 * t + .0012) + U * g * .60 * R, D * s, 'blanco', U * g)
    torno([(h - .0015, -.515 * t), (h + .0075, -.515 * t), (h + .0075, .515 * t), (h - .0015, .515 * t)], c, d, 'acero', 48, True, .0015)
def barra(c, d, pesas, L=1.5, manga=.30, r=.014, arriba=(0, 0, 1), cierre=True):
    """Barra con mangas de acero; pesas = [(radio, grueso, número)] de dentro afuera."""
    D = V(d).normalized(); c = V(c); cil(c - D * L / 2, c + D * L / 2, r, 'acero'); moleteado(c - D * L * .22, c + D * L * .22, r)
    for s in (1, -1):
        e = c + D * s * L / 2; cil(e - D * s * manga, e, .0245, 'cromo', .004); cil(e - D * s * (manga + .012), e - D * s * (manga - .012), .038, 'acero', .004); x = manga - .014
        for R, t, num in pesas: disco(e - D * s * (x - t / 2), D * s, R, t, num, arriba); x -= t + .001
        if cierre: cil(e - D * s * x, e - D * s * (x - .032), .038, 'acento', .005); cil(e - D * s * (x - .010), e - D * s * (x - .010) + V((0, 0, .055)), .006, 'negro')
def ventilador(c, d, R, w):
    """Rueda de aire: tambor, aspas, rejilla de alambre y tapa de color."""
    D = V(d).normalized(); c = V(c); B = hacia(D); P = lambda r, a, z: c + (B @ V((r * math.cos(a), r * math.sin(a), z)))
    torno([(R * .93, -w / 2), (R, -w / 2), (R, w / 2), (R * .93, w / 2)], c, D, 'negro', 96, True, .008); torno([(0, -.004), (R * .94, -.004), (R * .94, .004), (0, .004)], c, D, 'mate', 72)
    for i in range(14):
        a = 2 * pi * i / 14
        for s in (1, -1): caja((R * .60, .003, w * .30), P(R * .56, a, s * w * .2), 'negro', .001, R=B @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(.5, 4, 'X'))
    for s in (1, -1):
        for i in range(44): a = 2 * pi * i / 44; tubo([P(R * .16, a, s * w * .56), P(R * .6, a + .10, s * w * .60), P(R * .95, a + .17, s * w * .5)], .0016, 'negro', res=2)
        for q, z in ((.38, .585), (.62, .60), (.82, .55)): aro(P(0, 0, s * w * z), D, R * q, .002, 'negro')
        cil(P(0, 0, s * w * .5), P(0, 0, s * w * .68), R * .20, 'acento', .008)
def pantalla(c, normal, w, h, arriba=(0, 0, 1)):
    B = base(normal, arriba)
    with en():
        PILA[-1] = PILA[-1] @ Matrix.Translation(c) @ B; caja((w, h, .024), (0, 0, -.012), 'mate', .010); caja((w * .88, h * .84, .002), (0, 0, .001), 'pantalla', .0008); caja((w * .42, h * .055, .001), (-w * .16, h * .31, .0025), 'luzb', 0)
        for i, a in enumerate((.18, .30, .24, .40, .33, .46, .28)): caja((w * .062, h * a, .001), (-w * .31 + i * w * .103, -h * .32 + h * a / 2, .0025), 'luz', 0)
def pila_pesas(c, w, d, n, h=.028, sel=6):
    """Placas de una máquina con guías, vástago y pasador."""
    x, y, z = c
    for i in range(n): caja((w, d, h - .004), (x, y, z + h * (i + .5)), 'negro', .003); caja((w * .16, .002, h * .30), (x, y - d / 2 - .0005, z + h * (i + .5)), 'blanco', 0)
    caja((w * .8, d * .8, .03), (x, y, z + h * n + .015), 'negro', .004); q = z + h * (n - sel + .5); cil((x, y - d / 2 - .035, q), (x, y - d / 2, q), .006, 'acero'); cil((x, y - d / 2 - .055, q), (x, y - d / 2 - .032, q), .013, 'acento', .004)
def polea(c, d, R=.045, w=.022):
    D = V(d).normalized(); torno([(.006, -w / 2), (R, -w / 2), (R, -w * .3), (R * .82, -w * .12), (R * .82, w * .12), (R, w * .3), (R, w / 2), (.006, w / 2)], c, d, 'mate', 48, True)
    for s in (1, -1): cil(V(c) + D * s * w * .5, V(c) + D * s * w * .62, R * .55, 'acento', .002); cil(V(c) + D * s * w * .6, V(c) + D * s * w * .95, R * .2, 'acero')
def tornillo(c, d, r=.008): cil(c, V(c) + V(d).normalized() * r * .6, r, 'acero', .002, n=6)

# ---------- estudio ----------
def empieza(tono=None):
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; OBJ.clear(); MATS.clear(); PILA[:] = [Matrix()]; random.seed(7)
    if tono: TONO[0] = hexa(tono)
def vertices():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); T = []
    for o in OBJ:
        if not o['cuenta']: continue
        e = o.evaluated_get(dg); me = e.to_mesh(); a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3); w = np.array(o.matrix_world); T.append(a @ w[:3, :3].T + w[:3, 3]); e.to_mesh_clear()
    return np.concatenate(T)
def estudio(az, el, alza=0, aire=.86, pared=None, arcilla=False):
    """Gira y escala la pieza a tamaño de estudio, la apoya en el suelo y encuadra con la cámara."""
    if pared is not None: caja((9, .2, 9), (0, pared + .1, 1), 'ladrillo', 0, cuenta=False)
    P = vertices(); G = Matrix.Rotation(math.radians(-az), 4, 'Z'); g = np.array(G)[:3, :3]; P = P @ g.T; a, b = P.min(0), P.max(0); s = 2.1 / max(b - a); T = Matrix.Scale(s, 4) @ Matrix.Translation((-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2] + alza / s)) @ G
    for o in OBJ: o.matrix_world = T @ o.matrix_world
    P = (P - np.array([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]])) * s; P[:, 2] += alza
    if pared is None:
        ys = [-6 + i * .25 for i in range(60)]; z = lambda y: 0 if y < 4 else (y - 4) ** 2 * .25; me = bpy.data.meshes.new('s'); me.from_pydata([(x, y, z(y)) for y in ys for x in (-14, 14)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(59)])
        for p in me.polygons: p.use_smooth = True
        m = bpy.data.materials.new('suelo'); m.use_nodes = True; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (.022, .0185, .0175, 1); q.inputs['Roughness'].default_value = .40; me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('s', me))
    # Encuadre: distancia y centro justos para que quepa todo.
    e = math.radians(el); F = np.array([0, math.cos(e), -math.sin(e)]); U = np.array([0, math.sin(e), math.cos(e)]); X = np.array([1, 0, 0]); f = 70 / 18 / aire; C = P.mean(0); d = 6
    for _ in range(40):
        Q = P - C; pr = Q @ F + d; u, v = Q @ X / pr * f, Q @ U / pr * f; C = C + X * (u.max() + u.min()) / 2 * d / f + U * (v.max() + v.min()) / 2 * d / f; d *= max(u.max() - u.min(), v.max() - v.min()) / 2
    cam = bpy.data.cameras.new('c'); cam.lens = 70; cam.clip_end = 200; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = C - F * d; co.rotation_euler = V(F).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
    h = max(.35, P[:, 2].max() * .5)
    def luz(loc, to, W, size, col, sy=None):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = W; l.size = size; l.color = col
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (V(to) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    luz((-3.6, -3.6, 5), (0, 0, h), 540, 2.4, (1, .95, .90)); luz((3.9, -.8, 2.6), (0, 0, h), 330, .8, (1, .52, .24), 3); luz((0, 1.2, 6), (0, 0, h), 190, 2.5, (1, .85, .72))
    if pared is not None: luz((3.4, -2.2, 3.8), (.6, .3, h), 620, 1.2, (1, .50, .22)); luz((-2.6, -3.4, 1.2), (0, 0, h), 260, 1.6, (1, .93, .86))
    if pared is None: luz((-3.4, 2.2, 2.6), (0, 0, h), 380, .7, (1, .80, .64), 3); luz((0, 3.2, .8), (0, 7, 1.8), 330, 3, (1, .30, .09))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; q = w.node_tree.nodes['Background']; q.inputs[0].default_value = (.03, .022, .02, 1); q.inputs[1].default_value = .7
def render(sal, lado, muestras, hilos=3):
    r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.samples = muestras; c.use_denoising = True; c.max_bounces = 6; r.resolution_x = r.resolution_y = lado; r.threads_mode = 'FIXED'; r.threads = hilos; r.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'WEBP'; r.image_settings.quality = 86; r.filepath = os.path.abspath(sal); bpy.ops.render.render(write_still=True)
def arcilla(sal, lado):
    """Hoja de revisión en gris: frente, tres cuartos, perfil y espalda (biblia, 4.9)."""
    r = sc.render; r.engine = 'BLENDER_WORKBENCH'; s = sc.display.shading; s.light = 'STUDIO'; s.color_type = 'MATERIAL'; s.show_cavity = True; s.show_shadows = True; r.resolution_x = r.resolution_y = lado; r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'Standard'
    if 's' in bpy.data.objects: bpy.data.objects['s'].hide_render = True
    bpy.context.view_layer.update(); cam = sc.camera; c0 = cam.matrix_world.copy()
    for i, g in enumerate((0, 60, 120, 180)): cam.matrix_world = Matrix.Rotation(math.radians(g), 4, 'Z') @ c0; r.filepath = os.path.abspath(f'{sal}_{i}.png'); bpy.ops.render.render(write_still=True)
