import { fit, weightsFor } from './plates.mjs';
import { canDo } from './equipment.mjs';
import { TIMED, candidates, loadsZone, prescription } from './generator.mjs';
import { patternOf, firstWeight, pauseSets, suggest, lastEntry } from './progression.mjs';

export function buildItem(ex, plan, history, rehab = false, { careful = false, deload = false, gear = null, now = Date.now(), level, marks } = {}) {
  const last = lastEntry(history, ex.key);
  const hint = rehab ? null : suggest(history, ex.key, plan.reps, now);
  const normal = rehab ? '' : hint ? hint.kg : firstWeight(ex, careful, { level, marks, reps: plan.reps });
  const kg = deload && normal !== '' ? Math.round(normal * 0.9 * 2) / 2 : normal;
  const before = last ? Math.max(...last.sets.map(s => Number(s.kg) || 0)) : 0;
  const full = kg !== '' && last?.sets.every(s => Number(s.reps) >= 20), near = fit(kg, before, rehab ? null : weightsFor(ex, gear));
  const count = rehab ? plan.sets : deload ? Math.ceil(plan.sets / 2) : last ? pauseSets((now - last.at) / 86400000, plan.sets) : plan.sets;
  return {
    key: ex.key, rest: plan.rest, target: plan.reps, unit: plan.unit ?? 'reps', note: plan.note ?? '', ...(plan.was ? { was: plan.was } : {}), link: Boolean(plan.link), tested: Boolean(last) || rehab || deload || kg === '', prev: last?.sets.map(({ reps, kg: k }) => ({ reps, kg: k })) ?? [],
    hint: deload ? 'Semana suave: la mitad de series y un 10 % menos.' : near.reason ?? (near.next && !full ? `Tu siguiente peso es ${String(near.next).replace('.', ',')} kg, mucho salto: suma repeticiones, hasta 20.` : null) ?? hint?.reason ?? (kg !== '' ? 'Peso de salida prudente: corrígelo según lo veas.' : ex.equipment.includes('Band') && !rehab ? 'Elige una banda con la que te queden 2 o 3 repeticiones de margen.' : ''), effort: null,
    sets: Array.from({ length: count }, (_, i) => ({ reps: last?.sets[i]?.reps ?? plan.reps[0], kg: kg === '' ? '' : String(full && near.next ? near.next : near.kg), done: false })),
  };
}

/**
 * El día adaptado al material de ese lugar (owned) y a las zonas que molestan (zones).
 * Lo que no se puede hacer se cambia por algo parecido (changes) o se queda en missing.
 */
export function atPlace(day, exercises, owned = null, { zones = [], have = owned, goal, level } = {}) {
  let items = (day?.items ?? []).filter(i => exercises[i.key]);
  const used = new Set(items.map(i => i.key)), missing = [], changes = [];
  if (day?.rehab) return { items, missing, changes };
  const lacks = k => owned && !canDo(exercises[k], owned);
  items = items.map(i => {
    if (!lacks(i.key) && !loadsZone(i.key, zones)) return i;
    const p = patternOf(i.key);
    const key = candidates(p, loadsZone(i.key, zones)).find(k => !used.has(k) && exercises[k] && (!have || canDo(exercises[k], have)) && !loadsZone(k, zones));
    if (!key) { missing.push(i.key); return { ...i, out: true }; }
    used.add(key);
    changes.push([i.key, key]);
    // De segundos a repeticiones, o al revés, las cifras del otro no valen.
    const dose = TIMED.has(key) !== (i.unit === 's') || patternOf(key) !== p ? { unit: undefined, ...prescription(key, patternOf(key), goal, level) } : {};
    return { ...i, ...dose, key, was: i, note: `Hoy en lugar de ${exercises[i.key].name}, por ${lacks(i.key) ? 'el material' : 'la molestia'}.` };
  });
  for (let n = items.length - 1; n >= 0; n--) if (items[n].out) items = removeAt(items, n);
  return { items, missing, changes };
}

