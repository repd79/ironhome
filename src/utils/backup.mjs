export const STORAGE_KEYS = {
  ROUTINES: 'ironhome_pro_routines_v1',
  ACTIVE_ROUTINE_ID: 'ironhome_pro_active_routine_v1',
  HOME_EQUIP: 'ironhome_pro_home_equip_v4',
  ONLY_HOME: 'ironhome_pro_only_home_v1',
  HISTORY: 'ironhome_pro_history_v1',
  FAVORITES: 'ironhome_favorites_v1',
  PLAN: 'ironhome_plan_v1',
  MEASUREMENTS: 'ironhome_measurements_v1'
};

const text = v => typeof v === 'string';
const list = (v, check) => Array.isArray(v) && v.every(check);
const date = v => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
const count = n => Number.isInteger(n) && n >= 0 && n <= 10;
const value = v => text(v) || Number.isFinite(v);
const entry = e => e && value(e.reps) && value(e.weight);
const optionalEntries = entries => entries == null || list(entries, e => !e || (typeof e === 'object' &&
  (e.weight == null || value(e.weight)) && (e.reps == null || value(e.reps))));
const item = i => text(i.exerciseId) && entry(i) && count(i.sets) && i.sets > 0 &&
  list(i.completedSets, v => typeof v === 'boolean') && i.completedSets.length === i.sets &&
  optionalEntries(i.entries) && Number.isFinite(i.restSec);
const validSession = s => text(s.id) && text(s.routineName) && text(s.dateISO) && Number.isFinite(Date.parse(s.dateISO)) &&
  Number.isFinite(s.durationSec) && Number.isFinite(s.completedSets) && Number.isFinite(s.totalSets) &&
  text(s.rpe) && list(s.muscles, text) && list(s.exercises, ex => text(ex.exerciseId) && text(ex.name) &&
    count(ex.setsDone) && count(ex.setsPlanned) && (ex.entries ? list(ex.entries, e => entry(e) && count(e.index)) : entry(ex)));
const measure = m => text(m.id) && date(m.date) && text(m.photo) &&
  (!m.photo || /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(m.photo)) &&
  ['kg','hip','arm','waist','chest','thigh'].every(key => m[key] == null || Number.isFinite(m[key]));

export function readBackup(source) {
  const { format, data } = JSON.parse(source);
  if (format !== 'ironhome-1' || !list(data.ROUTINES, r => text(r.id) && text(r.name) &&
    (r.elapsedSec == null || Number.isFinite(r.elapsedSec)) && list(r.items, item)) ||
    !data.ROUTINES.some(r => r.id === data.ACTIVE_ROUTINE_ID) ||
    !list(data.HOME_EQUIP,text) || !data.HOME_EQUIP.length || typeof data.ONLY_HOME !== 'boolean' ||
    !list(data.HISTORY,validSession) || !list(data.FAVORITES,text) || !list(data.MEASUREMENTS,measure) ||
    !data.PLAN || typeof data.PLAN !== 'object' || Array.isArray(data.PLAN) ||
    !Object.entries(data.PLAN).every(([day,id]) => date(day) && text(id))) {
    throw new Error('Copia de IronHome no válida');
  }
  return data;
}

export function restore(storage, data) {
  const keys = Object.entries(STORAGE_KEYS);
  const old = keys.map(([,key]) => [key, storage.getItem(key)]);
  try {
    for (const [field,key] of keys) storage.setItem(key, JSON.stringify(data[field]));
  } catch (error) {
    for (const [key] of old) storage.removeItem(key);
    for (const [key,content] of old) if (content !== null) storage.setItem(key, content);
    throw error;
  }
}
