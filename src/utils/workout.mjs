export function setValues(item, index) {
  return { reps: item.reps, weight: item.weight, ...item.entries?.[index] };
}

export function describeSet(entry, kind) {
  if (kind === 'cardio') return [entry.reps, entry.weight].filter(Boolean).join(' · ') || 'Completado';
  return [entry.reps, entry.weight].filter(Boolean).join(' × ');
}

export function previousSets(history, exerciseId, kind) {
  for (const session of history) {
    const ex = session.exercises?.find(e => e.exerciseId === exerciseId && e.kind === kind && e.setsDone > 0);
    if (ex) return ex.entries ?? Array.from({ length: ex.setsDone }, (_, index) => ({
      index, reps: ex.reps, weight: ex.weight
    }));
  }
  return [];
}

export function loggedWork(items, exercisesById) {
  const muscles = new Set();
  const exercises = [];
  for (const item of items) {
    const entries = item.completedSets.flatMap((done, index) =>
      done ? [{ index, ...setValues(item, index) }] : []);
    if (!entries.length) continue;
    const ex = exercisesById.get(item.exerciseId);
    ex?.primaryMuscles?.forEach(m => muscles.add(m));
    exercises.push({
      exerciseId: item.exerciseId,
      kind: item.kind,
      name: ex?.name || item.exerciseId,
      setsDone: entries.length,
      setsPlanned: item.sets,
      entries
    });
  }
  return { exercises, muscles: [...muscles] };
}
