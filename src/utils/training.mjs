import { newRoutineItem } from '../data/muscles.js';
import { previousSets } from './workout.mjs';

export const goals = ['Fuerza', 'Hipertrofia', 'TRX y gomas', 'HIIT', 'Circuito funcional', 'Híbrido', 'Resistencia'];
const stations = [
  'kettlebell-goblet-squat dumbbell-goblet-squat suspension-squat band-squat bodyweight-squat',
  'dumbbell-bench-press suspension-chest-press kettlebell-floor-press machine-chest-press push-up',
  'suspension-row kettlebell-single-arm-row band-row barbell-bent-over-row machine-neutral-row',
  'kettlebell-romanian-deadlift band-romanian-deadlift dumbbell-deadlift barbell-deadlift',
  'band-overhead-press barbell-overhead-press dumbbell-push-press',
  'band-glute-bridge suspension-hip-press glute-bridge',
  'suspension-biceps-curl band-curl dumbbell-curl',
  'pallof-press dead-bug bicycle-crunch',
  'suspension-lunge dumbbell-reverse-lunge forward-lunge',
  'suspension-standing-triceps-extension band-tricep-kickbacks',
  'banded-monster-walk kettlebell-calf-raise'
].map(row => row.split(' '));

export function localDay(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}

export function weekFor(date) {
  const d = new Date(date + 'T12:00');
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return Array.from({ length: 7 }, () => {
    const key = localDay(d);
    d.setDate(d.getDate() + 1);
    return key;
  });
}

export function generate({ exercises, equipment, history, goal, minutes, variant = 0, now = Date.now() }) {
  const used = new Set(history.filter(s => now - Date.parse(s.dateISO) < 48 * 3600000).flatMap(s => s.muscles || []));
  const recent = ex => Number(ex.primaryMuscles.some(m => used.has(m)));
  const available = exercises.filter(ex => ex.equipment.every(eq => equipment.includes(eq)));
  const bySlug = new Map(available.map(ex => [ex.slug, ex]));
  const rotate = arr => arr.length ? arr[variant % arr.length] : null;
  const machines = ['rowing-machine-steady-state', 'assault-bike', 'treadmill-run', 'incline-treadmill-walk']
    .map(slug => bySlug.get(slug)).filter(Boolean);
  const cardio = [...new Map(machines.map(ex => [ex.equipment[0], ex])).values()];
  if (goal === 'Resistencia') {
    const machine = rotate(machines);
    return machine ? [{ ...newRoutineItem(machine), reps: minutes + ' min' }] : [];
  }
  const hybrid = goal === 'Híbrido';
  if (hybrid && !cardio.length) return [];
  const strength = goal === 'Fuerza';
  const interval = goal === 'HIIT';
  const circuit = interval || hybrid || goal === 'Circuito funcional';
  const candidates = stations.map(group => {
    const choices = group.map(s => bySlug.get(s)).filter(Boolean)
      .filter(ex => goal !== 'TRX y gomas' || ex.equipment.some(eq => ['Band','Mini Band','Suspension Straps'].includes(eq)));
    const preferred = choices.filter(ex => !recent(ex));
    return rotate(preferred.length ? preferred : choices);
  }).filter(Boolean).sort((a,b) => recent(a) - recent(b));
  if (!candidates.length) return [];
  const restSec = interval ? 30 : strength ? 120 : circuit ? 45 : 75;
  const workSec = interval ? 30 : 45;
  const budget = minutes * 60;
  const cardioCount = hybrid ? Math.min(cardio.length, Math.floor(minutes / 10), candidates.length) : 0;
  const perRound = (workSec + restSec);
  const sets = Math.min(10, Math.max(2, Math.floor((budget - cardioCount * 180) / (Math.min(5, candidates.length) * perRound))));
  const count = Math.min(candidates.length, Math.floor((budget - cardioCount * 180) / (perRound * sets)));
  const items = [];
  for (const [i, ex] of candidates.slice(0, count).entries()) {
    if (i < cardioCount) items.push({ ...newRoutineItem(cardio[(variant+i) % cardio.length]), reps: '3 min', restSec: 0 });
    const base = newRoutineItem(ex);
    items.push({ ...base, sets, restSec, completedSets: Array(sets).fill(false),
      reps: interval ? '30 s' : strength ? '5' : '10',
      weight: base.weight === '10 kg' ? '' : base.weight });
  }
  return items;
}

export function alternatives(ex, exercises, equipment, items) {
  const cardio = newRoutineItem(ex).kind === 'cardio';
  const group = stations.find(row => row.includes(ex.slug));
  return exercises.filter(other =>
    !items.some(it => it.exerciseId === other.id) &&
    other.equipment.every(eq => equipment.includes(eq)) &&
    (cardio ? newRoutineItem(other).kind === 'cardio' :
      !newRoutineItem(other).kind && !other.equipment.includes('Cardio Machine') &&
      (group ? group.includes(other.slug) : other.primaryMuscles[0] === ex.primaryMuscles[0] && other.mechanic === ex.mechanic)))
    .sort((a,b) => Number(b.difficulty === ex.difficulty) - Number(a.difficulty === ex.difficulty));
}

const number = value => Number(String(value).replace(',', '.'));
export function metrics(ex) {
  if (ex.kind === 'cardio') return {};
  const entries = ex.entries ?? previousSets([{ exercises: [ex] }], ex.exerciseId);
  let load = 0, volume = 0, strength = 0;
  for (const entry of entries) {
    const match = String(entry.weight).trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i);
    if (!match) continue;
    const kg = number(match[1]);
    load = Math.max(load, kg);
    if (!/^\d+$/.test(String(entry.reps).trim())) continue;
    const reps = number(entry.reps);
    volume += kg * reps;
    if (reps > 0 && reps <= 12) strength = Math.max(strength, reps === 1 ? kg : kg * (1 + reps / 30));
  }
  return { load, volume, strength };
}

export function seriesFor(history, id) {
  return history.flatMap(session => {
    const ex = session.exercises?.find(e => e.exerciseId === id && e.setsDone);
    return ex ? [{ date: localDay(new Date(session.dateISO)), ...metrics(ex) }] : [];
  }).reverse();
}

export function records(session, history) {
  return session.exercises.flatMap(ex => {
    const { load } = metrics(ex);
    const old = Math.max(0, ...seriesFor(history, ex.exerciseId).map(s => s.load || 0));
    return old && load > old ? [{ name: ex.name, load, old }] : [];
  });
}
