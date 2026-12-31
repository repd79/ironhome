// 18 animaciones no tienen ficha en el catálogo: su material y dificultad se indican aquí.
const EXTRA = {
  curl_barra: [['Barbell'], 'beginner'], zancada: [['Dumbbell'], 'beginner'], gemelos: [['Dumbbell'], 'beginner'],
  buenos_dias: [['Barbell'], 'intermediate'], abduccion_tumbado: [['Bodyweight'], 'beginner'], giro_ruso: [['Weight Plate'], 'intermediate'],
  rueda: [['Ab Wheel'], 'advanced'], remo_neutro_manc: [['Dumbbell'], 'intermediate'], remo_kb_banco: [['Kettlebell', 'Bench'], 'intermediate'],
  cara_rodillas: [['Cable Machine'], 'beginner'], aperturas_banco_polea: [['Cable Machine', 'Bench'], 'intermediate'], empuje_una: [['Bodyweight', 'Bench'], 'intermediate'],
  sumo_tiron: [['Barbell'], 'advanced'], sent_arranque: [['Barbell'], 'advanced'], kb_arrancada: [['Kettlebell'], 'advanced'],
  cuerda_trepar: [['Climbing Rope'], 'advanced'], pino: [['Bodyweight', 'Wall'], 'advanced'], comba_doble: [['Jump Rope'], 'advanced'],
};

// Ejercicios en los que la figura 3D lleva una sola mancuerna. En los demás, dos.
const SINGLE = new Set(`remo_mancuerna goblet pullover curl_concentrado copa sent_sumo bulgara_goblet zancada_adel_goblet zancada_atras_goblet zancada_goblet press_pie_uno press_pie_uno_neutro banca_una flex_manc curl_uno martillo_uno menton_uno copa_uno empuje_una_manc paseo_manc_uno reverencia_manc buenos_manc abdominal_manc ruso_manc lateral_plancha_manc lateral_plancha_eleva manc_arrancada manc_cargada_press turco_manc pronacion pajaro_uno molino_manc halo_manc rumano_cruzado femoral_manc crunch_decl_manc paralelas_manc thrust_alto thrust_cuatro puente_alto predicador_uno lateral_suelo tibial_manc lat_incl_manc sissy_goblet gemelo_una_disco lateral_banco`.split(' '));

export function buildExercises(cat, catalog) {
  const bySlug = Object.fromEntries(catalog.exercises.map(e => [e.slug, e]));
  return Object.fromEntries(Object.entries(cat.cat).map(([key, v]) => {
    const e = bySlug[v.app?.[0]] ?? {};
    const es = catalog.es.exercises[e.slug] ?? {};
    const [equipment, difficulty] = EXTRA[key] ?? [key === 'comba' ? ['Jump Rope'] : e.equipment, e.difficulty];
    return [key, { key, name: v.n, group: v.g, material: v.m, muscles: v.p, assistants: v.s ?? '',
      primary: v.p.split(', ').filter(Boolean), secondary: (v.s ?? '').split(', ').filter(Boolean),
      equipment, difficulty, pair: Boolean(equipment?.includes('Dumbbell')) && !SINGLE.has(key), text: es.description ?? '', aliases: (es.aliases ?? []).join(' ') }];
  }));
}
