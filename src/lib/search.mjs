export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const STOP = new Set(['de', 'del', 'la', 'el', 'con', 'en', 'a', 'y', 'las', 'los', 'al']);
const stem = w => w.length > 4 ? w.replace(/(es|s)$/, '') : w;
const words = s => norm(s).split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)).map(stem);
/** Cada palabra buscada debe ser el principio de alguna palabra del texto: "pres banc" encuentra "press de banca". */
export function matches(text, query) {
  const have = words(text);
  return words(query).every(q => have.some(w => w.startsWith(q) || (q.length > 3 && w.startsWith(q.replace(/(.)\1/g, '$1')))));
}
