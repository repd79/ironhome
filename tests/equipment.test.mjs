import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyEquipmentList, upgradeEquipment, newRoutineItem, DEFAULT_HOME_EQUIPMENT } from '../src/data/muscles.js';
import { loggedWork, describeSet, previousSets } from '../src/utils/workout.mjs';

test('la actualización conserva selecciones personalizadas y evita duplicados', () => {
  const equipment = upgradeEquipment(['Bench', 'Wall', 'Band']);
  assert.ok(equipment.includes('Wall'));
  assert.ok(!equipment.includes('Barbell'));
  assert.ok(equipment.includes('Mini Band'));
  assert.deepEqual(upgradeEquipment(equipment), equipment);
});

test('distingue aparatos de cardio y tipos de goma', () => {
  for (const [slug, key] of [['rowing-sprint', 'Rowing Machine'], ['assault-bike', 'Air Bike'], ['tempo-run', 'Treadmill']]) {
    assert.deepEqual(classifyEquipmentList(['Machine'], slug), [key]);
  }
  assert.ok(!DEFAULT_HOME_EQUIPMENT.includes(classifyEquipmentList(['Machine'], 'elliptical')[0]));
  assert.deepEqual(classifyEquipmentList(['Band'], 'band-squat'), ['Mini Band']);
  assert.deepEqual(classifyEquipmentList(['Band', 'Bench'], 'band-leg-curl'), ['Band', 'Bench']);
});

test('el cardio guarda tiempo y distancia sin reutilizar cargas antiguas', () => {
  const item = newRoutineItem({ id: 'bike', slug: 'assault-bike', equipment: ['Air Bike'] });
  assert.equal(item.weight, '');
  item.entries = [{ reps: '20 min', weight: '6 km' }];
  item.completedSets[0] = true;
  const session = loggedWork([item], new Map());
  assert.deepEqual(previousSets([session], 'bike'), []);
  assert.equal(describeSet(previousSets([session], 'bike', 'cardio')[0], item.kind), '20 min · 6 km');
});
