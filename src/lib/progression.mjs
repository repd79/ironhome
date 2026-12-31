import { PATTERNS } from './generator.mjs';

export const patternOf = key => Object.keys(PATTERNS).find(p => PATTERNS[p].includes(key.split('~')[0]));
/** Marcas que se preguntan a quien ya entrena. */
export const MARKS = [['sentadilla', 'Sentadilla'], ['empujeH', 'Press de banca'], ['bisagra', 'Peso muerto'], ['empujeV', 'Press de hombro con barra'], ['tironH', 'Remo con barra']];
const SAME = ['sentadilla', 'press_banca', 'peso_muerto', 'press', 'remo'];
/** Peso de trabajo a partir de una marca (Epley), con una repetición de margen y menos en las variantes. */
function fromMark(ex, mark, reps, col) {
  const max = Number(mark.reps) > 1 ? mark.kg * (1 + Math.min(12, mark.reps) / 30) : Number(mark.kg);
  const part = col === 0 ? (SAME.includes(ex.key.split('~')[0]) ? 1 : 0.75) : col === 1 && ex.pair ? 0.3 : 0.35;
  const kg = max * part / (1 + (reps[1] + 1) / 30);
  return Math.max(1, round(kg, col === 0 ? 2.5 : kg < 12 ? 1 : 2));
}
const LEGS = ['sentadilla', 'bisagra', 'unaPierna', 'gemelo'];
const round = (kg, step) => Math.max(0, Math.round(kg / step) * step);

export function firstWeight(ex, careful = false, { level, marks, reps = [8, 12] } = {}) {
  const p = patternOf(ex.key);
  const col = ex.equipment.includes('Barbell') ? 0 : ex.equipment.includes('Dumbbell') ? 1 : ex.equipment.includes('Kettlebell') ? 2 : null;
  if (col === null) return '';
  const table = { sentadilla: [20, 8, 10], bisagra: [20, 8, 10], empujeH: [20, 6, 8], tironH: [20, 6, 8], empujeV: [15, 4, 6], unaPierna: [0, 4, 8] };
  const mark = marks?.[p];
  if (Number(mark?.kg) > 0 && Number(mark?.reps) > 0) { const kg = fromMark(ex, mark, reps, col); return careful ? Math.max(1, round(kg * 0.8, stepOf(kg))) : kg; }
  const more = careful ? 1 : { intermedio: 1.25, avanzado: 1.75 }[level] ?? 1, plain = (table[p] ?? [15, 3, 6])[col];
  const kg = more > 1 ? round(plain * more, col ? 1 : 2.5) : plain;
  return careful && col ? Math.max(1, kg - (kg > 6 ? 2 : 1)) : kg;
}

export const lastEntry = (history, key) => entries(history, key)[0] ?? null;
/** Veces que se hizo un ejercicio, la última primero. No cuentan los entrenos con reloj, la recuperación de lesiones, la descarga ni las series de bajada. */
export function entries(history, key) {
  const seen = history.filter(s => !s.clock && !s.rehab && s.items.some(i => i.key === key));
  const list = seen.filter(s => !s.deload).map(s => { const i = s.items.find(x => x.key === key); return { ...i, sets: i.sets.filter(x => x.type !== 'B'), at: s.finishedAt }; }).filter(i => i.sets.length);
  if (list.length) list[0].at = seen[0].finishedAt;
  return list;
}

const stepOf = kg => (kg < 12 ? 1 : 2.5);
const DAY = 86400000;

/** Tres sesiones seguidas con el mismo peso y sin una repetición más. */
export function stalled(list) {
  if (list.length < 4) return false;
  const score = e => [Math.max(...e.sets.map(s => Number(s.kg) || 0)), e.sets.reduce((n, s) => n + (Number(s.reps) || 0), 0)];
  const [base, ...last] = list.slice(0, 4).reverse().map(score);
  return base[0] > 0 && last.every(s => s[0] === base[0] && s[1] <= base[1]);
}

