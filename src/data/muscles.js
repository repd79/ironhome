// MoveKit CDN endpoints (697 exercises + full Spanish i18n)
export const MOVEKIT_EXERCISES_URL =
  'https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data/exercises.json';
export const MOVEKIT_ES_URL =
  'https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data/i18n/es.json';

export const EXTRA_EQUIPMENT = {
  Band: 'Gomas largas',
  'Mini Band': 'Gomas cortas',
  'Suspension Straps': 'TRX / Suspensión',
  Kettlebell: 'Kettlebell / Pesa rusa',
  'Rowing Machine': 'Máquina de remo',
  Treadmill: 'Cinta de correr',
  'Air Bike': 'Air Bike'
};

export const DEFAULT_HOME_EQUIPMENT = [
  'Bodyweight',
  'Pull-up Bar',
  'Dip Bars',
  'Dumbbell',
  'Barbell',
  'Bench',
  'Home Multi-Gym',
  'Weight Plate',
  ...Object.keys(EXTRA_EQUIPMENT)
];

export function upgradeEquipment(previous) {
  if (!Array.isArray(previous) || !previous.length) return DEFAULT_HOME_EQUIPMENT;
  return [...new Set([...previous, ...Object.keys(EXTRA_EQUIPMENT)])];
}

// MoveKit groups bands together. These movements use a short loop above the knees or at the ankles.
const MINI_BAND = new Set(['band-glute-bridge', 'band-squat', 'banded-clamshell', 'banded-monster-walk']);
const CARDIO = new Map([
  ['assault-bike', 'Air Bike'],
  ...['rowing-intervals', 'rowing-machine-steady-state', 'rowing-sprint'].map(id => [id, 'Rowing Machine']),
  ...['incline-treadmill-walk', 'treadmill-run', 'long-run', 'tempo-run'].map(id => [id, 'Treadmill'])
]);

export function defaultLoad(equipment) {
  if (equipment.includes('Mini Band') || equipment.includes('Band')) return 'Banda';
  return equipment.every(eq => eq === 'Bodyweight' || eq === 'Suspension Straps') ? 'Corporal' : '10 kg';
}

export function newRoutineItem(ex) {
  const cardio = CARDIO.has(ex.slug);
  const sets = cardio ? 1 : 3;
  return {
    exerciseId: ex.id, sets,
    ...(cardio ? { kind: 'cardio', reps: '', weight: '' } : { reps: '10-12', weight: defaultLoad(ex.equipment) }),
    restSec: 90, completedSets: Array(sets).fill(false)
  };
}

// Slugs from MoveKit's generic "Machine" category that genuinely belong on a home multi-gym station
export const HOME_MULTIGYM_SLUGS = new Set([
  'machine-chest-press',
  'machine-pec-fly',
  'reverse-pec-deck',
  'machine-leg-extension',
  'seated-leg-curl',
  'lying-leg-curl',
  'cable-single-leg-laying-leg-curl',
  'machine-neutral-row',
  'machine-underhand-row',
  'machine-tricep-extension',
  'machine-preacher-curl',
  'machine-lateral-raise',
  'selectorized-overhead-press-machine',
  'machine-crunch'
]);

const CARDIO_MACHINE_PATTERNS = [
  'elliptical',
  'arc-trainer',
  'indoor-cycling',
  'stair-climber',
  'versaclimber',
  'ski-erg'
];

export function classifyEquipmentList(rawEquipment, slug = '') {
  const list = Array.isArray(rawEquipment) && rawEquipment.length > 0 ? rawEquipment : ['Bodyweight'];
  const mapped = list.map((eq) => {
    if (eq === 'Band' && MINI_BAND.has(slug)) return 'Mini Band';
    if (eq === 'Machine' && CARDIO.has(slug)) return CARDIO.get(slug);
    if (eq === 'Cable Machine') return 'Home Multi-Gym';
    if (eq !== 'Machine') return eq;
    if (HOME_MULTIGYM_SLUGS.has(slug)) return 'Home Multi-Gym';
    if (slug.startsWith('smith-machine')) return 'Smith Machine';
    if (CARDIO_MACHINE_PATTERNS.some((p) => slug.includes(p))) return 'Cardio Machine';
    return 'Commercial Machine';
  });

  // Deduplicate while preserving order
  return Array.from(new Set(mapped));
}

export const EQUIPMENT_ES_FALLBACK = {
  Bodyweight: 'Peso corporal',
  'Pull-up Bar': 'Barra de dominadas',
  'Dip Bars': 'Barras paralelas',
  Dumbbell: 'Mancuernas',
  Barbell: 'Barra',
  Bench: 'Banco de pesas',
  'Home Multi-Gym': 'Máquina multiusos',
  'Cable Machine': 'Polea / Multiusos',
  'Weight Plate': 'Discos',
  'Smith Machine': 'Máquina Smith',
  'Commercial Machine': 'Máquinas de gimnasio',
  'Cardio Machine': 'Otras máquinas de cardio',
  'Squat Rack': 'Rack de sentadillas',
  ...EXTRA_EQUIPMENT,
  Box: 'Cajón',
  Chair: 'Silla',
  Wall: 'Pared',
  'Stability Ball': 'Pelota suiza',
  'Foam Roller': 'Rodillo de espuma',
  'Medicine Ball': 'Balón medicinal',
  Towel: 'Toalla',
  Landmine: 'Landmine',
  Slider: 'Disco deslizante',
  Pole: 'Bastón',
  Backpack: 'Mochila',
  Bicycle: 'Bicicleta',
  Sled: 'Trineo',
  'Battle Ropes': 'Cuerdas de batalla',
  Dowel: 'Palo',
  'Wrist Roller': 'Rodillo de muñeca'
};

