import { canDo } from './equipment.mjs';

// Por movimiento, en orden de preferencia (barra, mancuernas, máquina, gomas, peso corporal).
export const PATTERNS = {
  sentadilla: ['sentadilla', 'sent_frontal', 'goblet', 'sent_manc', 'prensa', 'smith_sent', 'goblet_kb', 'sent_goma', 'trx_sent', 'sent_libre', 'sent_pared'],
  bisagra: ['rumano', 'peso_muerto', 'rumano_manc', 'rumano_kb', 'rumano_goma', 'pull_through', 'hip_thrust_b', 'puente_goma', 'puente', 'buenos_libre'],
  empujeH: ['press_banca', 'press_banca_manc', 'press_suelo_manc', 'press_maquina', 'press_pecho_polea', 'press_suelo_kb', 'trx_press', 'flexiones', 'flex_inclinada', 'flex_rodillas'],
  tironH: ['remo', 'remo_mancuerna', 'remo_polea', 'remo_kb', 'remo_goma', 'trx_remo', 'remo_invertido', 'remo_mochila', 'toalla_remo'],
  empujeV: ['press_hombro', 'press_pie_manc', 'press_hombro_maq', 'smith_hombro', 'press_kb', 'press_goma', 'pica'],
  tironV: ['dominadas', 'jalon', 'dominadas_goma', 'dominadas_sup', 'jalon_goma_sent', 'jalon_goma_recto'],
  unaPierna: ['zancada_atras_barra', 'zancada_atras_manc', 'bulgara', 'zancada_atras_goblet', 'subida_cajon', 'trx_zancada', 'zancada_atras'],
  core: ['plancha', 'bicho_muerto', 'pallof', 'pallof_polea', 'plancha_lateral', 'crunch_inverso', 'piernas_colgado'],
  curl: ['curl_barra', 'curl', 'curl_polea', 'curl_kb', 'curl_goma', 'trx_curl', 'curl_toalla', 'curl_mochila'],
  triceps: ['triceps_polea', 'copa', 'frances', 'triceps_barra', 'patada_triceps_goma', 'trx_triceps', 'fondos_banco', 'flex_diamante'],
  lateral: ['laterales', 'lateral_polea', 'laterales_goma'],
  gemelo: ['gemelos', 'gemelos_kb', 'gemelo_sentado', 'gemelos_una'],
};
const COMPOUND = ['sentadilla', 'bisagra', 'empujeH', 'tironH', 'empujeV', 'tironV', 'unaPierna'];
export const TIMED = new Set(['plancha', 'plancha_lateral', 'sent_pared']);

// Días: cada uno es una lista de movimientos, por orden de importancia.
const FULL = [
  ['sentadilla', 'empujeH', 'tironH', 'bisagra', 'empujeV', 'core', 'curl', 'gemelo'],
  ['bisagra', 'empujeV', 'tironV', 'unaPierna', 'empujeH', 'core', 'triceps', 'lateral'],
  ['unaPierna', 'empujeH', 'tironH', 'sentadilla', 'tironV', 'core', 'lateral', 'curl'],
];
const UPPER = [['empujeH', 'tironH', 'empujeV', 'tironV', 'curl', 'triceps', 'lateral', 'core'], ['empujeV', 'tironV', 'empujeH', 'tironH', 'triceps', 'curl', 'lateral', 'core']];
const LOWER = [['sentadilla', 'bisagra', 'unaPierna', 'gemelo', 'core', 'sentadilla', 'bisagra', 'core'], ['bisagra', 'sentadilla', 'unaPierna', 'core', 'gemelo', 'bisagra', 'sentadilla', 'core']];
const PUSH = ['empujeH', 'empujeV', 'empujeH', 'lateral', 'triceps', 'core', 'triceps', 'lateral'];
const PULL = ['tironV', 'tironH', 'tironV', 'curl', 'tironH', 'core', 'curl', 'lateral'];

