// Carga en las articulaciones a partir de las posturas del motor 3D.
// Estática: como si el movimiento fuera lento. Distancias en metros, fuerzas en newtons.
const G = 9.81;
// Peso de cada parte del cuerpo (De Leva, 1996), como fracción del total.
const PART = { foot: 0.0137, shank: 0.0433, thigh: 0.1416, trunk: 0.4346, head: 0.0694, upperArm: 0.0271, forearm: 0.0162, hand: 0.0061 };
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const mid = (a, b) => mix(a, b, 0.5);

/** Pasa una postura del visor (decímetros) a metros y añade el punto lumbar (L5-S1). */
export function body(frame) {
  const j = Object.fromEntries(Object.entries(frame.j).map(([k, p]) => [k, p.map(v => v / 10)]));
  const hip = mid(j['upperleg01.L'], j['upperleg01.R']);
  const up = j.neck01.map((v, i) => v - hip[i]);
  const tilt = Math.atan2(-up[1], up[2]);
  const lumbar = [0, j.spine04[1] - 0.0281 * Math.cos(tilt), j.spine04[2] - 0.0281 * Math.sin(tilt)];
  return { j, hip, tilt, lumbar, weights: frame.p.map(([kind, ...p]) => ({ kind, at: p.map(v => v / 10) })) };
}

const arms = b => ['L', 'R'].flatMap(s => {
  const [sh, el, wr] = [b.j[`upperarm01.${s}`], b.j[`lowerarm01.${s}`], b.j[`wrist.${s}`]];
  return [[PART.upperArm, mix(sh, el, 0.5772)], [PART.forearm, mix(el, wr, 0.4574)], [PART.hand, mix(el, wr, 1.25)]];
});
const above = b => [[PART.trunk, mix(b.hip, b.j.neck01, 0.55)], [PART.head, mix(b.j.neck01, b.j.head, 1.7)], ...arms(b)];
const legs = b => ['L', 'R'].flatMap(s => {
  const [h, k, a] = [b.j[`upperleg01.${s}`], b.j[`lowerleg01.${s}`], b.j[`foot.${s}`]];
  return [[PART.thigh, mix(h, k, 0.4095)], [PART.shank, mix(k, a, 0.4459)], [PART.foot, [a[0], a[1] - 0.04, 0.03]]];
});
const centre = parts => { const m = parts.reduce((n, p) => n + p[0], 0); return { m, y: parts.reduce((n, p) => n + p[0] * p[1][1], 0) / m }; };

const angle = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]); return Math.acos(Math.min(1, Math.max(-1, u.reduce((n, v, i) => n + v * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI; };

/** De pie con los dos pies: giro que frenan tobillo, rodilla y cadera (cada pierna) y la zona lumbar. */
export function lower(frame, mass, kg) {
  const b = body(frame), W = kg * G;
  const wy = b.weights.length ? b.weights.reduce((n, w) => n + w.at[1], 0) / b.weights.length : 0;
  const all = centre([...above(b), ...legs(b)]);
  const y = (all.y * mass + wy * kg) / (mass + kg);
  const half = (mass + kg) * G / 2;
  const [ankle, knee, hip] = ['foot.L', 'lowerleg01.L', 'upperleg01.L'].map(k => b.j[k]);
  const foot = PART.foot * mass * G, shank = PART.shank * mass * G, thigh = PART.thigh * mass * G;
  const footY = ankle[1] - 0.04, shankY = mix(knee, ankle, 0.4459)[1], thighY = mix(hip, knee, 0.4095)[1];
  const Ma = half * (ankle[1] - y) - foot * (ankle[1] - footY);
  const Mk = -(half * (knee[1] - y) - foot * (knee[1] - footY) - shank * (knee[1] - shankY));
  const Mh = half * (hip[1] - y) - foot * (hip[1] - footY) - shank * (hip[1] - shankY) - thigh * (hip[1] - thighY);
  const top = centre(above(b));
  const Ml = top.m * mass * G * (b.lumbar[1] - top.y) + W * (b.lumbar[1] - wy);
  const flex = 180 - angle(hip, knee, ankle), upper = top.m * mass * G + W;
  return { Ma, Mk, Mh, Ml, flex, tilt: b.tilt * 180 / Math.PI, half, upper, mass, shin: Math.abs(Math.atan2(knee[1] - ankle[1], knee[2] - ankle[2])), thighTilt: Math.atan2(Math.abs(hip[1] - knee[1]), hip[2] - knee[2]) };
}

// Compresión: intervalo entre "solo los músculos imprescindibles" y "además aprietan los contrarios".
const table = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, c] = p[i - 1], [d, e] = p[i]; return c + (e - c) * (x - a) / (d - a); } return p.at(-1)[1]; };
const QUAD = [[0, 0.047], [30, 0.0465], [40, 0.039], [60, 0.033], [90, 0.028], [120, 0.024]];
const TENDON = [[0, 1], [30, 1], [60, 0.8], [90, 0.65], [120, 0.55]];
const patella = x => (0.462 + 0.00147 * x - 3.84e-5 * x * x) / (1 - 0.0162 * x + 1.55e-4 * x * x - 6.98e-7 * x ** 3);
const CASES = [{ glute: 0.07, hamHip: 0.07, ham: 0, rectus: 0, quad: 1, achilles: 0.054, back: 0.06, brace: 1 }, { glute: 0.055, hamHip: 0.06, ham: 0.35, rectus: 0.15, quad: 0.9, achilles: 0.044, back: 0.047, brace: 1.25 }];

