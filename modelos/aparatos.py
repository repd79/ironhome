"""Material de entrenamiento en 3D: una función por aparato, en metros. Uso en modelos/LEEME.md
x = derecha, y = hacia el fondo, z = arriba. @pieza(giro, altura de cámara, …) dice desde dónde se mira."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import taller
from taller import *
PIEZAS = {}
def pieza(az, el, **k): return lambda f: PIEZAS.setdefault(f.__name__, (f, az, el, k))
def pie(x, y0, y1, w=.06, h=.05, m='negro'):
    """Travesaño que apoya en el suelo con tapones de goma."""
    caja((w, abs(y1 - y0), h), (x, (y0 + y1) / 2, h / 2 + .006), m, .005)
    for y in (min(y0, y1), max(y0, y1)): caja((w + .008, .035, h + .012), (x, y, (h + .012) / 2), 'goma', .006)
def sillin(c, L=.25, m='cuero'):
    with en(c): bulto((L, .165, .060), (-.03, 0, 0), m, .8); bulto((L * .75, .062, .046), (L * .36, 0, -.004), m, .8)

# ---------- pesas ----------
@pieza(-38, 24)
def Dumbbell():
    # Dos mancuernas hexagonales: cabezas de goma, mango de acero moleteado, disco con número.
    def una():
        R, z = .078, .078 * math.cos(pi / 6)
        cil((-.075, 0, z), (.075, 0, z), .0165, 'cromo'); moleteado((-.055, 0, z), (.055, 0, z), .0170)
        for s in (1, -1):
            cil((s * .064, 0, z), (s * .074, 0, z), .024, 'cromo', .003); a, b = .070, .165
            with en((s * a, 0, z), (0, 90 * s, 0)):
                o = torno([(0, 0), (R * .82, 0), (R, .012), (R, .083), (R * .82, .095), (0, .095)], (0, 0, 0), (0, 0, 1), 'goma', 6, ang=20); q = o.modifiers.new('b', 'BEVEL'); q.width = .006; q.segments = 4; q.limit_method = 'ANGLE'; q.harden_normals = True
            torno([(0, 0), (.049, 0), (.049, .0025), (0, .0025)], (s * b, 0, z), (s, 0, 0), 'mate'); aro((s * (b + .002), 0, z), (s, 0, 0), .049, .0026, 'acento'); texto('10', .036, (s * (b + .0035), 0, z), (s, 0, 0))
    with en((-.105, .045, 0), (0, 0, 62)): una()
    with en((.105, -.03, 0), (0, 0, 80)): una()
@pieza(-58, 17)
def Barbell():
    R = .225
    with en((0, 0, R)): barra((0, 0, 0), (1, 0, 0), [(R, .055, '20'), (.18, .042, '10')], L=1.35, manga=.24)
@pieza(8, 14)
def WeightPlate():
    # Cuatro discos: tres de pie, apoyados unos en otros, y uno tumbado.
    disco((.02, .10, .225), (0, -1, .10), .225, .050, '20'); disco((-.17, -.03, .168), (.10, -1, .12), .168, .042, '10'); disco((.235, -.05, .118), (-.18, -1, .12), .118, .032, '5'); disco((.17, -.21, .013), (0, 0, 1), .090, .025, '2,5', (0, 1, 0))
@pieza(6, 15)
def Kettlebell():
    def una(n):
        # Cuerpo de una pieza con base plana, asa gruesa y dos aros de color.
        pts = [(0, 0), (.060, 0)] + [(.100 * math.sin(a), .096 - .100 * math.cos(a)) for a in [math.radians(x) for x in range(38, 166, 4)]]; torno(pts + [(0, .194)], (0, 0, 0), (0, 0, 1), 'negro', 96, ang=50)
        a = curva([(-.052, 0, .135), (-.071, 0, .195), (-.076, 0, .245), (-.050, 0, .285), (0, 0, .297), (.050, 0, .285), (.076, 0, .245), (.071, 0, .195), (.052, 0, .135)]); tubo(a, .0175, 'negro', res=10)
        for s in (1, -1): aro((s * .0755, 0, .222), (0, 0, 1), .0175, .0035, 'acento')
        d = V((0, -1, .02)).normalized(); torno([(0, 0), (.049, 0), (.049, .012), (0, .012)], (0, -.0895, .094), (0, -1, 0), 'mate'); aro((0, -.1015, .094), (0, -1, 0), .049, .0032, 'acento'); texto(n, .037, (0, -.103, .094), (0, -1, 0))
    una('16')
    with en((.135, .155, 0), (0, 0, 12), .86): una('8')
@pieza(-22, 16)
def Landmine():
    # Placa atornillada, horquilla que gira y barra cargada por la otra punta.
    caja((.34, .30, .014), (0, 0, .007), 'negro', .004)
    for x in (-.14, .14):
        for y in (-.12, .12): tornillo((x, y, .014), (0, 0, 1), .013)
    cil((0, 0, .014), (0, 0, .05), .045, 'acero', .004)
    for s in (1, -1): caja((.09, .012, .11), (.0, s * .036, .10), 'acento', .008); cil((.0, s * .042, .115), (.0, s * .056, .115), .014, 'acero', .003)
    d = V((math.cos(.42), 0, math.sin(.42))); o = V((0, 0, .115)); cil(o - d * .05, o + d * .27, .031, 'negro', .004); aro(o + d * .262, d, .031, .004, 'acento'); cil(o + d * .2, o + d * 1.15, .014, 'acero'); moleteado(o + d * .45, o + d * .72, .014)
    cil(o + d * 1.10, o + d * 1.42, .0245, 'cromo', .004); cil(o + d * 1.09, o + d * 1.115, .038, 'acero', .004); disco(o + d * 1.145, d, .21, .050, '15'); disco(o + d * 1.192, d, .155, .040, '10'); cil(o + d * 1.214, o + d * 1.246, .038, 'acento', .005)
@pieza(20, 12)
def MedicineBall():
    # Balón de goma granulada con costuras hundidas y dos ribetes de color.
    R = .14; FICHA['balon'] = dict(c=(.028, .027, .028), r=.55, grano=1.0, esc=120)
    with en((0, 0, R), (18, 24, 0)):
        torno([(R * math.sin(pi * i / 64), -R * math.cos(pi * i / 64)) for i in range(65)], (0, 0, 0), (0, 0, 1), 'balon', 128, ang=0)
        for d in ((1, 0, 0), (0, 0, 1)): aro((0, 0, 0), d, R * 1.0, .0022, 'mate', 128)
        for s in (1, -1): h = R * .52; aro((0, s * h, 0), (0, 1, 0), math.sqrt(R * R - h * h), .0036, 'acento', 128)
@pieza(18, 15)
def StabilityBall():
    # Pelota hinchada, brillante, con anillos antideslizantes en relieve.
    R = .325; FICHA['vinilo'] = dict(c=(.034, .033, .035), r=.24, coat=.4)
    p = []
    for i in range(401): a = pi * i / 400; z = math.cos(a); k = R * (1 + .006 * max(0, 1 - abs(((z * 8.5 + 100) % 1) - .5) / .14) * (abs(z) < .94)); p.append((k * math.sin(a), -k * math.cos(a)))
    with en((0, 0, R), (-14, 20, 0)):
        torno(p, (0, 0, 0), (0, 0, 1), 'vinilo', 160, ang=0)
        for z in (-.353, -.235): aro((0, 0, z * R), (0, 0, 1), R * .999 * math.sqrt(1 - z * z), .0050, 'acento', 160)
@pieza(-26, 20)
def WristRoller():
    # Mango con dos puños, cuerda enrollada en el centro y un disco colgando.
    z = .62; cil((-.21, 0, z), (.21, 0, z), .0125, 'cromo')
    for s in (1, -1): agarre((s * .065, 0, z), (s * .215, 0, z), .0195)
    tubo([(-.030 + .060 * i / 220, .0155 * math.cos(i * .2 * pi), z + .0155 * math.sin(i * .2 * pi)) for i in range(221)], .0030, 'soganegra', res=3); tubo([(.0, -.0155, z), (.0, -.012, z - .10), (0, 0, z - .272)], .0032, 'soganegra')
    aro((0, 0, .340), (0, 1, 0), .013, .0032, 'cromo'); aro((0, 0, .318), (1, 0, 0), .015, .0032, 'cromo'); tubo([(0, .024, .235), (0, .024, .29), (0, 0, .305), (0, -.024, .29), (0, -.024, .235), (0, 0, .185)], .0035, 'acero', .015, True); disco((0, 0, .165), (0, -1, 0), .125, .034, '5')

# ---------- cuerpo libre y accesorios ----------
@pieza(-24, 34)
def Band():
    # Tres bandas cerradas planas, una dentro de otra.
    o = lambda a, b, n=140: [(a * math.copysign(abs(math.cos(2 * pi * i / n)) ** .82, math.cos(2 * pi * i / n)), b * math.copysign(abs(math.sin(2 * pi * i / n)) ** .95, math.sin(2 * pi * i / n)), 0) for i in range(n)]
    for a, b, w, t, m, dy in ((.165, .088, .064, .0045, 'goma', 0), (.118, .060, .044, .0045, 'acentog', .004), (.074, .034, .026, .0042, 'gris', -.002)):
        with en((dy, dy, w / 2)): cinta(o(a, b), w, t, m)
@pieza(12, 17)
def MiniBand():
    n = 140; c = lambda a, b, f: [(a * math.cos(2 * pi * i / n), b * math.sin(2 * pi * i / n), f * math.sin(4 * pi * i / n)) for i in range(n)]
    with en((0, 0, .032)): cinta(c(.135, .118, 0), .064, .0016, 'goma')
    with en((.004, 0, .083), (3, -3, 0)): cinta(c(.112, .100, .003), .058, .0016, 'acentog')
    with en((-.002, .004, .140), (-4, 5, 0)): cinta(c(.132, .112, .003), .058, .0016, 'gris')
@pieza(-22, 14, alza=.25)
def SuspensionStraps():
    # Un anclaje, una cincha de color, dos cintas con hebilla y dos asas con estribo.
    aro((0, 0, 1.02), (0, 1, .5), .022, .005, 'cromo'); cinta([(0, 0, 1.0), (0, 0, .95), (0, 0, .88)], .036, .005, 'acento', (1, 0, 0), False); caja((.030, .042, .038), (0, 0, .872), 'acero', .006); aro((0, 0, .838), (0, 1, 0), .020, .005, 'cromo')
    for s in (1, -1):
        a, b = V((s * .010, 0, .825)), V((s * .185, 0, .40)); cinta([a, a.lerp(b, .5), b], .034, .0045, 'mate', (1, 0, 0), False); u = (b - a).normalized()
        for t, m, L in ((.36, 'acero', .030), (.68, 'acento', .016)): q = a.lerp(b, t); viga(q - u * L / 2, q + u * L / 2, .014, .046, m, .003, (1, 0, 0))
        h = b + V((0, 0, -.12))
        for y in (.055, -.055): tubo([b, h + V((0, y, .0))], .0040, 'soganegra')
        with en(tuple(h)): agarre((0, -.062, 0), (0, .062, 0), .0165)
        tubo([h + V((0, .040, -.012)), h + V((0, .050, -.06)), h + V((0, 0, -.105)), h + V((0, -.050, -.06)), h + V((0, -.040, -.012))], .0055, 'mate', .045)
@pieza(-14, 34)
def JumpRope():
    # Cable en tres vueltas y dos mangos con rodamiento.
    n = 330; c = [V(((.150 + .007 * math.sin(i * .05)) * math.cos(-1.2 + 2 * pi * i / 110), (.105 + .006 * math.cos(i * .06)) * math.sin(-1.2 + 2 * pi * i / 110) + .05, .005 + .0042 * i / 110)) for i in range(n)]
    A, B = V((-.012, -.095, .017)), V((.105, -.065, .017)); da, db = V((-.80, -.62, 0)).normalized(), V((1, -.20, 0)).normalized()
    tubo(curva([A, A - da * .035 + V((0, 0, .004)), c[0]] + c[4::6] + [B - db * .05 + V((0, .012, .012)), B], 6), .0036, 'acento')
    for p, d in ((A, da), (B, db)): cil(p - d * .004, p + d * .018, .0075, 'cromo', .002); torno([(0, 0), (.011, 0), (.0135, .02), (.0125, .07), (.0150, .125), (.0165, .135), (.0165, .140), (0, .140)], p + d * .014, d, 'mate', fil=.004); cil(p + d * .030, p + d * .042, .0148, 'acento', .002); cil(p + d * .150, p + d * .158, .0125, 'acento', .003)
@pieza(-20, 27)
def BattleRopes():
    # Una sola cuerda gruesa: el rollo baja en espiral y las dos puntas salen por delante.
    n = 300; R = .036; g = lambda i: -pi / 2 - 2 * pi * (n - i) / 100; r = lambda i: 1 - .13 * (((n - i) / 100) % 2 > 1) * 1.0
    c = [V((.36 * math.cos(g(i)), .30 * math.sin(g(i)) + .20, R + .066 * (n - i) / 100)) for i in range(n + 1)]
    soga(c + curva([V((0, -.10, R)), V((.14, -.115, R)), V((.30, -.20, R))])[1:], R, 'soganegra'); soga(curva([V((-.47, .10, R)), V((-.40, -.17, R)), V((-.15, -.30, R)), V((.08, -.345, R)), V((.24, -.36, R))]), R, 'soganegra')
    for a, d in ((V((.28, -.205, R + .004)), V((1, .22, 0)).normalized()), (V((.22, -.366, R + .004)), V((1, .30, 0)).normalized())): cil(a, a + d * .36, .040, 'mate', .006); cil(a - d * .006, a + d * .03, .043, 'acento', .005); cil(a + d * .34, a + d * .372, .043, 'acento', .008)
@pieza(-10, 14)
def ClimbingRope():
    # Placa de techo, grillete, casquillos de color y el resto enrollado en el suelo.
    R = .024; caja((.26, .10, .016), (0, 0, 1.30), 'negro', .004)
    for x in (-.10, .10): tornillo((x, 0, 1.292), (0, 0, -1), .014)
    tubo([(-.018, 0, 1.29), (-.018, 0, 1.235), (.018, 0, 1.235), (.018, 0, 1.29)], .006, 'cromo', .015); aro((0, 0, 1.225), (1, 0, 0), .016, .005, 'cromo'); cil((0, 0, 1.12), (0, 0, 1.21), .034, 'acento', .006)
    soga([(0, 0, 1.13), (0, 0, .7), (0, 0, .22)], R, 'soga'); cil((0, 0, .20), (0, 0, .26), .033, 'acento', .006)
    def vuelta(i): k = i / 90; f = 1 if k < 2 else 3 - k if k < 3 else 0; q = .115 + .050 * k if k < 2.4 else .235 - .050 * (k - 2.4); return V((q * math.cos(-.6 + 2 * pi * k), q * math.sin(-.6 + 2 * pi * k), R + (.046 * (1 - k / 3) * 1.6 if k < 3 else 0)))
    soga(curva([V((0, 0, .21)), V((.008, 0, .165)), V((.05, -.025, .118))], 8) + [vuelta(i) for i in range(10, 225)], R, 'soga')
@pieza(6, 14)
def Dowel():
    # Tres palos de madera cruzados, con conteras de goma y marcas de color.
    for a, b in (((-.17, -.10, .015), (.06, .05, 1.0)), ((.20, -.09, .015), (-.09, .02, .97)), ((.0, .17, .015), (-.045, -.07, 1.02))):
        a, b = V(a), V(b); d = (b - a).normalized(); cil(a, b, .0150, 'madera', .002)
        for p, q in ((a, a + d * .05), (b - d * .05, b)): cil(p, q, .0185, 'goma', .005)
        for t in (.33, .67): cil(a.lerp(b, t) - d * .006, a.lerp(b, t) + d * .006, .0156, 'acento', .0005)
@pieza(-14, 13)
def Pole():
    # Poste fijo para agarrarse y, al lado, un bastón de marcha: los dos usos que le da la app.
    torno([(0, 0), (.185, 0), (.19, .008), (.19, .018), (.175, .026), (0, .028)], (0, 0, 0), (0, 0, 1), 'negro', 96); aro((0, 0, .025), (0, 0, 1), .150, .004, 'acento')
    cil((0, 0, .02), (0, 0, 1.0), .024, 'cromo', .003); cil((0, 0, .026), (0, 0, .055), .040, 'acero', .006); agarre((0, 0, .40), (0, 0, .88), .034); bola((0, 0, 1.015), .034, 'cromo')
    a, b = V((.27, -.02, .02)), V((.045, .0, .93)); d = (b - a).normalized(); cil(a, a + d * .06, .006, 'acero'); torno([(.004, 0), (.034, .006), (.034, .010), (.006, .016)], a + d * .06, d, 'mate'); cil(a + d * .05, a + d * .46, .0075, 'gris'); cil(a + d * .44, a + d * .78, .0095, 'negro'); cil(a + d * .43, a + d * .47, .0125, 'acento', .003)
    torno([(0, 0), (.012, 0), (.0165, .02), (.0135, .06), (.016, .10), (.021, .135), (.018, .155), (0, .162)], a + d * .77, d, 'mate', fil=.004); cinta(curva([a + d * .89, a + d * .86 + V((.05, -.01, -.02)), a + d * .74 + V((.055, -.01, -.02)), a + d * .82 + V((.02, -.01, 0))], 10), .014, .0018, 'acentog', (0, 1, 0), True)
@pieza(-38, 22)
def FoamRoller():
    # Tubo de color por dentro y funda de goma con tacos en rejilla irregular.
    R, L = .066, .33
    with en((0, 0, R + .008)):
        torno([(.046, -L / 2), (.046, L / 2), (.052, L / 2), (.052, -L / 2)], (0, 0, 0), (0, 1, 0), 'acento', 96, True, .002); torno([(.0515, -L / 2 + .002), (R, -L / 2 + .002), (R, L / 2 - .002), (.0515, L / 2 - .002)], (0, 0, 0), (0, 1, 0), 'goma', 96, True, .004)
        N = 14; w = 2 * pi * R / N
        for i in range(N):
            y = -L / 2 + .010; a = 2 * pi * i / N; k = i % 3
            while y < L / 2 - .016:
                l = min((.026, .046, .026, .062)[k % 4], L / 2 - .008 - y); k += 1; c = V((math.sin(a) * (R + .003), y + l / 2, math.cos(a) * (R + .003))); caja((w * .80, l - .005, .012), c, 'goma', .003, R=base((math.sin(a), 0, math.cos(a)), (0, 1, 0))); y += l
@pieza(10, 24)
def Slider():
    # Dos discos: uno tumbado y otro de pie; cara lisa con dos surcos.
    def uno(m): torno([(0, .012), (.030, .012), (.052, .013), (.075, .016), (.084, .018), (.0895, .013), (.090, .006), (.086, 0), (0, 0)], (0, 0, 0), (0, 0, 1), m, 128, fil=.004); [aro((0, 0, z), (0, 0, 1), r, .0012, 'acero', 96) for r, z in ((.030, .0122), (.044, .0127))]
    uno('acento')
    with en((-.015, .100, .088), (78, 0, 8)): uno('negro')
@pieza(-30, 17)
def Towel():
    # Dos toallas dobladas con cinta de color y otra enrollada encima.
    def doblada(z, m, w=.36, d=.235, t=.020):
        for i in range(4): bulto((w - .004 * (i % 2), d, t * 1.10), (0, 0, z + t * (i + .5)), m, .16, nu=120, nv=24)
        x = -.075; cinta(filete([(x, -d / 2 - .006, z + .001), (x, -d / 2 - .006, z + 4 * t + .003), (x, d / 2 + .006, z + 4 * t + .003), (x, d / 2 + .006, z + .001)], .010, cerrado=True), .030, .0022, 'acento', (1, 0, 0))
    doblada(0, 'tela'); doblada(.084, 'telag'); n = 420; vueltas = 5.2
    esp = [V((0, (.010 + .0112 * vueltas * i / n) * math.cos(2 * pi * vueltas * i / n - 1.9), (.010 + .0112 * vueltas * i / n) * math.sin(2 * pi * vueltas * i / n - 1.9))) for i in range(n)]
    with en((.0, .01, .167 + .071), (0, 0, 10)): cinta(esp, .34, .0100, 'tela', (1, 0, 0), False)
@pieza(-24, 13)
def Backpack():
    # Cuerpo, dos bolsillos con cremallera, asa, tirantes, hebillas y etiqueta.
    bulto((.31, .19, .47), (0, 0, .235), 'tela', .42); FICHA['tela2'] = dict(FICHA['tela'], c=(.050, .047, .046))
    for z, h, w in ((.315, .135, .225), (.130, .190, .240)):
        bulto((w, .085, h), (0, -.092, z), 'tela2', .34); q = [(-w * .40, -.130, z + h * .32), (0, -.1375, z + h * .345), (w * .40, -.130, z + h * .32)]; tubo(curva(q), .0040, 'acento'); caja((.006, .004, .028), (w * .40, -.134, z + h * .32 - .014), 'acero', .0015)
    caja((.066, .005, .026), (.0, -.1365, .115), 'acento', .002); tubo([(-.045, .0, .455), (-.045, .0, .505), (.045, .0, .505), (.045, .0, .455)], .0085, 'tela2', .035)
    for s in (1, -1):
        cinta(curva([(s * .085, .080, .45), (s * .115, .125, .40), (s * .125, .150, .27), (s * .140, .115, .12), (s * .135, .070, .05)]), .052, .012, 'tela2', (1, 0, 0), False)
        for z in (.27, .12): cinta([(s * .158, .050, z), (s * .162, 0, z), (s * .150, -.070, z)], .016, .003, 'mate', cerrado=False); caja((.010, .026, .024), (s * .165, -.012, z), 'acero', .003)

# ---------- muebles de casa ----------
@pieza(-28, 17)
def Chair():
    # Cuatro patas de tubo; las de atrás suben y sujetan el respaldo.
    for s in (1, -1): tubo([(s * .195, -.19, .0), (s * .175, -.165, .44)], .0125, 'negro'); tubo([(s * .200, .225, .0), (s * .178, .175, .45), (s * .172, .245, .86)], .0125, 'negro', .12); cil((s * .1958, -.1905, 0), (s * .1935, -.188, .022), .0165, 'goma'); cil((s * .200, .2255, 0), (s * .199, .222, .022), .0165, 'goma'); cil((s * .172, .245, .858), (s * .1717, .246, .868), .0150, 'goma'); tubo([(s * .179, -.17, .415), (s * .181, .18, .415)], .010, 'negro')
    tubo([(-.187, -.18, .19), (.187, -.18, .19)], .0085, 'acento'); caja((.42, .40, .026), (0, -.005, .452), 'madera', .012)
    n = 25; v = []
    for i in range(n):
        x = -.20 + .40 * i / (n - 1); y = .232 + .028 * (1 - (x / .20) ** 2)
        for a, b in ((-.007, .60), (.007, .60), (.007, .80), (-.007, .80)): v.append((x, y + a + (b - .60) * .17, b))
    o = malla(v, [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), (n * 4 - 4, n * 4 - 3, n * 4 - 2, n * 4 - 1)], 'madera', ang=40); q = o.modifiers.new('b', 'BEVEL'); q.width = .004; q.segments = 3; q.limit_method = 'ANGLE'
    for s in (1, -1):
        for z in (.65, .75): tornillo((s * .172, .213 + (z - .6) * .17, z), (0, -1, 0), .007)
@pieza(-34, 22)
def Box():
    # Cajón de contrachapado: seis tableros, asas caladas de verdad y tornillos.
    w, d, h, t = .60, .48, .50, .018
    caja((w - .01, d - .01, h - .02), (0, 0, h / 2), 'mortero', 0)
    for s in (1, -1):
        for ax in (0, 1):
            tam, c, asa = (((w, t, h - t), (0, s * (d - t) / 2, (h - t) / 2), (.13, .1, .036)) if ax else ((t, d - 2 * t - .002, h - t), (s * (w - t) / 2, 0, (h - t) / 2), (.1, .13, .036)))
            o = caja(tam, c, 'madera', 0, eje=0 if ax else 1); k = caja(asa, (c[0], c[1], .355), 'mortero', .017, seg=6, cuenta=False); k.hide_render = True; k.display_type = 'WIRE'; q = o.modifiers.new('a', 'BOOLEAN'); q.object = k; q.operation = 'DIFFERENCE'; q.solver = 'EXACT'; q = o.modifiers.new('b', 'BEVEL'); q.width = .002; q.segments = 3; q.limit_method = 'ANGLE'; q.harden_normals = True
        for x in (-w / 2 + .012, w / 2 - .012):
            for z in (.06, .19, .32, .44): tornillo((x, s * d / 2, z), (0, s, 0), .005)
    caja((w + .004, d + .004, t), (0, 0, h - t / 2), 'madera', .003); texto('60', .085, (0, -d / 2 - .0006, .17), (0, -1, 0), 'mate')
@pieza(-24, 12)
def Wall():
    # Trozo de pared de ladrillo a matajunta, con rodapié y una línea de color a la altura del pecho.
    lw, lh, g = .24, .095, .010; W, H = 6, 14; caja((W * (lw + g) - g, .10, H * (lh + g)), (0, .062, H * (lh + g) / 2), 'mortero', 0)
    for j in range(H):
        x, z = 0, j * (lh + g) + lh / 2 + g / 2; fin = W * (lw + g) - g; x = 0
        L = [lw] * W if j % 2 == 0 else [lw / 2 - g / 2] + [lw] * (W - 1) + [lw / 2 - g / 2]
        for l in L: caja((l, .10, lh), (x + l / 2 - fin / 2, .055 + random.uniform(-.004, .004), z), 'acento' if j == 9 else 'ladrillo', .005, eje=0); x += l + g
    caja((W * (lw + g) + .01, .018, .09), (0, -.012, .045), 'negro', .004)
@pieza(-30, 21)
def AbWheel():
    # Dos ruedas de goma juntas, buje de color, eje de acero y dos puños.
    R = .092
    with en((0, 0, R)):
        cil((-.17, 0, 0), (.17, 0, 0), .010, 'cromo')
        for s in (1, -1):
            c = s * .021; torno([(.060, -.017), (R - .008, -.017), (R, -.010), (R, .010), (R - .008, .017), (.060, .017)], (c, 0, 0), (1, 0, 0), 'goma', 120, True, .003)
            for i in range(36): a = 2 * pi * i / 36; caja((.026, .006, .004), (c, (R + .0006) * math.sin(a), (R + .0006) * math.cos(a)), 'goma', .0012, R=base((0, math.sin(a), math.cos(a)), (0, math.cos(a), -math.sin(a))))
            torno([(.0105, -.014), (.061, -.014), (.061, .014), (.0105, .014)], (c, 0, 0), (1, 0, 0), 'acento', 96, True, .003); torno([(.030, 0), (.050, 0), (.050, .004), (.030, .004)], (c + s * .013, 0, 0), (s, 0, 0), 'mate', 72, True, .001); cil((s * .034, 0, 0), (s * .050, 0, 0), .020, 'acero', .003)
            torno([(0, 0), (.0155, 0), (.0185, .012), (.0155, .045), (.0175, .085), (.0200, .112), (.0180, .122), (0, .122)], (s * .055, 0, 0), (s, 0, 0), 'mate', fil=.004)
            for x in (.075, .088, .101, .114, .127): aro((s * x, 0, 0), (1, 0, 0), .0166, .0016, 'goma', 48)
            cil((s * .173, 0, 0), (s * .180, 0, 0), .0165, 'acento', .003)

# ---------- estructuras ----------
@pieza(-36, 19)
def Bench():
    # Un larguero, dos pies, asiento y respaldo inclinable con cremallera de posiciones.
    pie(-.50, -.21, .21); pie(.56, -.25, .25); viga((-.50, 0, .085), (.56, 0, .085), .06, .06, 'negro'); viga((-.44, 0, .08), (-.44, 0, .40), .06, .06, 'negro')
    caja((.36, .30, .062), (-.35, 0, .445), 'cuero', .022); caja((.34, .26, .014), (-.35, 0, .408), 'mate', .003); viga((-.50, 0, .390), (-.10, 0, .390), .05, .04, 'negro')
    a, b = V((-.145, 0, .455)), V((.255, 0, 1.12)); d = (b - a).normalized(); n = V((-d.z, 0, d.x)); caja((.300, .062, (b - a).length), (a + b) / 2, 'cuero', .022, R=base(d, n)); viga(a - n * .055, b - n * .055 - d * .12, .05, .04, 'negro'); caja((.22, .012, (b - a).length * .92), (a + b) / 2 - n * .035, 'mate', .003, R=base(d, n))
    cil((-.135, -.09, .395), (-.135, .09, .395), .016, 'acero'); p = a.lerp(b, .60) - n * .075
    for s in (1, -1): viga(p + V((0, s * .035, 0)), V((.30, s * .035, .125)), .010, .035, 'acero', .002)
    for i in range(6): caja((.012, .085, .045), (.16 + i * .055, 0, .130), 'acero', .003, (0, -28, 0))
    for y in (-.151, .151): caja((.30, .003, .006), (-.35, y, .436), 'acento', .001)
    tubo([(.59, -.05, .09), (.66, -.05, .15), (.66, .05, .15), (.59, .05, .09)], .010, 'acero', .02)
@pieza(-32, 18)
def DipBars():
    # Dos caballetes de tubo iguales, con refuerzo y puño almohadillado.
    for x in (-.29, .29):
        tubo([(x, -.30, .03), (x, -.27, .80), (x, .27, .80), (x, .30, .03)], .019, 'negro', .10); tubo([(x, -.291, .26), (x, .291, .26)], .012, 'negro'); agarre((x, -.155, .80), (x, .155, .80), .0245)
        for y in (-.30, .30):
            cil((x - .18, y, .022), (x + .18, y, .022), .020, 'negro')
            for s in (1, -1): cil((x + s * .165, y, .022), (x + s * .195, y, .022), .0225, 'goma', .005)
@pieza(-30, 20, pared=.36, aire=.90)
def PullupBar():
    # Dos escuadras a la pared y barra con agarres ancho, recto y neutro.
    for s in (1, -1):
        x = s * .33; caja((.085, .010, .27), (x, .352, -.03), 'negro', .006); viga((x, .35, .05), (x, .0, .05), .045, .045, 'negro'); viga((x, .345, -.13), (x, .10, .03), .035, .030, 'negro')
        for z in (.085, -.145): tornillo((x, .346, z), (0, -1, 0), .013)
        cil((x - .03, 0, .05), (x + .03, 0, .05), .027, 'cromo', .005)
        tubo([(x, 0, .05), (s * .43, 0, .05), (s * .60, -.03, -.045)], .0155, 'cromo', .05); a = V((s * .445, -.002, .043)); agarre(V((s * .462, -.004, .033)), V((s * .612, -.032, -.052)), .021); agarre((s * .30, 0, .05), (s * .185, 0, .05), .021)
        cil((s * .11, .0, .05), (s * .11, -.03, .05), .017, 'cromo'); agarre((s * .11, -.03, .05), (s * .11, -.16, .05), .021)
    cil((-.33, 0, .05), (.33, 0, .05), .0155, 'cromo')
def jaula(x, y, z, w=.065):
    viga((x, y, .0), (x, y, z), w, w, 'negro')
@pieza(-30, 12)
def SquatRack():
    # Jaula de cuatro postes agujereados, barras de seguridad, soportes y barra cargada.
    H, X, Y = 1.62, .48, .34
    for s in (1, -1):
        for y in (-Y, Y):
            jaula(s * X, y, H)
            for i in range(17): z = .22 + i * .078; cil((s * X, y - .0335, z), (s * X, y - .0320, z), .0085, 'mortero', .0003); cil((s * (X + .032), y, z), (s * (X + .0335), y, z), .0085, 'mortero', .0003)
        viga((s * X, -Y - .18, .03), (s * X, Y + .10, .03), .065, .06, 'negro'); viga((s * X, -Y, H - .03), (s * X, Y, H - .03), .06, .06, 'negro'); viga((s * X, -Y - .03, .74), (s * X, Y + .03, .74), .045, .045, 'acero'); caja((.07, .035, .072), (s * X, -Y - .185, .036), 'goma', .006)
        viga((s * X, -Y - .035, 1.115), (s * X, -Y - .115, 1.115), .05, .022, 'acento'); caja((.05, .016, .075), (s * X, -Y - .113, 1.142), 'acento', .005); caja((.075, .012, .13), (s * X, -Y - .038, 1.13), 'acento', .004)
    viga((-X, Y, .06), (X, Y, .06), .05, .05, 'negro'); viga((-X, Y, H - .03), (X, Y, H - .03), .06, .06, 'negro'); cil((-X, -Y, H - .03), (X, -Y, H - .03), .017, 'cromo')
    barra((0, -Y - .078, 1.141), (1, 0, 0), [(.20, .050, '20'), (.20, .050, '20')], L=1.75, manga=.30)
@pieza(-32, 13)
def SmithMachine():
    # Marco con dos guías de acero; la barra sube por ellas con carros de color.
    H, X = 1.72, .50
    for s in (1, -1):
        viga((s * X, .10, 0), (s * X, .10, H), .075, .075, 'negro'); viga((s * X, -.42, .03), (s * X, .40, .03), .07, .06, 'negro'); caja((.076, .035, .072), (s * X, -.425, .036), 'goma', .006); cil((s * X, -.04, .06), (s * X, -.04, H - .06), .0135, 'cromo')
        for z in (.13, H - .09): viga((s * X, .07, z), (s * X, -.065, z), .05, .035, 'negro')
        for i in range(12): z = .32 + i * .10; tubo([(s * X, .062, z), (s * X, .030, z), (s * X, .030, z + .022)], .0055, 'acero', .008)
        caja((.075, .085, .115), (s * X, -.045, 1.02), 'acento', .014); cil((s * X, -.04, .42), (s * X, -.04, .47), .027, 'goma', .008); cil((s * X, -.04, .945), (s * X, -.04, 1.095), .023, 'acero')
    viga((-X, .10, H - .03), (X, .10, H - .03), .07, .07, 'negro'); viga((-X, .36, .03), (X, .36, .03), .06, .06, 'negro'); barra((0, -.075, 1.02), (1, 0, 0), [(.20, .050, '20'), (.155, .038, '10')], L=1.70, manga=.27)
@pieza(-30, 14)
def HomeMultiGym():
    # Torre de poleas: bastidor, placas con guías, dos poleas arriba, cable y asa.
    H = 1.85
    for x in (-.30, .10): viga((x, 0, .05), (x, 0, H), .06, .08, 'negro')
    for x in (-.30, .10): viga((x, -.30, .03), (x, .28, .03), .065, .06, 'negro'); caja((.07, .035, .072), (x, -.305, .036), 'goma', .006)
    viga((-.33, 0, H), (.62, 0, H), .07, .075, 'negro'); viga((-.30, 0, .09), (.10, 0, .09), .06, .06, 'negro'); pila_pesas((-.10, 0, .13), .27, .13, 20, .031, 8)
    for x in (-.19, -.01): cil((x, 0, .12), (x, 0, H - .03), .009, 'cromo')
    cil((-.10, 0, .74), (-.10, 0, 1.0), .012, 'cromo'); tubo([(-.10, 0, 1.0), (-.10, 0, 1.70)], .0035, 'soganegra')
    for x in (-.055, .515): polea((x, 0, H - .105), (0, 1, 0), .052); [caja((.035, .006, .11), (x, s * .024, H - .075), 'negro', .003) for s in (1, -1)]
    tubo([(-.055, 0, H - .053), (.515, 0, H - .053)], .0035, 'soganegra'); tubo([(.567, 0, H - .105), (.567, 0, 1.24)], .0035, 'soganegra'); aro((.567, 0, 1.222), (0, 1, 0), .014, .004, 'cromo'); p = V((.567, 0, 1.21))
    for s in (1, -1): cinta([p, p + V((0, s * .062, -.13))], .020, .004, 'mate', (1, 0, 0), False)
    agarre((.567, -.070, 1.07), (.567, .070, 1.07), .016)
@pieza(38, 15)
def CommercialMachine():
    # Prensa de pecho sentado: placas detrás, asiento, respaldo y dos brazos con giro.
    H = 1.62; viga((-.42, 0, .03), (.62, 0, .03), .07, .06, 'negro'); pie(.62, -.28, .28, .065, .055); pie(-.42, -.30, .30, .065, .055)
    for y in (-.20, .20): viga((-.42, y, .05), (-.42, y, H), .055, .05, 'negro')
    viga((-.42, -.20, H - .02), (-.42, .20, H - .02), .05, .055, 'negro'); viga((-.12, 0, .05), (-.12, 0, H - .02), .07, .07, 'negro'); viga((-.42, 0, H - .02), (-.12, 0, H - .02), .05, .055, 'negro')
    with en((-.42, 0, 0), (0, 0, 90)): pila_pesas((0, 0, .08), .27, .11, 19, .030, 9)
    for y in (-.09, .09): cil((-.42, y, .07), (-.42, y, H - .04), .009, 'cromo')
    tubo([(-.42, 0, .66), (-.42, 0, H - .06)], .0035, 'soganegra'); viga((.22, 0, .05), (.22, 0, .46), .06, .06, 'negro'); viga((-.12, 0, .30), (.22, 0, .30), .05, .05, 'negro')
    caja((.36, .32, .065), (.20, 0, .49), 'cuero', .024); caja((.065, .28, .62), (.0, 0, .90), 'cuero', .024, (0, -8, 0)); caja((.055, .20, .13), (-.052, 0, 1.31), 'cuero', .022, (0, -8, 0)); viga((-.12, 0, .78), (-.02, 0, .78), .05, .05, 'negro'); viga((-.12, 0, 1.10), (-.05, 0, 1.10), .05, .05, 'negro')
    cil((-.06, -.30, H - .08), (-.06, .30, H - .08), .020, 'cromo'); viga((-.12, 0, H - .08), (-.06, 0, H - .08), .07, .07, 'negro')
    for s in (1, -1):
        y = s * .30; cil((-.06, y - .028, H - .08), (-.06, y + .028, H - .08), .045, 'acento', .008); tubo([(-.06, y, H - .08), (.30, y * 1.15, H - .14), (.42, y * 1.15, .98)], .020, 'negro', .14); agarre((.42, y * 1.17, .99), (.42, y * .55, .99), .021)
@pieza(-34, 16)
def Sled():
    # Dos patines curvados, bastidor, poste para discos, dos postes de empuje y argolla.
    for s in (1, -1):
        y = s * .26; tubo([(-.50, y, .030), (.42, y, .030), (.62, y, .14)], .028, 'negro', .22); cil((-.505, y, .030), (-.49, y, .030), .030, 'goma'); viga((-.34, y, .05), (-.34, y, 1.02), .055, .055, 'negro'); agarre((-.34, y, .70), (-.34, y, 1.04), .036); viga((-.32, y, .52), (.34, y, .075), .035, .035, 'negro')
        viga((-.34, y, .16), (.36, y, .16), .045, .045, 'negro')
    for x, z in ((-.34, .16), (-.34, .46), (.36, .16)): viga((x, -.26, z), (x, .26, z), .045, .045, 'negro')
    viga((.10, -.26, .16), (.10, .26, .16), .055, .045, 'negro'); cil((.10, 0, .16), (.10, 0, .64), .0245, 'cromo', .004)
    for i in range(4): disco((.10, 0, .213 + i * .052), (0, 0, 1), .205 if i < 3 else .155, .050, '20' if i < 3 else '10', (0, 1, 0))
    cil((.38, 0, .16), (.50, 0, .16), .010, 'acero'); aro((.535, 0, .16), (0, 1, 0), .036, .008, 'acento')

# ---------- cardio ----------
@pieza(-28, 12)
def Bicycle():
    # Cuadro de diamante, dos ruedas con radios, transmisión, manillar curvo y sillín.
    R = .335; A, B = V((-.50, 0, R)), V((.50, 0, R)); P = V((-.08, 0, .275)); S = V((-.235, 0, .80)); H = V((.345, 0, .80)); h = V((.372, 0, .69))
    for c in (A, B):
        aro(c, (0, 1, 0), R - .015, .0155, 'goma', 128); torno([(R - .045, -.010), (R - .026, -.0125), (R - .026, .0125), (R - .045, .010)], c, (0, 1, 0), 'negro', 128, True, .002); cil(c - V((0, .034, 0)), c + V((0, .034, 0)), .014, 'acero', .003)
        for s in (1, -1):
            cil(c + V((0, s * .026, 0)), c + V((0, s * .030, 0)), .023, 'acero', .001)
            for i in range(14): a = 2 * pi * (i + (s > 0) * .5) / 14; g = a + (.45 if i % 2 else -.45); cil(c + V((.021 * math.cos(g), s * .028, .021 * math.sin(g))), c + V(((R - .043) * math.cos(a), 0, (R - .043) * math.sin(a))), .0014, 'acero', .0001, n=8)
    tubo([P, S], .0160, 'acento'); tubo([P, h], .0190, 'acento'); tubo([S - V((-.006, 0, .03)), H - V((0, 0, .01))], .0155, 'acento'); tubo([H + V((-.006, 0, .03)), h + V((.006, 0, -.035))], .0205, 'acento'); cil(P - V((0, .040, 0)), P + V((0, .040, 0)), .024, 'negro', .003)
    for s in (1, -1):
        y = V((0, s * .036, 0)); tubo([P + y * .5, P.lerp(A, .3) + y, A + y], .0090, 'acento', .05); tubo([S + y * .25 - V((0, 0, .02)), S.lerp(A, .25) + y, A + y], .0075, 'acento', .05); tubo([h + V((.006, s * .012, -.04)), h + V((.02, s * .036, -.09)), B + y], .0095, 'negro', .05)
        d = V((0, s * .20, 0)); q = H + V((.085, 0, .045)); tubo([q, q + d, q + d + V((.085, 0, -.005)), q + d + V((.090, 0, -.115)), q + d + V((-.010, 0, -.125))], .0125, 'negro', .055); tubo(curva([q + d + V((.055, 0, .0)), q + d + V((.090, 0, .035)), q + d + V((.110, 0, -.01)), q + d + V((.112, 0, -.075))]), .0075, 'negro')
    cil(S, S + V((-.030, 0, .125)), .0125, 'cromo'); sillin(tuple(S + V((-.03, 0, .145))), .22); tubo([H + V((-.008, 0, .035)), H + V((-.010, 0, .050)), H + V((.085, 0, .045))], .0145, 'negro', .02)
    y = V((0, -.045, 0)); r1, r2 = .088, .034; torno([(r1 * .80, -.002), (r1, -.002), (r1, .002), (r1 * .80, .002)], P + y, (0, 1, 0), 'negro', 72, True); torno([(.012, -.002), (r2, -.002), (r2, .002), (.012, .002)], A + y, (0, 1, 0), 'acero', 48, True)
    for i in range(5): a = 2 * pi * i / 5; cil(P + y, P + y + V((r1 * .85 * math.cos(a), 0, r1 * .85 * math.sin(a))), .0065, 'negro')
    d = (A - P).normalized(); n = V((-d.z, 0, d.x)); a0 = math.atan2(n.z, n.x); arc = lambda c, r, g0, g1: [c + y + V((r * math.cos(g0 + (g1 - g0) * i / 20), 0, r * math.sin(g0 + (g1 - g0) * i / 20))) for i in range(21)]; tubo(arc(P, r1 + .002, a0, a0 + pi) + arc(A, r2 + .002, a0 + pi, a0 + 2 * pi), .0036, 'acero', cerrado=True, res=2)
    for s in (1, -1): u = V((s * .165 * math.cos(-.35), 0, s * .165 * math.sin(-.35))) * -1; b = V((0, s * .058, 0)); viga(P + b * .8, P + b + u, .012, .020, 'negro', .004, (0, 1, 0)); caja((.085, .080, .016), P + b * 1.9 + u, 'mate', .005)
@pieza(-30, 13)
def AirBike():
    # Base en I, tija, rueda de aire, brazos móviles unidos al pedalier, pedales y pantalla.
    pie(-.52, -.23, .23, .07, .055); pie(.55, -.23, .23, .07, .055); viga((-.52, 0, .07), (.55, 0, .07), .06, .06, 'negro'); viga((-.24, 0, .08), (-.34, 0, .74), .062, .055, 'negro'); cil((-.336, 0, .72), (-.362, 0, .89), .0155, 'cromo'); sillin((-.350, 0, .915), .25)
    viga((-.295, 0, .47), (.12, 0, .50), .055, .055, 'negro'); viga((.10, 0, .08), (.16, 0, 1.06), .055, .055, 'negro'); F = V((.42, 0, .56)); ventilador(F, (0, 1, 0), .30, .12); caja((.06, .20, .05), (.44, 0, .085), 'negro', .004)
    for s in (1, -1): viga((.44, s * .085, .08), F + V((0, s * .085, 0)), .012, .045, 'negro'); viga((.13, s * .085, .56), F + V((0, s * .085, 0)), .012, .040, 'negro')
    cil((.13, -.09, .56), (.13, .09, .56), .012, 'negro'); P = V((-.06, 0, .36)); viga((-.27, 0, .30), (.10, 0, .36), .05, .05, 'negro')
    for s in (1, -1):
        cil(P + V((0, s * .035, 0)), P + V((0, s * .062, 0)), .092, 'acento', .010); cil(P + V((0, s * .06, 0)), P + V((0, s * .080, 0)), .026, 'acero', .004); u = V((s * .085, 0, -s * .140)); viga(P + V((0, s * .075, 0)), P + u + V((0, s * .085, 0)), .014, .026, 'acero', .004, (0, 1, 0)); caja((.10, .085, .020), P + u + V((0, s * .135, 0)), 'mate', .006)
        q = V((.05, s * .175, .27)); w = V((0, s * .175, 0)); tubo([q, V((.12, s * .175, .62)), V((.07, s * .18, .98)), V((.02, s * .20, 1.16))], .0155, 'negro', .20); agarre(V((.026, s * .198, 1.14)), V((-.115, s * .205, 1.215)), .0205); cil(V((.05, s * .02, .27)), V((.05, s * .19, .27)), .014, 'acero'); viga(q + V((.012, -s * .02, .07)), P + V((0, s * .078, 0)) + u * .3, .010, .020, 'acero', .003, (0, 1, 0))
    pantalla((.135, 0, 1.155), (-1, -.25, .45), .20, .15)
@pieza(-34, 13)
def CardioMachine():
    # Elíptica: volante detrás, dos bielas, pedales largos, dos brazos y columna con pantalla.
    pie(-.62, -.24, .24, .07, .055); pie(.60, -.24, .24, .07, .055); viga((-.62, 0, .065), (.60, 0, .065), .065, .06, 'negro'); F = V((-.42, 0, .36))
    torno([(0, -.045), (.20, -.045), (.255, -.040), (.27, -.03), (.27, .03), (.255, .040), (.20, .045), (0, .045)], F, (0, 1, 0), 'negro', 128, fil=.010); viga((-.42, 0, .08), (-.42, 0, .16), .06, .07, 'negro')
    for s in (1, -1): aro(F + V((0, s * .043, 0)), (0, 1, 0), .215, .006, 'acento', 128); cil(F, F + V((0, s * .085, 0)), .030, 'acero', .005); [cil(F + V((.12 * math.cos(a), s * .0445, .12 * math.sin(a))), F + V((.12 * math.cos(a), s * .0465, .12 * math.sin(a))), .030, 'mate', .001) for a in [2 * pi * i / 6 for i in range(6)]]
    viga((.44, 0, .07), (.50, 0, 1.36), .075, .070, 'negro'); cil((.485, -.17, .98), (.485, .17, .98), .013, 'cromo')
    for s in (1, -1):
        y = s * .17; u = V((s * .115, 0, s * .055)); viga(F + V((0, s * .075, 0)), F + u + V((0, s * .080, 0)), .016, .032, 'acero', .004, (0, 1, 0)); cil(F + u + V((0, s * .07, 0)), F + u + V((0, s * .19, 0)), .013, 'acero'); a = F + u + V((0, y, 0)); b = V((.40 + s * .05, y, .27 + s * .02)); viga(a, b, .035, .035, 'negro'); m = a.lerp(b, .60)
        ang = math.degrees(math.atan2(b.z - a.z, b.x - a.x)); caja((.36, .135, .026), m + V((0, 0, .032)), 'goma', .010, (0, -ang, 0)); [caja((.30, .006, .004), m + V((0, k * .028, .046)), 'mate', .001, (0, -ang, 0)) for k in (-1.5, -.5, .5, 1.5)]
        tubo([b, V((.485, y, .98)), V((.44 - s * .02, y * 1.12, 1.30)), V((.33 - s * .02, y * 1.28, 1.52))], .0155, 'negro', .16); agarre(V((.425 - s * .02, y * 1.145, 1.335)), V((.325 - s * .02, y * 1.29, 1.53)), .021)
    pantalla((.455, 0, 1.42), (-1, -.25, .50), .23, .17)
@pieza(-36, 15)
def RowingMachine():
    # Raíl largo, asiento con ruedas, reposapiés, rueda de aire, tirador con cadena y pantalla.
    pie(-1.02, -.18, .18, .06, .05); viga((-1.02, 0, .05), (-1.02, 0, .36), .055, .055, 'negro'); viga((-1.06, 0, .385), (.40, 0, .43), .055, .070, 'acero'); viga((-1.05, 0, .345), (.40, 0, .39), .065, .012, 'negro'); pie(.74, -.28, .28, .06, .05); viga((.34, 0, .40), (.74, 0, .05), .06, .06, 'negro'); F = V((.62, 0, .52)); ventilador(F, (0, 1, 0), .285, .13)
    for s in (1, -1): viga((.36, s * .078, .42), F + V((0, s * .078, 0)), .012, .05, 'negro'); viga((.74, s * .078, .05), F + V((0, s * .078, 0)), .012, .045, 'negro')
    c = V((-.50, 0, .475)); caja((.25, .33, .050), c + V((0, 0, .040)), 'cuero', .022); caja((.16, .12, .04), c + V((0, 0, .0)), 'mate', .006)
    for s in (1, -1):
        for x in (-.05, .05): cil(c + V((x, s * .036, -.022)), c + V((x, s * .052, -.022)), .022, 'acento', .004)
        with en((.20, s * .115, .40), (0, -48, 0)): caja((.30, .115, .016), (0, 0, 0), 'negro', .008); cinta(curva([(.05, -.058, 0), (.05, -.045, .050), (.05, .045, .050), (.05, .058, 0)]), .035, .004, 'acento', (1, 0, 0), False); caja((.03, .10, .035), (-.14, 0, .018), 'negro', .008)
    cil((.21, -.17, .37), (.21, .17, .37), .014, 'negro'); tubo([(-.02, 0, .575), F + V((-.26, 0, .055))], .0045, 'acero'); agarre((-.02, -.055, .575), (-.02, -.24, .565), .016); agarre((-.02, .055, .575), (-.02, .24, .565), .016); caja((.05, .12, .035), (-.02, 0, .575), 'negro', .010)
    tubo([(.46, 0, .56), (.40, 0, .92), (.36, 0, 1.0)], .016, 'negro', .08); viga((.45, -.075, .50), (.45, .075, .50), .04, .06, 'negro'); pantalla((.335, 0, 1.04), (-1, -.3, .35), .22, .16)
@pieza(-38, 17)
def Treadmill():
    # Cinta sobre dos rodillos, bordes con línea de color, capota del motor, postes y consola.
    W = .62; z = .16; caja((1.36, .47, .05), (-.02, 0, z), 'mate', .004)
    FICHA['banda'] = dict(c=(.020, .019, .020), r=.75, grano=.9, esc=350); caja((1.44, .44, .012), (-.02, 0, z + .026), 'banda', .004); cil((-.735, -.22, z - .004), (-.735, .22, z - .004), .036, 'banda', .002)
    for s in (1, -1):
        y = s * (W / 2 - .035); caja((1.52, .070, .085), (-.02, y, z), 'negro', .012); caja((1.20, .010, .003), (-.12, y - s * .018, z + .0435), 'acento', .001); caja((.05, .076, .10), (-.77, y, z - .004), 'acero', .012); cil((.55, y - .02, .038), (.55, y + .02, .038), .038, 'goma', .006); caja((.08, .06, .115), (-.60, y, .060), 'goma', .008)
        viga((.70, s * .315, .10), (.80, s * .315, 1.13), .045, .085, 'negro', .012); caja((.20, .055, .15), (.70, s * .318, .12), 'negro', .016); caja((.13, .004, .012), (.70, s * .3465, .155), 'acento', .001)
        tubo([(.78, s * .30, .97), (.62, s * .295, .95), (.46, s * .29, .90)], .0165, 'negro', .06); agarre((.615, s * .295, .949), (.465, s * .29, .902), .021)
    bulto((.27, .56, .15), (.62, 0, .195), 'negro', .35); viga((.80, -.335, 1.12), (.80, .335, 1.12), .07, .09, 'negro', .016); cil((.735, -.29, 1.10), (.735, .29, 1.10), .017, 'mate'); pantalla((.80, 0, 1.30), (-1, 0, .25), .48, .28); viga((.815, 0, 1.12), (.825, 0, 1.24), .06, .03, 'negro')

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; op = dict(x[2:].split('=') for x in a if x.startswith('--') and '=' in x); a = [x for x in a if not x.startswith('--')]
    sal, lado, mu = a[0], int(op.get('lado', 480)), int(op.get('muestras', 160)); lista = a[1:] or list(PIEZAS)
    for n in lista:
        f, az, el, k = PIEZAS[n]; empieza(op.get('tono')); f(); estudio(az, el, **k)
        if '--blend' in sys.argv: bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{sal}/{n}.blend'), compress=True)
        elif '--arcilla' in sys.argv: arcilla(f'{sal}/{n}', lado)
        else: render(f'{sal}/{n}-on.webp', lado, mu, int(op.get('hilos', 3)))
        print('HECHO', n, flush=True)
