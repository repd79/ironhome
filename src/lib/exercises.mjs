// 18 animaciones no tienen ficha en el catálogo: su material y dificultad se indican aquí.
const EXTRA = {
  curl_barra: [['Barbell'], 'beginner'], zancada: [['Dumbbell'], 'beginner'], gemelos: [['Dumbbell'], 'beginner'],
  buenos_dias: [['Barbell'], 'intermediate'], abduccion_tumbado: [['Bodyweight'], 'beginner'], giro_ruso: [['Weight Plate'], 'intermediate'],
  rueda: [['Ab Wheel'], 'advanced'], remo_neutro_manc: [['Dumbbell'], 'intermediate'], remo_kb_banco: [['Kettlebell', 'Bench'], 'intermediate'],
  cara_rodillas: [['Cable Machine'], 'beginner'], aperturas_banco_polea: [['Cable Machine', 'Bench'], 'intermediate'], empuje_una: [['Bodyweight', 'Bench'], 'intermediate'],
  sumo_tiron: [['Barbell'], 'advanced'], sent_arranque: [['Barbell'], 'advanced'], kb_arrancada: [['Kettlebell'], 'advanced'],
  cuerda_trepar: [['Climbing Rope'], 'advanced'], pino: [['Bodyweight', 'Wall'], 'advanced'], comba_doble: [['Jump Rope'], 'advanced'],
};

export function buildExercises(cat, catalog) {
  const bySlug = Object.fromEntries(catalog.exercises.map(e => [e.slug, e]));
  return Object.fromEntries(Object.entries(cat.cat).map(([key, v]) => {
    const e = bySlug[v.app?.[0]] ?? {};
    const es = catalog.es.exercises[e.slug] ?? {};
    const [equipment, difficulty] = EXTRA[key] ?? [key === 'comba' ? ['Jump Rope'] : e.equipment, e.difficulty];
    return [key, { key, name: v.n, group: v.g, material: v.m, muscles: v.p, assistants: v.s ?? '',
      primary: v.p.split(', ').filter(Boolean), secondary: (v.s ?? '').split(', ').filter(Boolean),
      equipment, difficulty, text: es.description ?? '', aliases: (es.aliases ?? []).join(' ') }];
  }));
}