export function compression(m) {
  const wk = m.half - (PART.foot + PART.shank) * m.mass * G, wa = m.half - PART.foot * m.mass * G, wh = wk - PART.thigh * m.mass * G;
  const cos = Math.cos(m.shin);
  const runs = CASES.map(c => {
    const calf = Math.max(m.Ma, 0) / c.achilles, gast = calf * 0.35, arm = table(QUAD, m.flex) * c.quad;
    let q = 0, h = 0, g = 0;
    for (let n = 0; n < 60; n++) {
      const need = Math.max(m.Mh + c.rectus * q * 0.04, 0);
      h = Math.max(c.ham * need / c.hamHip, (-m.Mk - gast * 0.02) / 0.035, 0);
      g = Math.max(need - h * c.hamHip, 0) / c.glute;
      q = 0.5 * q + 0.5 * Math.max(m.Mk + h * 0.035 + gast * 0.02, 0) / arm;
    }
    if (m.Mk + gast * 0.02 + h * 0.035 < 1e-6) q = 0;
    const along = g + h + c.rectus * q + Math.max(-m.Mh, 0) / 0.04;
    return { tobillo: c.brace * calf + wa * cos, rodilla: c.brace * (q * table(TENDON, m.flex) * 0.97 + h * Math.max(Math.cos(m.flex * 0.9 * Math.PI / 180), 0) + gast) + wk * cos,
      rotula: c.brace * patella(m.flex) * q, cadera: Math.hypot(c.brace * along + wh * Math.cos(m.thighTilt), wh * Math.sin(m.thighTilt)), lumbar: c.brace * Math.abs(m.Ml) / c.back + m.upper * Math.cos(m.tilt * Math.PI / 180) };
  });
  return Object.fromEntries(Object.keys(runs[0]).map(k => [k, runs.map(r => r[k]).sort((a, b) => a - b)]));
}

/** Codo y hombro con peso libre en la mano: distancia horizontal al peso y giro (cada brazo). */
export function upperLimb(frame, mass, kg) {
  const b = body(frame);
  const one = b.weights.length === 1;
  const shared = one && Math.abs(b.weights[0].at[0]) < 0.06;
  const side = one && !shared && b.weights[0].at[0] < 0 ? 'R' : 'L';
  const [sh, el, wr] = [`upperarm01.${side}`, `lowerarm01.${side}`, `wrist.${side}`].map(k => b.j[k]);
  const piece = one ? b.weights[0].at : b.weights.reduce((a, w) => (Math.abs(w.at[0] - wr[0]) < Math.abs(a[0] - wr[0]) ? w.at : a), b.weights[0].at);
  const at = shared && b.weights[0].kind === 2 ? [wr[0], piece[1], piece[2]] : piece;
  const force = kg * G / (one && !shared ? 1 : 2);
  const turn = (joint, parts) => { let x = force * (at[0] - joint[0]), y = force * (at[1] - joint[1]); for (const [m, p] of parts) { x += m * mass * G * (p[0] - joint[0]); y += m * mass * G * (p[1] - joint[1]); } return Math.hypot(x, y); };
  const low = [[PART.forearm, mix(el, wr, 0.4574)], [PART.hand, mix(el, wr, 1.25)]];
  const lever = joint => Math.hypot(at[0] - joint[0], at[1] - joint[1]);
  const only = one && !shared ? side : null;
  return { codo: { side: only, turn: turn(el, low), lever: lever(el) }, hombro: { side: only, turn: turn(sh, [...low, [PART.upperArm, mix(sh, el, 0.5772)]]), lever: lever(sh) } };
}