/** Series la primera semana tras un parón. */
export const pauseSets = (days, sets) => (days >= 30 ? Math.min(2, sets) : days >= 14 ? Math.max(1, sets - 1) : sets);

/** Series de aproximación: no cuentan como trabajo. */
export const warmups = (kg, target) => (Number(kg) >= 4 ? [[8, 0.5], [5, 0.7], ...(target[1] <= 6 ? [[3, 0.85]] : [])].map(([reps, f]) => ({ reps, kg: String(round(kg * f, stepOf(kg * f))), done: false, type: 'C' })) : []);

/** Serie de prueba: qué peso toca según las repeticiones que quedaban. again: conviene repetir la prueba. */
export const LEFT = [['no', 'No llegué'], ['0', 'Ninguna'], ['1', '1 o 2'], ['3', '3 o 4'], ['5', '5 a 7'], ['8', '8 o más']];
export function retest(kg, left) {
  const n = Number(kg), step = stepOf(n), to = f => { const v = round(n * f, step); return v === n ? Math.max(0, n + Math.sign(f - 1) * step) : v; };
  return { no: { kg: to(0.8), again: true }, 0: { kg: to(0.9) }, 1: { kg: Math.max(0, n - step) }, 3: { kg: n }, 5: { kg: to(1.1), again: true }, 8: { kg: to(1.2), again: true } }[left];
}

/** Semana suave: desde 6 semanas seguidas sin aflojar, y mientras dure esa semana. No para principiantes. */
export function deloadDue(history, level, now = Date.now()) {
  if (level === 'principiante' || !history.length || now - history[0].finishedAt > 14 * DAY) return false;
  const soft = history.filter(s => s.deload);
  if (soft.length) {
    let first = soft[0].finishedAt;
    for (const s of soft) if (first - s.finishedAt < 7 * DAY) first = s.finishedAt; else break;
    if (now - first < 7 * DAY) return true;
  }
  let start = now;
  for (const s of history) { if (s.deload || start - s.finishedAt > 14 * DAY) break; start = s.finishedAt; }
  return now - start >= 42 * DAY;
}

export function breakFactor(days) {
  return days > 90 ? 0.7 : days >= 30 ? 0.8 : days >= 14 ? 0.9 : 1;
}

/** Doble progresión: completar el rango y después subir peso. */
export function suggest(history, key, target, now = Date.now()) {
  const last = lastEntry(history, key);
  if (!last) return null;
  const kg = Math.max(...last.sets.map(s => Number(s.kg) || 0));
  if (!kg) return { kg: '', reason: 'Intenta sumar una repetición a la última vez.' };
  const step = stepOf(kg);
  const factor = breakFactor((now - last.at) / 86400000);
  if (factor < 1) return { kg: round(kg * factor, step), reason: 'Vuelves de un parón: empieza algo más ligero.' };
  if (stalled(entries(history, key))) return { kg: round(kg * 0.9, step), reason: 'Llevas 3 sesiones sin avanzar: baja un 10 % y vuelve a subir.' };
  if (last.sets.every(s => Number(s.reps) >= target[1]) && last.effort !== 'duro') {
    // Si el salto mínimo pasa del 10 %, antes se suman repeticiones hasta 20.
    if (step / kg > 0.1 && last.sets.some(s => Number(s.reps) < 20)) return { kg, reason: 'El siguiente peso es mucho salto: suma repeticiones, hasta 20.' };
    const up = kg * (LEGS.includes(patternOf(key)) ? 0.075 : 0.04);
    return { kg: round(kg + Math.max(step, up), step), reason: 'Hiciste todas las repeticiones: toca subir peso.' };
  }
  if (last.sets.every(s => Number(s.reps) < target[0])) return { kg: round(kg - step, step), reason: 'Hiciste menos repeticiones de las previstas: baja un poco el peso.' };
  return { kg, reason: 'Mismo peso; busca más repeticiones.' };
}
