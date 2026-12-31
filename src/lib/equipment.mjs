export const EQUIPMENT = {
  Dumbbell: 'Mancuernas', Barbell: 'Barra', 'Weight Plate': 'Discos', Kettlebell: 'Pesa rusa', Bench: 'Banco',
  'Squat Rack': 'Soportes', 'Pull-up Bar': 'Barra de dominadas', 'Dip Bars': 'Paralelas', Band: 'Bandas elásticas',
  'Suspension Straps': 'TRX', 'Cable Machine': 'Poleas', Machine: 'Máquinas', Box: 'Cajón', Chair: 'Silla', Wall: 'Pared',
  Towel: 'Toalla', Bicycle: 'Bicicleta', Landmine: 'Ancla de barra', Pole: 'Pica', 'Stability Ball': 'Pelota suiza',
  Slider: 'Deslizadores', Backpack: 'Mochila', 'Medicine Ball': 'Balón medicinal', Sled: 'Trineo',
  'Battle Ropes': 'Cuerdas de batalla', Dowel: 'Palo', 'Foam Roller': 'Rodillo', 'Wrist Roller': 'Rodillo de muñeca', 'Jump Rope': 'Comba',
  'Climbing Rope': 'Cuerda de trepar', 'Ab Wheel': 'Rueda abdominal',
};
const IMAGES = { Machine: 'CommercialMachine', 'Cable Machine': 'HomeMultiGym', Wall: null, 'Ab Wheel': null };
export const imageOf = key => (key in IMAGES ? IMAGES[key] : key.replace(/[^A-Za-z]/g, ''));

export const PRESETS = {
  cuerpo: { name: 'Solo mi cuerpo', items: ['Chair', 'Wall', 'Towel'] },
  basico: { name: 'Lo básico', items: ['Chair', 'Wall', 'Towel', 'Dumbbell', 'Bench', 'Band', 'Pull-up Bar'] },
  todo: { name: 'Lo tengo todo', items: Object.keys(EQUIPMENT) },
};
export const canDo = (ex, owned) => ex.equipment.every(e => e === 'Bodyweight' || owned.includes(e));