export function split(days, level) {
  const L = (name, slots) => ({ name, slots });
  if (days <= 2) return [L('Cuerpo entero A', FULL[0]), L('Cuerpo entero B', FULL[1])].slice(0, Math.max(1, days));
  if (days === 3) return level === 'principiante'
    ? FULL.map((s, i) => L(`Cuerpo entero ${'ABC'[i]}`, s))
    : [L('Cuerpo entero', FULL[0]), L('Tren superior', UPPER[0]), L('Tren inferior', LOWER[0])];
  const four = [L('Superior A', UPPER[0]), L('Inferior A', LOWER[0]), L('Superior B', UPPER[1]), L('Inferior B', LOWER[1])];
  if (days === 4 || level === 'principiante') return four;
  if (days >= 6) return [L('Empuje A', PUSH), L('Tirón A', PULL), L('Pierna A', LOWER[0]), L('Empuje B', PUSH), L('Tirón B', PULL), L('Pierna B', LOWER[1])];
  return [L('Empuje', PUSH), L('Tirón', PULL), L('Pierna', LOWER[0]), L('Superior', UPPER[1]), L('Inferior', LOWER[1])];
}

// Zona que molesta: lo que las rutinas nuevas no proponen. Criterio prudente propio, sin revisar por un fisio.
export const ZONES = { hombro: 'Hombro', espalda: 'Zona lumbar', rodilla: 'Rodilla', codo: 'Codo' };
export const SKIP = {
  hombro: [...PATTERNS.empujeV, 'press_banca', 'dominadas', 'dominadas_goma', 'dominadas_sup', 'fondos_banco', 'laterales', 'lateral_polea', 'laterales_goma', 'copa'],
  espalda: ['sentadilla', 'sent_frontal', 'smith_sent', 'peso_muerto', 'rumano', 'rumano_manc', 'rumano_kb', 'rumano_goma', 'pull_through', 'buenos_libre', 'remo', 'remo_kb', 'remo_mochila', 'toalla_remo', 'crunch_inverso', 'piernas_colgado'],
  rodilla: ['sentadilla', 'sent_frontal', 'smith_sent', 'sent_pared', ...PATTERNS.unaPierna, 'jumping_jack', 'skipping', 'comba', 'comba_doble', 'burpee', 'salto_sent', 'salto_vertical', 'salto_rodillas', 'rebotes', 'salto_una', 'trx_salto', 'salto_cajon', 'salto_largo', 'multisalto', 'multisalto_una', 'patinador', 'salto_lado_una', 'sissy_goblet'],
  codo: ['dominadas_sup', 'curl_barra', 'frances', 'triceps_barra', 'flex_diamante', 'fondos_banco', 'curl_toalla'],
};
/** Ejercicios que más cargan esas zonas. */
export const loadsZone = (key, zones) => (zones ?? []).some(z => SKIP[z]?.includes(key.split('~')[0]));
/** Series por músculo grande y semana según objetivo y nivel. */
export const VOLUME = { salud: [[4, 8], [6, 10], [8, 12]], musculo: [[8, 10], [10, 15], [14, 20]], fuerza: [[4, 6], [6, 10], [8, 15]], grasa: [[8, 10], [10, 15], [14, 20]] };
export const volumeFor = (goal, level) => VOLUME[goal]?.[['principiante', 'intermedio', 'avanzado'].indexOf(level)] ?? VOLUME.musculo[0];

export const sizeFor = minutes => minutes <= 20 ? [3, 2] : minutes <= 30 ? [4, 3] : minutes <= 45 ? [5, 3] : [7, 3];

export function prescription(key, pattern, goal, level) {
  if (TIMED.has(key)) return { reps: [20, 40], rest: 60, unit: 's' };
  const main = COMPOUND.includes(pattern);
  if (goal === 'fuerza') return main ? { reps: level === 'principiante' ? [6, 8] : [4, 6], rest: 180 } : { reps: [6, 10], rest: 90 };
  if (goal === 'salud') return { reps: [8, 12], rest: 75 };
  return main ? { reps: [8, 12], rest: 105 } : { reps: [10, 15], rest: 75 };
}

const MAIN = { Pectoral: ['empujeH'], 'Dorsal ancho': ['tironH', 'tironV'], 'Cuádriceps': ['sentadilla', 'unaPierna'], Isquiotibiales: ['bisagra'], 'Deltoides anterior': ['empujeV'] };

/** Series semanales de un músculo: directo cuenta 1 e indirecto 0,5. */
export const weekSets = (days, exercises, m) => days.flatMap(d => d.items).reduce((n, i) => n + i.sets * (exercises[i.key].primary.includes(m) ? 1 : exercises[i.key].secondary.includes(m) ? 0.5 : 0), 0);