const FREE = ['Bodyweight', 'Barbell', 'Dumbbell', 'Squat Rack', 'Weight Plate'];
const FAST = /salt|jump|swing|cargad|arranc|snatch|clean|thruster|correr|skipping|explosiv|envi[oó]n|push press|jerk|tir[oó]n alto|bal[ií]stic|rebote|burpee|escalador|turco|man maker|devil/i;
// Peso apoyado en el cuerpo, o codo apoyado: la mano no lo sostiene en el aire.
const RESTED = /puente|hip thrust|empuje de cadera|talones|tal[oó]n|muñeca|pronaci|hiperext/i;
const ARM_RESTED = /predicador|scott|concentrad|araña/i;
const range = v => Math.max(...v) - Math.min(...v);

/** Qué se puede calcular con honradez en este ejercicio. */
export function scope(ex, frames) {
  if (FAST.test(ex.name)) return { why: 'Es un movimiento rápido y este cálculo solo vale para movimientos lentos.' };
  const loaded = ex.equipment.some(e => ['Barbell', 'Dumbbell', 'Weight Plate'].includes(e));
  const n = frames[0].p.length;
  if (loaded && !n) return { why: 'El motor no guarda dónde está el peso en este ejercicio.' };
  const col = (k, i) => frames.map(f => f.j[k][i]);
  const planted = ['foot.L', 'foot.R'].every(k => range(col(k, 0)) < 0.3 && range(col(k, 1)) < 0.3 && Math.max(...col(k, 2)) < 0.6);
  const even = frames.every(f => Math.abs(f.j['foot.L'][1] - f.j['foot.R'][1]) < 0.4 && Math.abs(f.j['lowerleg01.L'][2] - f.j['lowerleg01.R'][2]) < 0.4);
  const free = ex.equipment.every(e => FREE.includes(e));
  const handsFree = loaded || frames.every(f => f.j['wrist.L'][2] > 1.5 && f.j['wrist.R'][2] > 1.5);
  const centred = frames.every(f => !f.p.length || Math.abs(f.p.reduce((t, p) => t + p[1], 0) / f.p.length) < 0.6);
  const upright = frames.some(f => f.j['upperleg01.L'][2] > 7) && frames.every(f => f.j['upperleg01.L'][2] > 2 && Math.abs(f.j['upperleg01.L'][1] - f.j['foot.L'][1]) < 3.5);
  const standing = planted && even && free && handsFree && centred && upright;
  const near = frames.every(f => f.p.every(p => ['L', 'R'].some(k => Math.hypot(p[2] - f.j[`wrist.${k}`][1], p[3] - f.j[`wrist.${k}`][2]) < 1.6)));
  const onTrunk = n === 1 && frames[0].p[0][0] === 2 && range(frames.map(f => Math.hypot(f.p[0][2] - f.j['upperarm01.L'][1], f.p[0][3] - f.j['upperarm01.L'][2]))) < 0.4;
  const hands = n > 0 && n <= 2 && near && !onTrunk && !RESTED.test(ex.name) && ex.equipment.every(e => [...FREE, 'Bench', 'Chair', 'Box'].includes(e));
  return standing || hands ? { standing, hands, shoulder: hands && !ARM_RESTED.test(ex.name), pieces: n } : { why: 'Hay apoyos, cables o máquinas cuya fuerza no conocemos.' };
}

/** Carga de cada articulación en toda la repetición; level va de 0 a 10 y solo sirve para el color. */
export function loads(ex, frames, mass, kg) {
  const s = scope(ex, frames);
  if (s.why) return s;
  const joints = {};
  const add = (k, i, v) => {
    const j = joints[k] ??= { level: [], turn: -1, side: v.side };
    j.level.push(Math.min(10, v.level));
    if (v.turn > j.turn) Object.assign(j, { turn: v.turn, lever: v.lever, press: v.press, when: i / (frames.length - 1) });
  };
  frames.forEach((f, i) => {
    if (s.standing) {
      const m = lower(f, mass, kg), c = compression(m);
      for (const [k, turn, force] of [['lumbar', m.Ml, m.upper], ['cadera', m.Mh, m.half], ['rodilla', m.Mk, m.half], ['tobillo', m.Ma, m.half]])
        add(k, i, { turn: Math.abs(turn), lever: Math.abs(turn) / force, press: c[k].map(n => n / G), level: (c[k][0] + c[k][1]) / 2 / mass / G });
    }
    if (s.hands) for (const [k, v] of Object.entries(upperLimb(f, mass, kg))) if (k === 'codo' || s.shoulder) add(k, i, { ...v, level: v.turn / mass / 0.08 });
  });
  return { joints, pieces: s.pieces };
}
