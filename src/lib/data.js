import { buildExercises } from './exercises.mjs';

export async function loadExercises() {
  const [cat, catalog] = await Promise.all(['cat.json', 'catalog.es.json'].map(async f => {
    const r = await fetch(`./${f}`);
    if (!r.ok) throw new Error(`No se pudo leer ${f}`);
    return r.json();
  }));
  return buildExercises(cat, catalog);
}
