import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../public/catalog.es.json' with { type: 'json' };
import { classifyEquipmentList, DEFAULT_HOME_EQUIPMENT as equipment } from '../src/data/muscles.js';
import { generate, goals, metrics, records, alternatives, weekFor } from '../src/utils/training.mjs';
import { restore, readBackup, STORAGE_KEYS } from '../src/utils/backup.mjs';

const exercises = catalog.exercises.map(ex => ({ ...ex, equipment: classifyEquipmentList(ex.equipment, ex.slug) }));
const byId = new Map(exercises.map(ex => [ex.id,ex]));
const options = { exercises, equipment, history: [], minutes:30, goal:'Fuerza' };

test('las siete modalidades respetan el equipo y los límites de series', () => {
  for (const goal of goals) for (const minutes of [15,20,30,45,60]) {
    const items = generate({ ...options, goal, minutes });
    assert.ok(items.length, goal);
    assert.equal(new Set(items.map(i => i.exerciseId)).size, items.length);
    assert.ok(items.every(i => i.sets > 0 && i.sets <= 10 && i.completedSets.length === i.sets));
    assert.ok(items.every(i => byId.get(i.exerciseId).equipment.every(key => equipment.includes(key))));
    if (goal === 'Híbrido') assert.ok(items.some(i => i.kind === 'cardio') && items.some(i => !i.kind));
    if (goal === 'TRX y gomas') assert.ok(items.every(i => byId.get(i.exerciseId).equipment.some(k => ['Suspension Straps','Band','Mini Band'].includes(k))));
  }
  assert.deepEqual(generate({...options, goal:'Resistencia',equipment:['Band']}), []);
});

test('la recuperación modifica la prioridad y los cambios evitan duplicados', () => {
  const first = byId.get(generate(options)[0].exerciseId);
  const recent = [{ dateISO:new Date().toISOString(), muscles:first.primaryMuscles }];
  const items = generate({...options,history:recent});
  assert.ok(!byId.get(items[0].exerciseId).primaryMuscles.some(m => first.primaryMuscles.includes(m)));
  const swaps = alternatives(first, exercises, ['Bodyweight'], items);
  assert.ok(swaps.length);
  assert.ok(swaps.every(ex => ex.equipment.every(k => k === 'Bodyweight') && !items.some(i => i.exerciseId === ex.id)));
});

test('una semana cruza el año sin cambiar de día local', () => {
  assert.deepEqual(weekFor('2027-01-03'), ['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
});

test('las marcas requieren superar una sesión anterior y el volumen excluye rangos', () => {
  const ex = { name:'Press', exerciseId:'p', setsDone:3, entries:[
    {weight:'12,5 kg',reps:'6'}, {weight:'10',reps:'8-10'}, {weight:'Corporal',reps:'10'}
  ]};
  assert.deepEqual(metrics(ex), {load:12.5, volume:75, strength:15});
  const session = {exercises:[ex], dateISO:new Date().toISOString()};
  assert.deepEqual(records(session, []), []);
  assert.deepEqual(records(session, [session]), []);
  const better = { exercises:[{...ex,entries:[{weight:'15',reps:'4'}]}] };
  assert.deepEqual(records(better,[session]), [{name:'Press',load:15,old:12.5}]);
});

test('la restauración valida el formato y revierte cambios si se llena el almacenamiento', () => {
  const data = { ROUTINES:[{id:'one',name:'A',items:generate(options)}], ACTIVE_ROUTINE_ID:'one', HOME_EQUIP:equipment,
    ONLY_HOME:true,HISTORY:[],FAVORITES:[],PLAN:{},MEASUREMENTS:[] };
  assert.deepEqual(readBackup(JSON.stringify({format:'ironhome-1',data})),data);
  assert.throws(() => readBackup(JSON.stringify({format:'ironhome-1',data:{...data,HISTORY:[{}]}})));
  const map = new Map([[STORAGE_KEYS.ROUTINES,'original']]);
  const storage = { getItem:k => map.get(k) ?? null, removeItem:k => map.delete(k),
    setItem(k,v) { if(k === STORAGE_KEYS.PLAN) throw new Error('quota'); map.set(k,v); } };
  assert.throws(() => restore(storage,data));
  assert.deepEqual([...map],[[STORAGE_KEYS.ROUTINES,'original']]);
});