/** Acerca cada músculo grande a su rango semanal, con 2 a 5 series por ejercicio y sin alargar la sesión. */
function balance(days, exercises, [low, high], cap, most) {
  const of = patterns => days.flatMap(d => d.items.filter(i => patterns.some(p => PATTERNS[p].includes(i.key))).map(i => ({ d, i })));
  const total = d => d.items.reduce((n, i) => n + i.sets, 0);
  for (const [m, patterns] of Object.entries(MAIN)) for (let n = 0; n < 30 && weekSets(days, exercises, m) > high; n++) {
    const x = of(patterns).filter(o => o.i.sets > 2).sort((a, b) => b.i.sets - a.i.sets)[0];
    if (!x) break;
    x.i.sets--;
  }
  for (const [m, patterns] of Object.entries(MAIN)) for (let n = 0; n < 30 && weekSets(days, exercises, m) < low; n++) {
    const x = of(patterns).filter(o => o.i.sets < most && total(o.d) < cap && exercises[o.i.key].primary.includes(m)).sort((a, b) => a.i.sets - b.i.sets)[0];
    if (!x) break;
    x.i.sets++;
  }
}

/** exercises: mapa clave -> ejercicio. Devuelve los días y los movimientos que no se pueden hacer con el material. */
export function generate({ exercises, owned, goal = 'musculo', level = 'principiante', days = 3, minutes = 45, zones = [], age = 0, variant = 0 }) {
  const [count, base] = sizeFor(minutes);
  const older = Number(age) >= 65, avoid = new Set((zones ?? []).flatMap(z => SKIP[z] ?? []));
  const sets = level === 'avanzado' && minutes >= 60 && !older ? 4 : base;
  const missing = new Set();
  const usable = k => exercises[k] && !avoid.has(k) && canDo(exercises[k], owned) && !(level === 'principiante' && exercises[k].difficulty === 'advanced');
  const plan = split(older ? Math.min(3, days) : days, older ? 'principiante' : level).map((day, d) => {
    const used = new Set(), items = [];
    for (const pattern of day.slots) {
      if (items.length >= count) break;
      const options = PATTERNS[pattern].filter(k => usable(k) && !used.has(k));
      if (!options.length) { missing.add(pattern); continue; }
      // En días alternos se toma la segunda opción para repartir variantes.
      const key = options[variant ? ((d >= 2 ? 1 : 0) + variant) % options.length : Math.min(d >= 2 ? 1 : 0, options.length - 1)];
      used.add(key);
      items.push({ key, sets, ...prescription(key, pattern, goal, level) });
      // Con poco tiempo, empuje y tirón seguidos van en pareja.
      const n = items.length, before = items[n - 2] && Object.keys(PATTERNS).find(p => PATTERNS[p].includes(items[n - 2].key));
      if (minutes <= 30 && goal !== 'fuerza' && before?.startsWith('empuje') && pattern.startsWith('tiron')) items[n - 2].link = true;
    }
    if (older && exercises.equilibrio) items.push({ key: 'equilibrio', sets: 3, reps: [20, 30], rest: 30, unit: 's', note: 'Cada pierna, con un apoyo cerca.' });
    return { id: `d${d + 1}`, name: day.name, items };
  });
  if (goal !== 'fuerza') balance(plan, exercises, volumeFor(goal, older ? 'principiante' : level), count * sets + 2, older ? 3 : 5);
  return { days: plan, missing: [...missing] };
}

export function screening({ age, symptoms, condition, active, pregnant, recent, clearance }) {
  if (age < 18) return 'La app es para mayores de 18 años. Puedes mirar los ejercicios, pero no genera planes.';
  if (symptoms) return 'Con esos síntomas, consulta a un médico antes de empezar. No se genera plan.';
  if (pregnant && !clearance) return 'En el embarazo hace falta el alta médica antes de generar un plan.';
  if (recent && !clearance) return 'Tras una operación, un parto o una lesión reciente, pide permiso a tu médico o fisio antes.';
  if (condition && !active && !clearance) return 'Con esa enfermedad y sin ejercicio regular, pide permiso médico antes.';
  return null;
}
