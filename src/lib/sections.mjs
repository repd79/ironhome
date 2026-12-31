// Cada ejercicio: [clave, series, desde, hasta, unidad, descanso, indicación]
const S = 's', R = 'reps';

export const TRAINING = [
  { id: 'isometricos', name: 'Isométricos', text: 'Aguantas la posición sin moverte. No contengas la respiración.', items: [
    ['plancha', 3, 20, 45, S, 60, 'Cuerpo en línea, sin hundir la cadera.'], ['plancha_lateral', 3, 15, 30, S, 45, 'Cada lado.'],
    ['sent_pared', 3, 20, 45, S, 60, 'Baja solo hasta donde lo controles.'], ['puente', 3, 20, 40, S, 45, 'Sube y quédate arriba.'],
    ['zancada_fija', 3, 15, 30, S, 60, 'Cada pierna.'], ['hueco', 3, 10, 30, S, 60, 'Zona lumbar pegada al suelo.'],
    ['curl_toalla', 3, 10, 20, S, 60, 'Tira sin que la toalla se mueva.'], ['copenhague', 2, 10, 20, S, 75, 'Exigente para los aductores. Cada lado.']] },
  { id: 'excentricos', name: 'Excéntricos', text: 'La bajada manda: frena el peso despacio. Dan más agujetas, así que empieza con pocas series.', items: [
    ['nordico', 3, 3, 6, R, 120, 'Frena la caída todo lo que puedas y ayúdate con las manos.'], ['gemelo_excentrico', 3, 8, 12, R, 60, 'Sube con dos pies y baja con uno en 4 segundos.'],
    ['escalon_baja', 3, 6, 10, R, 75, 'Baja en 4 segundos. Cada pierna.'], ['sent_libre', 3, 8, 10, R, 75, 'Baja en 4 segundos y sube normal.'],
    ['flexiones', 3, 5, 10, R, 75, 'Baja en 4 segundos. Sube con las rodillas apoyadas si hace falta.'], ['dominadas_sup', 3, 3, 5, R, 120, 'Sube con ayuda de un cajón y baja en 5 segundos.'],
    ['femoral_toalla', 3, 6, 10, R, 75, 'Aleja los talones despacio.'], ['curl', 3, 8, 10, R, 60, 'Baja en 4 segundos.']] },
  { id: 'carrera', name: 'Técnica de carrera', text: 'Para atletismo. Hazla descansado, después de calentar, y para cuando pierdas la forma.', items: [
    ['puntas_talones', 2, 20, 30, S, 30, 'Pasos cortos y tronco alto.'], ['skipping', 4, 15, 20, S, 45, 'Rodilla arriba y pie bajo la cadera.'],
    ['rebotes', 3, 15, 20, S, 60, 'Contactos cortos, tobillo firme.'], ['zancada_sprint', 3, 6, 8, R, 60, 'Cada pierna. Sube la rodilla con brazo contrario.'],
    ['multisalto', 3, 6, 10, R, 90, 'Empuja hacia delante y cae suave.'], ['andar_zancada', 2, 8, 12, R, 60, 'Cada pierna. Tronco estable.'],
    ['equilibrio', 2, 20, 40, S, 30, 'Cada pierna.'], ['correr', 4, 15, 20, S, 90, 'Progresivos: acelera poco a poco, sin llegar al máximo.']] },
  { id: 'montana', name: 'Carrera de montaña', text: 'Fuerza para subir, freno para bajar y tobillos para terreno irregular.', items: [
    ['cajon_rodilla', 3, 8, 12, R, 75, 'Cada pierna. Para las subidas.'], ['escalon_baja', 3, 8, 10, R, 75, 'Baja en 4 segundos. Para las bajadas.'],
    ['escalon_equilibrio', 3, 6, 10, R, 60, 'Cada pierna. Rodilla en línea con el pie.'], ['soleo_flex', 3, 12, 20, R, 60, 'Rodillas dobladas todo el rato.'],
    ['tibial_pared', 3, 12, 20, R, 45, 'Levanta las puntas despacio.'], ['andar_zancada', 3, 10, 12, R, 75, 'Cada pierna.'],
    ['salto_lado_una', 3, 5, 8, R, 90, 'Cada pierna. Clava cada caída antes de repetir.'], ['plancha_lateral', 2, 20, 40, S, 45, 'Cada lado.']] },
  { id: 'saltos', name: 'Ejercicios de salto', text: 'Primero aprende a caer: rodillas en línea con los pies y sin ruido.', items: [
    ['recepcion', 3, 5, 6, R, 60, 'Cae y quédate quieto 2 segundos.'], ['salto_vertical', 3, 4, 6, R, 90, 'Recupera la postura en cada salto.'],
    ['salto_sent', 3, 5, 8, R, 90, 'Baja lo justo para empujar fuerte.'], ['salto_cajon', 3, 3, 5, R, 90, 'Baja andando, no saltando.'],
    ['salto_largo', 3, 3, 5, R, 90, 'Cae con las rodillas dobladas.'], ['comba', 3, 20, 40, S, 60, 'Saltos bajos.']] },
  { id: 'pliometria', name: 'Pliometría', text: 'Rebotes rápidos y a una pierna. Solo si ya controlas los ejercicios de salto y no tienes dolor. Deja 48 horas entre sesiones.', items: [
    ['rebotes', 3, 10, 15, R, 75, 'El mínimo tiempo en el suelo.'], ['patinador', 3, 5, 8, R, 90, 'Cada lado.'], ['salto_rodillas', 3, 4, 6, R, 120, 'Para si caes pesado.'],
    ['caida_una', 3, 4, 5, R, 90, 'Cada pierna.'], ['salto_una', 3, 4, 6, R, 120, 'Cada pierna.'], ['multisalto_una', 2, 4, 6, R, 120, 'Cada pierna.']] },
];

