import test from 'node:test';
import assert from 'node:assert/strict';
import { loggedWork, previousSets, setValues } from '../src/utils/workout.mjs';

const catalog = new Map([
  ['a', { name: 'Press', primaryMuscles: ['Chest'] }],
  ['b', { name: 'Curl', primaryMuscles: ['Biceps'] }]
]);
const press = {
  exerciseId: 'a', sets: 3, reps: '10', weight: '20 kg',
  entries: [{ weight: '17 kg' }, null, { reps: '7' }],
  completedSets: [true, false, true]
};

test('editar una serie conserva los valores de las demás', () => {
  assert.deepEqual(setValues(press, 0), { weight: '17 kg', reps: '10' });
  assert.deepEqual(setValues(press, 1), { weight: '20 kg', reps: '10' });
  assert.deepEqual(setValues(press, 2), { weight: '20 kg', reps: '7' });
});

test('solo cuenta ejercicios realizados y mantiene el índice original de cada serie', () => {
  const curl = { exerciseId: 'b', completedSets: [false, false] };
  const session = loggedWork([press, curl], catalog);
  assert.deepEqual(session.muscles, ['Chest']);
  assert.equal(session.exercises.length, 1);
  assert.equal(session.exercises[0].setsDone, 2);
  assert.deepEqual(previousSets([session], 'a').map(s => s.index), [0, 2]);
  assert.deepEqual(previousSets([session], 'b'), []);
});

test('el historial antiguo conserva el último registro con series hechas', () => {
  const old = { exerciseId: 'a', setsDone: 1, weight: '15 kg', reps: '8' };
  const history = [{ exercises: [{ ...old, setsDone: 0 }] }, { exercises: [old] }];
  assert.deepEqual(previousSets(history, 'a'), [{ index: 0, weight: '15 kg', reps: '8' }]);
});
