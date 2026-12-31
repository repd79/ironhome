const DAY = 86400000;
/** Fuerza estimada (fórmula de Epley), solo con series de 1 a 12 repeticiones. */
export const oneRep = s => (s.kg > 0 && s.reps >= 1 && s.reps <= 12 ? (s.reps === 1 ? s.kg : s.kg * (1 + s.reps / 30)) : 0);

export function curve(history, key) {
  return history.filter(s => !s.deload && !s.clock).flatMap(s => s.items.filter(i => i.key === key && i.unit !== 's').map(i => ({ at: s.finishedAt, kg: Math.max(0, ...i.sets.map(x => x.kg)), rm: Math.round(Math.max(0, ...i.sets.map(oneRep)) * 2) / 2 }))).filter(p => p.rm > 0).reverse();
}

/** Recuperación estimada por músculo [nombre, %, horas que faltan]: de 24 a 72 horas según las series. Es una regla nuestra, no una medida. */
export function recovery(history, exercises, now = Date.now()) {
  const left = {}, wait = {};
  for (const s of history) {
    const hours = (now - s.finishedAt) / 3600000;
    if (hours > 72) continue;
    const sets = {};
    for (const i of s.items) { const e = exercises[i.key]; if (!e) continue; for (const m of e.primary) sets[m] = (sets[m] ?? 0) + i.sets.length; for (const m of e.secondary) sets[m] = (sets[m] ?? 0) + i.sets.length / 2; }
    for (const [m, n] of Object.entries(sets)) { const need = Math.min(72, 24 + 5 * n), ok = Math.min(1, hours / need); left[m] = Math.min(left[m] ?? 1, ok); wait[m] = Math.max(wait[m] ?? 0, need - hours); }
  }
  return Object.entries(left).filter(([, v]) => v < 1).map(([m, v]) => [m, Math.round(v * 100), Math.ceil(wait[m])]).sort((a, b) => a[1] - b[1]);
}