const LEG = ['Oíste un crujido al lesionarte o la zona ha cambiado de forma', 'No puedes apoyar el peso ni dar unos pasos', 'Está dormida, fría, azulada o con hormigueo', 'La pierna está hinchada, caliente o enrojecida (puede ser un trombo)'];
const ARM = ['El dolor es muy fuerte o empezó tras una caída o un golpe', 'No puedes mover el brazo o ha cambiado de forma', 'No sientes el brazo, o el hormigueo no se va', 'Tienes presión en el pecho o te falta el aire'];
const BACK = ['Se te duerme la zona genital o alrededor del ano', 'No puedes orinar, o no controlas la orina o las heces', 'Pierdes sensibilidad o fuerza en una o las dos piernas', 'Empezó tras un accidente grave, o tienes fiebre'];
const web = (name, url) => [name, url];
const NHS = u => `https://www.nhs.uk/conditions/${u}/`, AAOS = u => `https://www.orthoinfo.org/en/recovery/${u}-conditioning-program/`, PMC = u => `https://pmc.ncbi.nlm.nih.gov/articles/PMC${u}/`;
const SPRAIN = web('NHS: esguinces y distensiones', NHS('sprains-and-strains'));

export const REHAB = [
  { id: 'hernia', name: 'Hernia discal lumbar', text: 'Mantente activo: camina a ratos cortos y evita solo lo que empeore el dolor.', flags: BACK, sources: [web('NHS: hernia discal', NHS('slipped-disc')), web('AAOS: programa para la espalda', AAOS('spine'))], phases: [
    ['Calmar y mover', [['pelvis_sent', 2, 8, 10, R, 30, 'Movimiento pequeño y cómodo.'], ['bicho_muerto', 2, 5, 8, R, 45, 'Cada lado, sin despegar la espalda.'], ['perro_pajaro', 1, 3, 5, R, 45, 'Cada lado. Aguanta hasta 15 segundos arriba.'], ['puente', 1, 3, 5, R, 45, 'Aguanta hasta 15 segundos arriba, sin dolor.']]],
    ['Ganar fuerza', [['perro_pajaro', 3, 8, 10, R, 45, 'Cada lado.'], ['plancha_lateral', 3, 10, 20, S, 45, 'Cada lado.'], ['puente', 3, 10, 15, R, 45, ''], ['bisagra_libre', 3, 8, 12, R, 60, 'Dobla la cadera, no la espalda.'], ['cajon_libre', 3, 8, 12, R, 60, '']]]] },
  { id: 'pubalgia', name: 'Pubalgia (dolor de ingle)', text: 'La base es cargar los aductores y el abdomen poco a poco. Suele llevar meses.', flags: ['Notas un bulto en la ingle o los testículos', 'El dolor es repentino e intenso, o viene con fiebre o vómitos', ...LEG.slice(1, 3)], sources: [web('Thorborg: dolor de ingle por aductores (resumen)', PMC(10569248))], phases: [
    ['Primeras cargas', [['rana', 2, 8, 12, R, 45, 'Aprieta suave las plantas.'], ['bicho_muerto', 2, 6, 8, R, 45, 'Cada lado.'], ['puente', 2, 10, 12, R, 45, 'Puedes apretar una pelota entre las rodillas.'], ['abduccion_tumbado', 2, 8, 12, R, 45, 'Cada lado.']]],
    ['Ganar fuerza', [['aductor_disco', 3, 6, 8, R, 75, 'Abre poco al principio.'], ['plancha_lateral', 3, 15, 30, S, 45, 'Cada lado.'], ['zancada_lateral', 3, 6, 10, R, 60, 'Cada lado.'], ['puente_una', 3, 6, 10, R, 60, 'Cada pierna.']]],
    ['Antes de volver', [['copenhague', 2, 5, 10, S, 90, 'Cada lado. Solo si lo anterior no duele.'], ['patinador', 2, 5, 6, R, 90, 'Cada lado, sin prisa.'], ['skipping', 3, 15, 20, S, 60, '']]]] },
  { id: 'isquios', name: 'Isquiotibiales', text: 'Primero sin estirar fuerte; después, carga con el músculo cada vez más largo.', flags: LEG, sources: [SPRAIN, web('Hickey: rehabilitación de isquiotibiales (resumen)', PMC(8876884))], phases: [
    ['Primeras cargas', [['puente', 3, 10, 15, S, 45, 'Sube y aguanta.'], ['bisagra_libre', 2, 8, 10, R, 45, 'Recorrido corto.'], ['equilibrio', 2, 20, 30, S, 30, 'Cada pierna.']]],
    ['Ganar fuerza', [['puente_una', 3, 6, 10, R, 60, 'Cada pierna.'], ['femoral_toalla', 3, 5, 8, R, 75, 'Aleja los talones despacio.'], ['rumano_manc', 3, 8, 10, R, 75, 'Peso ligero.']]],
    ['Antes de volver', [['nordico', 2, 3, 5, R, 120, 'Con ayuda de las manos.'], ['skipping', 3, 15, 20, S, 60, ''], ['correr', 4, 15, 20, S, 90, 'Suave; no esprintes todavía.']]]] },
  { id: 'pantorrilla', name: 'Gemelo y sóleo', text: 'De dos pies a uno, y los saltos al final.', flags: LEG, sources: [SPRAIN, web('Lesiones de pantorrilla según 20 expertos', PMC(8761182))], phases: [
    ['Primeras cargas', [['gemelo_burro', 2, 10, 15, R, 45, 'Con los dos pies y apoyo.'], ['soleo_flex', 2, 10, 15, R, 45, 'Rodillas dobladas.'], ['tibial_pared', 2, 10, 15, R, 45, '']]],
    ['Ganar fuerza', [['gemelo_excentrico', 3, 6, 10, R, 60, 'Sube con dos y baja con uno.'], ['soleo_flex', 3, 15, 20, R, 60, ''], ['equilibrio_alcance', 2, 6, 8, R, 45, 'Cada pierna.']]],
    ['Antes de volver', [['recepcion', 3, 5, 6, R, 60, ''], ['rebotes', 3, 10, 15, R, 75, 'Bajitos.'], ['correr', 4, 30, 60, S, 90, 'Solo si haces 20 saltos a esa pierna sin molestias, y en días alternos. Alterna con caminar.']]]] },
  { id: 'rodilla', name: 'Dolor delante de la rodilla', text: 'Trabaja cadera y muslo sin bajar más de lo que tolere la rodilla.', flags: ['La rodilla se bloquea o se te va', ...LEG], sources: [web('AAOS: programa para la rodilla', AAOS('knee'))], phases: [
    ['Primeras cargas', [['puente', 2, 10, 15, R, 45, ''], ['abduccion_tumbado', 2, 10, 15, R, 45, 'Cada lado.'], ['sent_pared', 3, 10, 20, S, 60, 'Dobla poco las rodillas.']]],
    ['Ganar fuerza', [['cajon_libre', 3, 8, 12, R, 60, 'Usa un asiento alto.'], ['cajon_junta', 3, 8, 10, R, 60, 'Cada pierna.'], ['almeja', 3, 12, 20, R, 45, 'Cada lado.'], ['escalon_baja', 2, 6, 8, R, 75, 'Escalón bajo.']]]] },
  { id: 'tobillo', name: 'Esguince de tobillo', text: 'Los 2 o 3 primeros días protege y descansa. Muévelo en cuanto el dolor te deje.', flags: LEG, sources: [SPRAIN, web('AAOS: programa para pie y tobillo', AAOS('foot-and-ankle'))], phases: [
    ['Recuperar movimiento', [['rodilla_pared', 2, 8, 12, R, 30, 'Sin levantar el talón.'], ['tibial_pared', 2, 10, 15, R, 45, ''], ['gemelo_burro', 2, 10, 15, R, 45, 'Con los dos pies.']]],
    ['Fuerza y equilibrio', [['equilibrio', 3, 20, 40, S, 30, 'Cada pierna, cerca de una pared.'], ['equilibrio_alcance', 3, 6, 8, R, 45, 'Cada pierna.'], ['gemelo_excentrico', 3, 8, 10, R, 60, '']]],
    ['Antes de volver', [['recepcion', 3, 5, 6, R, 60, ''], ['caida_una', 2, 4, 5, R, 90, 'Cada pierna.'], ['patinador', 2, 5, 6, R, 90, '']]]] },
  { id: 'hombro', name: 'Hombro', text: 'No dejes de moverlo, pero evita lo que lo empeore y el material pesado.', flags: ARM, sources: [web('NHS: dolor de hombro', NHS('shoulder-pain')), web('AAOS: programa para el hombro', AAOS('rotator-cuff-and-shoulder'))], phases: [
    ['Calmar y mover', [['pared_pecho', 2, 8, 10, R, 30, 'Recorrido cómodo.'], ['escapulas_sent', 2, 10, 12, R, 30, 'Junta los omóplatos sin encogerte.']]],
    ['Ganar fuerza', [['rot_ext_goma', 3, 8, 10, R, 45, 'Codo pegado al cuerpo.'], ['cara_goma', 3, 10, 15, R, 60, 'Goma ligera.'], ['flex_inclinada', 3, 6, 10, R, 60, 'Manos altas.']]]] },
  { id: 'codo', name: 'Codo de tenista', text: 'Descansa del gesto que lo provoca y fortalece el antebrazo poco a poco.', flags: ARM.slice(0, 3), sources: [web('NHS: codo de tenista', NHS('tennis-elbow'))], phases: [
    ['Calmar y mover', [['muneca_dorso', 2, 15, 30, S, 30, 'Suave.'], ['muneca_palma', 2, 15, 30, S, 30, 'Suave.']]],
    ['Ganar fuerza', [['muneca_ext_manc', 3, 10, 15, R, 60, 'Muy poco peso y bajada lenta.'], ['muneca_manc', 3, 10, 15, R, 60, 'Muy poco peso.']]]] },
];

export const toItems = list => list.map(([key, sets, from, to, unit, rest, note]) => ({ key, sets, reps: [from, to], unit, rest, note }));
