export const MODES = { amrap: 'Máximas rondas (AMRAP)', emom: 'Cada minuto (EMOM)', fortime: 'Contra el reloj (For Time)', tabata: 'Tabata' };
export const CYCLES = { hiit: [30, 30], tabata: [20, 10] };
export const HELP = { amrap: 'Todas las rondas que puedas en el tiempo.', emom: 'Empieza una ronda cada minuto y descansa lo que sobre.', fortime: 'Termina lo antes posible, con un tiempo máximo.', tabata: '8 veces: 20 segundos fuerte y 10 de descanso.' };
const PREP = 10;

/** Estado del cronómetro en el segundo t desde que se pulsa empezar (10 s de preparación). */
export function clock(mode, minutes, t) {
  if (t < PREP) return { phase: 'Prepárate', show: Math.ceil(PREP - t), round: 0 };
  const s = t - PREP, total = mode === 'tabata' ? 240 : minutes * 60;
  if (s >= total) return { phase: 'Fin', show: mode === 'fortime' ? total : 0, round: 0, over: true };
  if (mode === 'emom') return { phase: `Minuto ${Math.floor(s / 60) + 1} de ${minutes}`, show: Math.ceil(60 - (s % 60)), round: Math.floor(s / 60) + 1 };
  if (CYCLES[mode]) {
    const [work, rest] = CYCLES[mode], len = work + rest, r = Math.floor(s / len), x = s % len, on = x < work;
    return { phase: `${on ? 'Trabaja' : 'Descansa'} · ${r + 1} de ${Math.round(total / len)}`, show: Math.ceil(on ? work - x : len - x), round: r + 1, on };
  }
  return mode === 'amrap' ? { phase: 'Trabaja', show: Math.ceil(total - s), round: 0 } : { phase: 'Trabaja', show: Math.floor(s), round: 0 };
}
export const mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

/** Lo hecho en un entreno con reloj, para el historial. */
export function clockRecord(wod, { startedAt, rounds, elapsed }, now = Date.now()) {
  const n = wod.items.length, done = i => (wod.mode === 'hiit' ? Math.floor((Math.min(wod.minutes, Math.floor((elapsed - PREP + 30) / 60)) - i + n - 1) / n) : rounds);
  return { id: `s${startedAt}`, dayId: null, name: wod.name, clock: true, startedAt, finishedAt: now,
    items: wod.items.map((x, i) => ({ key: x.key, effort: null, unit: x.unit, sets: Array.from({ length: Math.max(0, done(i)) }, () => ({ reps: x.reps[0], kg: 0 })) })).filter(x => x.sets.length) };
}