/** La rutina entera sin lo que más carga esas zonas, para guardarla así. */
export function easeRoutine(days, exercises, zones, opts) {
  const all = days.map(d => ({ d, r: atPlace(d, exercises, null, { ...opts, zones }) }));
  return { changes: all.flatMap(x => x.r.changes), missing: all.flatMap(x => x.r.missing),
    days: all.map(({ d, r }) => ({ ...d, items: r.items.map(({ was, note, ...i }) => (was ? { ...i, ...(was.note ? { note: was.note } : {}) } : { ...i, ...(note ? { note } : {}) })) })) };
}

/** La sesión es una copia: la rutina no cambia hasta que se guarda y se pide. */
export function startSession({ day, exercises, history, now = Date.now(), careful = false, deload = false, gear = null, owned = null, zones = [], have = owned, goal, level, marks }) {
  const here = atPlace(day, exercises, owned, { zones, have, goal, level });
  return { id: `s${now}`, dayId: day?.id ?? null, name: day?.name ?? 'Entreno libre', startedAt: now, restEndsAt: null, changed: false, rehab: Boolean(day?.rehab), circuit: Boolean(day?.circuit), ...(here.missing.length ? { left: day.items.filter(i => here.missing.includes(i.key)) } : {}), ...(day?.section ? { section: day.section, phase: day.phase } : {}), deload: deload && !day?.rehab,
    items: here.items.map(i => buildItem(exercises[i.key], i, history, day.rehab, { careful, deload: deload && !day.rehab, gear, now, level, marks })) };
}

export const doneSets = session => session.items.reduce((n, i) => n + i.sets.filter(s => s.done && s.type !== 'C').length, 0);

export function finishSession(session, now = Date.now()) {
  return { id: session.id, dayId: session.dayId, name: session.name, startedAt: session.startedAt, finishedAt: now, ...(session.deload ? { deload: true } : {}), ...(session.rehab ? { rehab: true } : {}), ...(session.section ? { section: session.section, phase: session.phase } : {}),
    items: session.items.map(i => ({ key: i.key, effort: i.effort, unit: i.unit, sets: i.sets.filter(s => s.done && s.type !== 'C').map(({ reps, kg, type }) => ({ reps: Number(reps) || 0, kg: Number(kg) || 0, ...(type ? { type } : {}) })) })).filter(i => i.sets.length) };
}

/** Cambia un ejercicio conservando lo ya hecho: las series hechas se quedan con el anterior. */
export function swapItem(session, index, ex, history, gear = null, who = {}) {
  const old = session.items[index];
  const done = old.sets.filter(s => s.done);
  const fresh = buildItem(ex, { sets: Math.max(1, old.sets.filter(s => s.type !== 'C').length - done.filter(s => s.type !== 'C').length), reps: old.target, rest: old.rest, unit: old.unit, link: old.link }, history, session.rehab, { gear, deload: session.deload, ...who });
  const items = [...session.items];
  items.splice(index, 1, ...(done.length ? [{ ...old, sets: done, link: false }, fresh] : [fresh]));
  return { ...session, items, changed: true };
}

/** Lleva a la rutina los cambios de la sesión, menos los que fueron solo por el lugar o la molestia de ese día. */
export function applyToDay(day, session) {
  const items = [];
  for (const i of session.items) {
    const sets = i.sets.filter(s => s.type !== 'C').length;
    if (!sets) continue;
    if (i.was) { if (!items.some(x => x.key === i.was.key)) items.push(i.was); continue; }
    const same = items.find(x => x.key === i.key);
    if (same) same.sets += sets;
    else items.push({ key: i.key, sets, reps: i.target, rest: i.rest, ...(i.link ? { link: true } : {}), ...(i.unit === 's' ? { unit: 's' } : {}), ...(i.note ? { note: i.note } : {}) });
  }
  return { ...day, items: [...items, ...(session.left ?? []).filter(x => !items.some(y => y.key === x.key))] };
}

export const isStale = (session, now = Date.now()) => new Date(session.startedAt).toDateString() !== new Date(now).toDateString();

