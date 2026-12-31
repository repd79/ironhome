export const MODES = { amrap: 'AMRAP', emom: 'EMOM', fortime: 'For Time', tabata: 'Tabata' };
export const HELP = { amrap: 'Todas las rondas que puedas en el tiempo.', emom: 'Empieza una ronda cada minuto y descansa lo que sobre.', fortime: 'Termina lo antes posible, con un tiempo máximo.', tabata: '8 veces: 20 segundos fuerte y 10 de descanso.' };
const PREP = 10;

/** Estado del cronómetro en el segundo t desde que se pulsa empezar (10 s de preparación). */
export function clock(mode, minutes, t) {
  if (t < PREP) return { phase: 'Prepárate', show: Math.ceil(PREP - t), round: 0 };
  const s = t - PREP, total = mode === 'tabata' ? 240 : minutes * 60;
  if (s >= total) return { phase: 'Fin', show: mode === 'fortime' ? total : 0, round: 0, over: true };
  if (mode === 'emom') return { phase: `Minuto ${Math.floor(s / 60) + 1} de ${minutes}`, show: Math.ceil(60 - (s % 60)), round: Math.floor(s / 60) + 1 };
  if (mode === 'tabata') { const r = Math.floor(s / 30), x = s % 30; return { phase: `${x < 20 ? 'Trabaja' : 'Descansa'} · ${r + 1} de 8`, show: Math.ceil(x < 20 ? 20 - x : 30 - x), round: r + 1 }; }
  return mode === 'amrap' ? { phase: 'Trabaja', show: Math.ceil(total - s), round: 0 } : { phase: 'Trabaja', show: Math.floor(s), round: 0 };
}
export const mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
