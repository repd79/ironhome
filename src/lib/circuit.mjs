import { canDo } from './equipment.mjs';
import { SKIP } from './generator.mjs';

export const KINDS = { circuito: 'Circuito', hiit: 'HIIT', crossfit: 'CrossFit' };
export const ABOUT = { circuito: 'Un ejercicio tras otro y descanso al acabar la vuelta.', hiit: '30 segundos de trabajo y 30 de pausa, sin peso o con poco.', crossfit: 'Todas las rondas que puedas en el tiempo.' };
// Estaciones: se alternan pierna, empuje, tirón y abdomen.
const POOL = {
  circuito: [['goblet', 'goblet_kb', 'trx_sent', 'sent_goma', 'sent_libre'], ['press_suelo_manc', 'trx_press', 'flexiones', 'flex_inclinada', 'flex_rodillas'], ['remo_mancuerna', 'trx_remo', 'remo_goma', 'remo_kb', 'toalla_remo'], ['rumano_manc', 'rumano_kb', 'puente_goma', 'puente'], ['plancha', 'bicho_muerto', 'crunch_inverso']],
  hiit: [['sent_libre', 'trx_sent', 'sent_pared'], ['comba', 'jumping_jack', 'escalador', 'skipping'], ['flexiones', 'flex_inclinada', 'flex_rodillas'], ['zancada_atras', 'trx_zancada'], ['plancha', 'crunch_inverso', 'bicho_muerto']],
  crossfit: [['goblet_kb', 'goblet', 'sent_libre'], ['flexiones', 'flex_inclinada', 'flex_rodillas'], ['remo_mancuerna', 'remo_kb', 'trx_remo', 'remo_goma', 'remo_invertido'], ['zancada_atras', 'puente']],
};

export function circuit({ exercises, owned, kind, minutes, level, zones = [], variant = 0 }) {
  const avoid = new Set((zones ?? []).flatMap(z => SKIP[z] ?? []));
  const picks = POOL[kind].map(list => list.filter(k => exercises[k] && canDo(exercises[k], owned) && !avoid.has(k) && !(level === 'principiante' && exercises[k].difficulty === 'advanced'))).filter(l => l.length).map(l => l[variant % l.length]);
  if (picks.length < 3) return null;
  const hiit = kind === 'hiit', cross = kind === 'crossfit';
  const perRound = hiit ? picks.length * 60 : picks.length * 45 + 60;
  // Principiantes: no más de 50 repeticiones de un mismo movimiento.
  const rounds = Math.max(2, Math.min(cross && level === 'principiante' ? 5 : 8, Math.floor(minutes * 60 / perRound)));
  return { id: null, name: KINDS[kind], circuit: true, items: picks.map((key, i) => {
    const timed = hiit || ['plancha', 'sent_pared'].includes(key);
    return { key, sets: rounds, reps: timed ? [30, 30] : cross ? [10, 10] : [10, 15], unit: timed ? 's' : 'reps', rest: 60, ...(i < picks.length - 1 ? { link: true } : {}) };
  }) };
}