export function weeklySets(history, exercises, now = Date.now()) {
  const total = {};
  for (const s of history.filter(s => now - s.finishedAt < 7 * 86400000)) for (const item of s.items) {
    const ex = exercises[item.key];
    if (!ex) continue;
    for (const m of ex.primary) total[m] = (total[m] ?? 0) + item.sets.length;
    for (const m of ex.secondary) total[m] = (total[m] ?? 0) + item.sets.length / 2;
  }
  return Object.entries(total).sort((a, b) => b[1] - a[1]);
}

/** Superserie: ejercicios unidos con el siguiente. Devuelve [primero, último]. */
export function groupOf(items, i) {
  let a = i, b = i;
  while (a > 0 && items[a - 1].link) a--;
  while (items[b]?.link && b < items.length - 1) b++;
  return [a, b];
}

/** Tras marcar una serie: a qué ejercicio se pasa y si toca descansar. */
export function afterSet(items, i) {
  const [a, b] = groupOf(items, i);
  if (a === b) return { to: i, rest: true };
  for (let n = 1; n <= b - a + 1; n++) {
    const to = a + ((i - a + n) % (b - a + 1));
    if (items[to].sets.some(s => !s.done)) return { to, rest: to <= i };
  }
  return { to: i, rest: true };
}

export const removeAt = (items, i) => items.map((x, n) => (n === i - 1 && x.link && !items[i].link ? { ...x, link: false } : x)).filter((_, n) => n !== i);

const top = sets => Math.max(0, ...sets.filter(s => s.reps > 0).map(s => s.kg));
const reps = sets => sets.reduce((n, s) => n + s.reps, 0);

/** Resumen al terminar: comparación con la vez anterior y récords de peso. */
export function summary(record, history, exercises = {}) {
  return { minutes: Math.max(1, Math.round((record.finishedAt - record.startedAt) / 60000)), sets: record.items.reduce((n, i) => n + i.sets.length, 0),
    volume: Math.round(record.items.reduce((n, i) => n + (i.unit === 's' ? 0 : i.sets.reduce((m, s) => m + s.kg * s.reps * (exercises[i.key]?.pair ? 2 : 1), 0)), 0)),
    rows: record.items.map(i => {
      if (record.clock) return { key: i.key, record: false, text: i.sets.length === 1 ? '1 vez' : `${i.sets.length} veces` };
      const past = history.flatMap(s => (s.clock || Boolean(s.rehab) !== Boolean(record.rehab) ? [] : s.items.filter(x => x.key === i.key && x.sets.length && (x.unit === 's') === (i.unit === 's')))), prev = past[0], unit = i.unit === 's' ? 's' : 'reps';
      const kg = prev && top(i.sets) - top(prev.sets), n = prev && reps(i.sets) - reps(prev.sets);
      return { key: i.key, record: past.length > 0 && top(i.sets) > Math.max(...past.map(x => top(x.sets))),
        text: !prev ? 'Primera vez' : kg ? `${kg > 0 ? '+' : '−'}${String(Math.abs(kg)).replace('.', ',')} kg` : n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} ${unit}` : 'Igual que la última vez' };
    }) };
}

const cell = v => `"${String(v).replaceAll('"', '""').replace(/^([=+@-])/, "'$1")}"`;
/** Hoja de cálculo con una fila por serie (punto y coma y decimales con coma, como espera Excel en español). */
export function toCSV(history, exercises) {
  const rows = [['Fecha', 'Entreno', 'Ejercicio', 'Serie', 'Tipo', 'Repeticiones', 'Segundos', 'Kg']];
  for (const s of history) for (const i of s.items) i.sets.forEach((x, n) => rows.push([new Date(s.finishedAt).toISOString().slice(0, 10), cell(s.name), cell(exercises[i.key]?.name ?? i.key), n + 1, { F: 'Fallo', B: 'Bajada' }[x.type] ?? 'Normal', i.unit === 's' ? '' : x.reps, i.unit === 's' ? x.reps : '', String(x.kg).replace('.', ',')]));
  return '\ufeff' + rows.map(r => r.join(';')).join('\r\n');
}
