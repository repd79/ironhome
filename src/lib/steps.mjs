import { PATTERNS } from './generator.mjs';

// Técnica básica en tres pasos para los ejercicios que proponen las rutinas. Redacción propia, sin revisar por un profesional.
const BY_PATTERN = {
  sentadilla: ['De pie, con los pies más o menos a la anchura de los hombros.', 'Baja como si fueras a sentarte, con las rodillas hacia donde apuntan los pies y los talones en el suelo.', 'Sube empujando el suelo. Baja solo hasta donde controles la espalda.'],
  bisagra: ['De pie, con las rodillas un poco dobladas y la espalda recta.', 'Lleva la cadera hacia atrás, como para cerrar una puerta, con el peso cerca de las piernas.', 'Cuando notes tirantez detrás del muslo, sube apretando los glúteos, sin arquear la espalda.'],
  empujeH: ['Tumbado, con los pies firmes en el suelo y los hombros hacia atrás.', 'Baja el peso despacio hacia el pecho, con los codos algo separados del cuerpo.', 'Empuja hasta estirar los brazos, sin despegar la espalda alta.'],
  tironH: ['Coloca la espalda recta y el cuello relajado.', 'Lleva los codos hacia atrás, cerca del cuerpo.', 'Aguanta un instante atrás y vuelve despacio hasta estirar los brazos.'],
  empujeV: ['Empieza con el peso a la altura de los hombros y el abdomen firme.', 'Empuja hacia arriba hasta estirar los brazos, sin arquear la espalda.', 'Baja despacio hasta los hombros.'],
  tironV: ['Agárrate con los brazos estirados.', 'Baja los hombros y lleva los codos hacia las costillas.', 'Vuelve despacio hasta estirar los brazos, sin balancearte.'],
  unaPierna: ['De pie, con el tronco recto y un apoyo cerca si te falta equilibrio.', 'Baja despacio, con la rodilla de delante hacia donde apunta el pie.', 'Empuja con el pie de delante para subir. Haz las repeticiones con cada pierna.'],
  curl: ['Codos pegados al cuerpo y muñecas rectas.', 'Dobla los codos para subir el peso, sin balancear el tronco.', 'Baja despacio hasta casi estirar los brazos.'],
  triceps: ['Coloca los codos y no los muevas de su sitio.', 'Estira los brazos moviendo solo los antebrazos.', 'Vuelve despacio, sin que se abran los codos.'],
  lateral: ['De pie, con los codos un poco doblados.', 'Sube los brazos hacia los lados hasta la altura de los hombros.', 'Baja despacio, sin impulso.'],
  femoral: ['Colócate con la espalda recta y la cadera quieta.', 'Dobla las rodillas para acercar los talones a los glúteos.', 'Vuelve despacio hasta casi estirar las piernas.'],
  gluteo: ['Apoya la espalda y los pies, con las rodillas dobladas.', 'Sube la cadera apretando los glúteos hasta alinear hombros, cadera y rodillas.', 'Baja despacio, sin arquear la zona lumbar.'],
  cuadriceps: ['Siéntate con la espalda recta y los muslos apoyados.', 'Estira las rodillas despacio, sin dar un tirón.', 'Aguanta un instante arriba y baja despacio.'],
  gemelo: ['Apoya la parte delantera del pie.', 'Sube los talones todo lo que puedas y aguanta un segundo.', 'Baja despacio.'],
};
const FLOOR = ['Coloca las manos algo más abiertas que los hombros y el cuerpo en línea recta.', 'Baja el pecho despacio, con los codos algo separados del cuerpo.', 'Empuja hasta estirar los brazos, sin hundir la cadera.'];
const BRIDGE = ['Apoya la espalda alta y los pies, con las rodillas dobladas.', 'Sube la cadera apretando los glúteos hasta alinear hombros, cadera y rodillas.', 'Baja despacio, sin arquear la zona lumbar.'];
const HANDS = ['Coloca las manos firmes y los codos hacia atrás.', 'Dobla los codos para bajar despacio, solo hasta donde el hombro esté cómodo.', 'Empuja hasta estirar los brazos.'];
const PRESS_OUT = ['Ponte de lado al punto donde está sujeta, con las manos juntas en el pecho.', 'Estira los brazos al frente sin dejar que el tronco gire.', 'Aguanta un segundo, vuelve despacio y repite del otro lado.'];
const ANCHOR = 'Sujeta la banda a algo que no se mueva: un anclaje de puerta, una barra fija o una columna. Tira fuerte para comprobarlo antes de empezar.';
const ANCHORED = ['remo_goma', 'jalon_goma_recto', 'jalon_goma_rod', 'jalon_goma_sent', 'pallof', 'femoral_goma'];
const BY_KEY = {
  pallof: PRESS_OUT, pallof_polea: PRESS_OUT, piernas_colgado: ['Cuélgate de la barra con los brazos estirados.', 'Sube las piernas sin balancearte.', 'Baja despacio.'],
  prensa: ['Siéntate con la espalda y la cadera pegadas al respaldo.', 'Baja la plataforma despacio, con las rodillas hacia donde apuntan los pies.', 'Empuja sin bloquear las rodillas de golpe.'],
  sent_pared: ['Apoya la espalda en la pared y adelanta los pies.', 'Baja hasta donde aguantes bien, con las rodillas hacia donde apuntan los pies.', 'Mantén la posición y sigue respirando.'],
  flexiones: FLOOR, flex_inclinada: FLOOR, flex_rodillas: ['Apoya las rodillas y las manos, con el cuerpo recto de las rodillas a la cabeza.', ...FLOOR.slice(1)], trx_press: FLOOR, flex_diamante: ['Junta las manos bajo el pecho, con el cuerpo en línea recta.', ...FLOOR.slice(1)],
  press_maquina: ['Siéntate con la espalda pegada al respaldo.', 'Empuja hasta estirar los brazos.', 'Vuelve despacio, sin que el peso golpee.'],
  press_pecho_polea: ['Colócate firme, con las manos a la altura del pecho.', 'Empuja hacia delante hasta estirar los brazos.', 'Vuelve despacio, sin que los hombros se vayan hacia delante.'],
  hip_thrust_b: BRIDGE, puente_goma: BRIDGE, puente: BRIDGE, fondos_banco: HANDS,
  pica: ['Con manos y pies en el suelo, sube la cadera.', 'Dobla los codos y acerca la cabeza al suelo despacio.', 'Empuja hasta estirar los brazos.'],
  plancha: ['Apoya los antebrazos, con los codos bajo los hombros.', 'Aprieta abdomen y glúteos: el cuerpo, en línea recta.', 'Mantén la posición y sigue respirando. Para si se hunde la cadera.'],
  plancha_lateral: ['De lado, apoya el antebrazo con el codo bajo el hombro.', 'Sube la cadera hasta que el cuerpo quede recto.', 'Mantén la posición, respira y repite del otro lado.'],
  bicho_muerto: ['Boca arriba, con los brazos hacia el techo y las rodillas dobladas en el aire.', 'Baja a la vez un brazo y la pierna contraria.', 'Vuelve y cambia de lado, con la zona lumbar pegada al suelo.'],
  crunch_inverso: ['Boca arriba, con las rodillas dobladas.', 'Acerca las rodillas al pecho hasta que la cadera se despegue un poco del suelo.', 'Baja despacio, sin impulso.'],
};
/** Pasos para un ejercicio, o null si no los tenemos. */
export function stepsOf(key) {
  const k = key.split('~')[0], p = Object.keys(BY_PATTERN).find(x => PATTERNS[x].includes(k));
  const steps = BY_KEY[k] ?? BY_PATTERN[p] ?? null;
  return steps && ANCHORED.includes(k) ? [ANCHOR, ...steps] : steps;
}