export const MUSCLE_ES_FALLBACK = {
  Chest: 'Pecho',
  Back: 'Espalda',
  Shoulders: 'Hombros',
  Biceps: 'Bíceps',
  Triceps: 'Tríceps',
  Forearms: 'Antebrazos',
  Trapezius: 'Trapecio',
  Core: 'Core / Abdomen',
  'Lower Back': 'Zona lumbar',
  Quadriceps: 'Cuádriceps',
  Hamstrings: 'Isquiotibiales',
  Glutes: 'Glúteos',
  Calves: 'Gemelos',
  Adductors: 'Aductores',
  Tibialis: 'Tibial anterior',
  Neck: 'Cuello'
};

export const DIFFICULTY_ES = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado'
};

// Mapping MoveKit muscle names -> react-muscle-highlighter slugs
export const MUSCLE_TO_SLUGS = {
  Chest: ['chest'],
  Back: ['upper-back'],
  Shoulders: ['deltoids'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Forearms: ['forearm'],
  Trapezius: ['trapezius'],
  Core: ['abs', 'obliques'],
  'Lower Back': ['lower-back'],
  Quadriceps: ['quadriceps'],
  Hamstrings: ['hamstring'],
  Glutes: ['gluteal'],
  Calves: ['calves'],
  Adductors: ['adductors'],
  Tibialis: ['tibialis'],
  Neck: ['neck']
};

// Reverse mapping: react-muscle-highlighter slug -> MoveKit muscle name
export const SLUG_TO_MUSCLE = {
  chest: 'Chest',
  'upper-back': 'Back',
  deltoids: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Forearms',
  trapezius: 'Trapezius',
  abs: 'Core',
  obliques: 'Core',
  'lower-back': 'Lower Back',
  quadriceps: 'Quadriceps',
  hamstring: 'Hamstrings',
  gluteal: 'Glutes',
  calves: 'Calves',
  adductors: 'Adductors',
  tibialis: 'Tibialis',
  neck: 'Neck'
};

// Curated preset routines built dynamically from the loaded catalog
// Each slot specifies preferred muscle + optional equipment/keyword preference so every preset has great, realistic home exercises
export const PRESET_ROUTINE_SPECS = [
  {
    id: 'preset-fullbody',
    name: 'Full Body Casero',
    description: 'Cuerpo completo usando tu banco, mancuernas, barra y dominadas.',
    tag: 'Equilibrada · 45 min',
    banner: './assets/program-fullbody.jpg',
    slots: [
      { muscle: 'Chest', preferEquip: ['Dumbbell', 'Barbell', 'Bench'], sets: 4, reps: '8-10', restSec: 90 },
      { muscle: 'Back', preferEquip: ['Pull-up Bar', 'Barbell', 'Cable Machine'], sets: 4, reps: '8-10', restSec: 90 },
      { muscle: 'Quadriceps', preferEquip: ['Barbell', 'Dumbbell'], sets: 4, reps: '10-12', restSec: 90 },
      { muscle: 'Shoulders', preferEquip: ['Dumbbell', 'Barbell'], sets: 3, reps: '10-12', restSec: 75 },
      { muscle: 'Hamstrings', preferEquip: ['Barbell', 'Dumbbell'], sets: 3, reps: '10-12', restSec: 75 },
      { muscle: 'Core', preferEquip: ['Bodyweight', 'Pull-up Bar'], sets: 3, reps: '12-15', restSec: 60 }
    ]
  },
  {
    id: 'preset-upper',
    name: 'Tren Superior (Empuje y Tirón)',
    description: 'Pecho, espalda, hombros, bíceps y tríceps con tu equipo en casa.',
    tag: 'Hipertrofia · 50 min',
    banner: './assets/program-upper.jpg',
    slots: [
      { muscle: 'Chest', preferEquip: ['Barbell', 'Bench', 'Dumbbell'], sets: 4, reps: '8-10', restSec: 90 },
      { muscle: 'Back', preferEquip: ['Pull-up Bar', 'Cable Machine'], sets: 4, reps: '8-12', restSec: 90 },
      { muscle: 'Chest', preferEquip: ['Dip Bars', 'Dumbbell'], sets: 3, reps: '10-12', restSec: 75 },
      { muscle: 'Shoulders', preferEquip: ['Dumbbell', 'Cable Machine'], sets: 3, reps: '12-15', restSec: 60 },
      { muscle: 'Biceps', preferEquip: ['Dumbbell', 'Barbell'], sets: 3, reps: '10-12', restSec: 60 },
      { muscle: 'Triceps', preferEquip: ['Cable Machine', 'Dip Bars', 'Dumbbell'], sets: 3, reps: '10-12', restSec: 60 }
    ]
  },
  {
    id: 'preset-lower',
    name: 'Tren Inferior (Pierna y Glúteo)',
    description: 'Cuádriceps, isquiotibiales, glúteos y gemelos con barra, mancuernas y máquina.',
    tag: 'Fuerza · 45 min',
    banner: './assets/program-lower.jpg',
    slots: [
      { muscle: 'Quadriceps', preferEquip: ['Barbell', 'Dumbbell'], sets: 4, reps: '8-10', restSec: 120 },
      { muscle: 'Glutes', preferEquip: ['Barbell', 'Bench', 'Dumbbell'], sets: 4, reps: '10-12', restSec: 90 },
      { muscle: 'Hamstrings', preferEquip: ['Barbell', 'Home Multi-Gym', 'Dumbbell'], sets: 3, reps: '10-12', restSec: 90 },
      { muscle: 'Quadriceps', preferEquip: ['Home Multi-Gym', 'Dumbbell'], sets: 3, reps: '12-15', restSec: 75 },
      { muscle: 'Calves', preferEquip: ['Dumbbell', 'Barbell', 'Bodyweight'], sets: 4, reps: '15-20', restSec: 60 }
    ]
  },
  {
    id: 'preset-core',
    name: 'Core y Zona Media',
    description: 'Abdomen, oblicuos y zona lumbar para estabilidad y fuerza central.',
    tag: 'Core · 25 min',
    banner: './assets/hero-cover.jpg',
    slots: [
      { muscle: 'Core', preferEquip: ['Bodyweight'], sets: 3, reps: '15-20', restSec: 45 },
      { muscle: 'Core', preferEquip: ['Pull-up Bar', 'Bodyweight'], sets: 3, reps: '10-15', restSec: 60 },
      { muscle: 'Core', preferEquip: ['Cable Machine', 'Weight Plate', 'Bodyweight'], sets: 3, reps: '12-15', restSec: 60 },
      { muscle: 'Lower Back', preferEquip: ['Bodyweight', 'Bench', 'Machine'], sets: 3, reps: '12-15', restSec: 60 },
      { muscle: 'Core', preferEquip: ['Bodyweight'], sets: 3, reps: '45s', restSec: 45 }
    ]
  },
  {
    id: 'preset-bodyweight',
    name: 'Solo Peso Corporal (Sin equipo)',
    description: 'Entrena en cualquier sitio sin pesas ni máquinas.',
    tag: 'Sin equipo · 35 min',
    banner: './assets/program-upper.jpg',
    onlyBodyweight: true,
    slots: [
      { muscle: 'Chest', preferEquip: ['Bodyweight'], sets: 4, reps: '12-15', restSec: 60 },
      { muscle: 'Quadriceps', preferEquip: ['Bodyweight'], sets: 4, reps: '15-20', restSec: 60 },
      { muscle: 'Glutes', preferEquip: ['Bodyweight'], sets: 3, reps: '15', restSec: 60 },
      { muscle: 'Shoulders', preferEquip: ['Bodyweight'], sets: 3, reps: '10-12', restSec: 60 },
      { muscle: 'Core', preferEquip: ['Bodyweight'], sets: 3, reps: '15-20', restSec: 45 },
      { muscle: 'Lower Back', preferEquip: ['Bodyweight'], sets: 3, reps: '12-15', restSec: 45 }
    ]
  }
];

export function buildPresetItems(spec, exercises, allowedEquipment) {
  const usedIds = new Set();
  const items = [];

  for (const slot of spec.slots) {
    const candidates = exercises.filter((ex) => {
      if (CARDIO.has(ex.slug) || ex.equipment.includes('Cardio Machine')) return false;
      if (usedIds.has(ex.id)) return false;
      if (!ex.primaryMuscles.includes(slot.muscle)) return false;
      if (spec.onlyBodyweight) {
        return ex.equipment.every((eq) => eq === 'Bodyweight');
      }
      return ex.equipment.every((eq) => allowedEquipment.includes(eq));
    });

    // Prefer compound exercises with matching preferred equipment
    candidates.sort((a, b) => {
      const aPref = slot.preferEquip?.some((e) => a.equipment.includes(e)) ? 2 : 0;
      const bPref = slot.preferEquip?.some((e) => b.equipment.includes(e)) ? 2 : 0;
      const aComp = a.mechanic === 'compound' ? 1 : 0;
      const bComp = b.mechanic === 'compound' ? 1 : 0;
      return bPref + bComp - (aPref + aComp);
    });

    const picked = candidates[0];
    if (picked) {
      usedIds.add(picked.id);
      items.push({
        exerciseId: picked.id,
        sets: slot.sets,
        reps: slot.reps,
        weight: defaultLoad(picked.equipment),
        restSec: slot.restSec || 90,
        completedSets: Array(slot.sets).fill(false)
      });
    }
  }

  return items;
}
