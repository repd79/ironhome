// Valores por 100 g en crudo, aproximados: [kcal, proteína, hidratos, grasa]. unit = gramos de una pieza.
const F = (name, per, aisle, tags = [], unit) => ({ name, per, aisle, tags, unit });
export const FOODS = {
  avena: F('Copos de avena', [372, 13.5, 59, 7], 'Despensa', ['gluten']), arroz: F('Arroz', [354, 7, 78, 0.8], 'Despensa'), pasta: F('Pasta', [355, 12, 71, 1.5], 'Despensa', ['gluten']),
  pan: F('Pan integral', [247, 10, 42, 3.5], 'Panadería', ['gluten']), tortitas: F('Tortillas de trigo', [310, 8, 51, 7], 'Panadería', ['gluten']), cuscus: F('Cuscús', [360, 12, 72, 1.5], 'Despensa', ['gluten']),
  quinoa: F('Quinoa', [368, 14, 57, 6], 'Despensa'), harinagarb: F('Harina de garbanzo', [345, 22, 47, 6.7], 'Despensa'), pansg: F('Pan sin gluten', [245, 4, 46, 5], 'Panadería'), guisante: F('Guisantes congelados', [77, 5.2, 9, 0.4], 'Congelados'), protguis: F('Proteína de guisante en polvo', [380, 80, 4, 6], 'Despensa'),
  patata: F('Patatas', [77, 2, 17, 0.1], 'Verdura'), boniato: F('Boniato', [86, 1.6, 20, 0.1], 'Verdura'),
  garbanzo: F('Garbanzos cocidos (bote)', [125, 7, 17, 2.5], 'Despensa'), lenteja: F('Lentejas cocidas (bote)', [95, 7, 14, 0.5], 'Despensa'), alubia: F('Alubias cocidas (bote)', [95, 6.5, 14, 0.5], 'Despensa'),
  pollo: F('Pechuga de pollo', [110, 23, 0, 1.8], 'Carne', ['carne']), pavo: F('Pechuga de pavo', [107, 23.5, 0, 1.2], 'Carne', ['carne']), ternera: F('Ternera picada magra', [150, 21, 0, 7], 'Carne', ['carne']), lomo: F('Lomo de cerdo', [143, 21.5, 0, 6], 'Carne', ['carne']),
  salmon: F('Salmón', [205, 20, 0, 13.5], 'Pescado', ['pescado']), merluza: F('Merluza congelada', [75, 17, 0, 0.8], 'Congelados', ['pescado']), atun: F('Atún al natural (lata)', [105, 24, 0, 0.8], 'Despensa', ['pescado']), gambas: F('Gambas peladas congeladas', [80, 18, 0.5, 0.7], 'Congelados', ['marisco']),
  huevo: F('Huevos', [143, 12.6, 0.7, 9.7], 'Huevos y lácteos', ['huevo'], 55), claras: F('Claras pasteurizadas', [48, 10.8, 0.7, 0.1], 'Huevos y lácteos', ['huevo']),
  yogur: F('Yogur griego natural', [120, 5, 4, 9.5], 'Huevos y lácteos', ['lacteo']), skyr: F('Queso fresco batido 0 %', [47, 8, 3.7, 0.1], 'Huevos y lácteos', ['lacteo']), leche: F('Leche semidesnatada', [46, 3.2, 4.8, 1.6], 'Huevos y lácteos', ['lacteo']), queso: F('Queso fresco', [175, 12, 3, 13], 'Huevos y lácteos', ['lacteo']), mozzarella: F('Mozzarella', [240, 18, 2, 18], 'Huevos y lácteos', ['lacteo']),
  soja: F('Bebida de soja', [40, 3.3, 2, 2], 'Despensa', ['soja']), yogsoja: F('Yogur de soja natural', [55, 4, 2.5, 2.5], 'Huevos y lácteos', ['soja']), tofu: F('Tofu firme', [130, 14, 2, 7.5], 'Refrigerados', ['soja']), texturizada: F('Soja texturizada', [340, 50, 25, 2], 'Despensa', ['soja']),
  platano: F('Plátanos', [89, 1.1, 21, 0.3], 'Fruta', [], 120), manzana: F('Manzanas', [52, 0.3, 12, 0.2], 'Fruta', [], 180), frutosrojos: F('Frutos rojos congelados', [45, 1, 8, 0.4], 'Congelados'), aguacate: F('Aguacate', [160, 2, 2, 15], 'Fruta'), limon: F('Limones', [29, 1, 6, 0.3], 'Fruta', [], 100),
  tomate: F('Tomates', [18, 0.9, 3.5, 0.2], 'Verdura'), tomatetrit: F('Tomate triturado', [30, 1.4, 5, 0.2], 'Despensa'), cebolla: F('Cebollas', [40, 1.1, 8, 0.1], 'Verdura'), pimiento: F('Pimientos', [28, 1, 5, 0.3], 'Verdura'), calabacin: F('Calabacín', [17, 1.2, 2.5, 0.3], 'Verdura'), brocoli: F('Brócoli', [34, 2.8, 4, 0.4], 'Verdura'), espinaca: F('Espinacas', [23, 2.9, 1.4, 0.4], 'Verdura'), zanahoria: F('Zanahorias', [41, 0.9, 7, 0.2], 'Verdura'), ensalada: F('Ensalada en bolsa', [18, 1.3, 2, 0.2], 'Verdura'), champi: F('Champiñones', [22, 3.1, 1, 0.3], 'Verdura'), judia: F('Judías verdes', [31, 1.8, 4, 0.2], 'Verdura'),
  aceite: F('Aceite de oliva', [899, 0, 0, 99.9], 'Despensa'), nueces: F('Nueces', [670, 15, 7, 65], 'Despensa', ['frutos']), cacahuete: F('Crema de cacahuete', [610, 26, 13, 50], 'Despensa', ['cacahuete']), hummus: F('Hummus', [270, 7, 12, 20], 'Refrigerados', ['sesamo']), miel: F('Miel', [320, 0.4, 80, 0], 'Despensa', ['animal']),
};

const M = (id, meal, name, min, items, steps) => ({ id, meal, name, min, items, steps });
export const RECIPES = [
  M('d1', 'desayuno', 'Gachas de avena con plátano', 8, { avena: 60, leche: 250, platano: 120, nueces: 10 }, ['Cuece la avena con la leche 5 minutos, removiendo.', 'Añade el plátano en rodajas y las nueces.']),
  M('d2', 'desayuno', 'Tostadas con huevo y tomate', 10, { pan: 80, huevo: 110, tomate: 100, aceite: 5 }, ['Tuesta el pan y ralla el tomate encima.', 'Haz los huevos a la plancha hasta que cuajen y ponlos sobre las tostadas.']),
  M('d3', 'desayuno', 'Queso batido con frutos rojos y avena', 5, { skyr: 300, avena: 40, frutosrojos: 100, nueces: 10 }, ['Descongela los frutos rojos la noche antes en la nevera.', 'Mezcla todo en un bol.']),
  M('d4', 'desayuno', 'Avena con bebida de soja y crema de cacahuete', 8, { avena: 60, soja: 300, platano: 120, cacahuete: 15 }, ['Cuece la avena con la bebida de soja 5 minutos.', 'Sirve con el plátano y la crema de cacahuete.']),
  M('d5', 'desayuno', 'Revuelto de tofu con patata', 15, { tofu: 150, patata: 200, tomate: 100, aceite: 8 }, ['Cuece la patata en dados en el microondas, tapada, 6 minutos.', 'Desmiga el tofu y saltéalo con el tomate y la patata 5 minutos.']),
  M('d6', 'desayuno', 'Tortitas de avena y claras', 12, { avena: 60, claras: 150, platano: 120, aceite: 3 }, ['Tritura avena, claras y plátano.', 'Haz tortitas en una sartén engrasada, 2 minutos por lado.']),
  M('d7', 'desayuno', 'Yogur de soja con manzana', 5, { yogsoja: 300, manzana: 180, platano: 120 }, ['Corta la fruta en dados.', 'Mézclala con el yogur.']),
  M('c1', 'comida', 'Pollo con arroz y brócoli', 25, { pollo: 160, arroz: 80, brocoli: 200, aceite: 10 }, ['Cuece el arroz. Los últimos 5 minutos, añade el brócoli.', 'Haz el pollo en tiras a la sartén hasta que no quede rosa por dentro.', 'Junta todo y aliña.']),
  M('c2', 'comida', 'Pasta con ternera y tomate', 25, { pasta: 80, ternera: 130, tomatetrit: 150, cebolla: 60, aceite: 8 }, ['Pocha la cebolla y dora la carne por completo.', 'Añade el tomate y cuece 10 minutos.', 'Mezcla con la pasta cocida.']),
  M('c3', 'comida', 'Lentejas con verduras y arroz', 20, { lenteja: 300, arroz: 40, zanahoria: 100, pimiento: 80, cebolla: 60, aceite: 10 }, ['Sofríe la verdura 8 minutos.', 'Añade las lentejas escurridas, el arroz ya cocido y un vaso de agua. Cuece 5 minutos.']),
  M('c4', 'comida', 'Garbanzos con espinacas y huevo', 15, { garbanzo: 250, espinaca: 150, huevo: 110, tomatetrit: 80, aceite: 8 }, ['Cuece los huevos 10 minutos.', 'Saltea espinacas, tomate y garbanzos.', 'Sirve con el huevo picado.']),
  M('c5', 'comida', 'Salmón con patatas y judías verdes', 30, { salmon: 150, patata: 300, judia: 200, aceite: 5 }, ['Cuece patatas y judías 15 minutos.', 'Haz el salmón a la plancha, 4 minutos por lado.']),
  M('c6', 'comida', 'Ensalada de pasta y atún', 15, { pasta: 80, atun: 120, tomate: 150, ensalada: 60, aceite: 10 }, ['Cuece la pasta y enfríala con agua.', 'Mézclala con el resto y aliña.']),
  M('c7', 'comida', 'Boloñesa de soja texturizada con arroz', 25, { texturizada: 50, arroz: 80, tomatetrit: 200, cebolla: 60, aceite: 10 }, ['Hidrata la soja 10 minutos y escúrrela.', 'Sofríe la cebolla, añade soja y tomate y cuece 10 minutos.', 'Sirve con el arroz cocido.']),
  M('c8', 'comida', 'Tofu salteado con arroz y verduras', 25, { tofu: 200, arroz: 80, pimiento: 100, calabacin: 150, aceite: 8 }, ['Seca el tofu y dóralo en dados.', 'Saltea la verdura 6 minutos.', 'Mezcla con el arroz cocido.']),
  M('c9', 'comida', 'Cuscús con pavo y calabacín', 15, { cuscus: 80, pavo: 160, calabacin: 200, aceite: 10 }, ['Cubre el cuscús con agua hirviendo, tapa 5 minutos y suéltalo.', 'Saltea el pavo hasta que no quede rosa, con el calabacín.']),
  M('n1', 'cena', 'Merluza con patata y ensalada', 25, { merluza: 220, patata: 250, ensalada: 100, aceite: 12 }, ['Cuece la patata 15 minutos.', 'Haz la merluza a la plancha hasta que se separe en láminas.', 'Aliña con el aceite.']),
  M('n2', 'cena', 'Tortilla de calabacín con pan', 15, { huevo: 165, calabacin: 200, pan: 60, aceite: 6 }, ['Saltea el calabacín en láminas.', 'Añade los huevos batidos y cuaja por los dos lados.']),
  M('n3', 'cena', 'Wrap de pollo y aguacate', 15, { tortitas: 80, pollo: 140, aguacate: 50, ensalada: 60 }, ['Haz el pollo en tiras hasta que no quede rosa.', 'Rellena las tortillas y enróllalas.']),
  M('n4', 'cena', 'Gambas con champiñones y arroz', 20, { gambas: 200, champi: 200, arroz: 60, aceite: 10 }, ['Cuece el arroz.', 'Saltea los champiñones, añade las gambas y cocínalas hasta que estén rosadas y opacas.']),
  M('n5', 'cena', 'Lomo con boniato y brócoli', 25, { lomo: 150, boniato: 250, brocoli: 200, aceite: 6 }, ['Cuece el boniato en el microondas, tapado, 8 minutos.', 'Haz el lomo a la plancha por completo y cuece el brócoli 5 minutos.']),
  M('n6', 'cena', 'Alubias salteadas con pimiento y tofu', 15, { alubia: 250, tofu: 120, pimiento: 150, cebolla: 50, aceite: 6 }, ['Saltea la verdura 8 minutos.', 'Añade el tofu en dados y las alubias escurridas. Calienta 5 minutos.']),
  M('n7', 'cena', 'Crema de calabacín y garbanzos crujientes', 25, { calabacin: 350, patata: 150, garbanzo: 200, aceite: 10 }, ['Cuece calabacín y patata 15 minutos y tritura.', 'Dora los garbanzos en la sartén y ponlos encima.']),
  M('n8', 'cena', 'Ensalada con atún, patata y huevo', 20, { atun: 100, patata: 250, huevo: 55, tomate: 150, ensalada: 80, aceite: 8 }, ['Cuece patata y huevo.', 'Trocea, mezcla y aliña.']),
  M('n9', 'cena', 'Tacos de soja texturizada', 20, { texturizada: 50, tortitas: 80, tomatetrit: 100, pimiento: 100, aceite: 6 }, ['Hidrata la soja 10 minutos y escúrrela.', 'Saltéala con el pimiento y el tomate 8 minutos.', 'Rellena las tortillas.']),
  M('n10', 'cena', 'Patata rellena de queso fresco y espinacas', 20, { patata: 300, queso: 100, skyr: 150, espinaca: 150, aceite: 3 }, ['Pincha la patata y cuécela en el microondas 8 minutos.', 'Saltea las espinacas y mézclalas con los quesos.', 'Rellena la patata.']),
  M('c10', 'comida', 'Ensalada de lentejas y tofu', 15, { lenteja: 250, tofu: 180, tomate: 150, pimiento: 80, aceite: 6 }, ['Dora el tofu en dados.', 'Mezcla con las lentejas escurridas y la verdura, y aliña.']),
  M('d8', 'desayuno', 'Tostadas de tofu y tomate', 10, { pan: 80, tofu: 130, tomate: 100, aceite: 3 }, ['Dora el tofu en láminas.', 'Ponlo sobre el pan tostado con el tomate.']),
  M('d9', 'desayuno', 'Tortilla de harina de garbanzo con tomate', 12, { harinagarb: 70, tomate: 150, espinaca: 50, aceite: 6 }, ['Bate la harina con 150 ml de agua y una pizca de sal. Deja reposar 5 minutos.', 'Cuaja la masa en la sartén, 4 minutos por lado, y ponle la verdura salteada.']),
  M('d10', 'desayuno', 'Batido de guisante, plátano y cacahuete', 5, { protguis: 30, platano: 120, cacahuete: 20, frutosrojos: 100 }, ['Tritura todo con 250 ml de agua fría.']),
  M('d11', 'desayuno', 'Tostadas sin gluten con guisantes y tomate', 10, { pansg: 80, guisante: 150, tomate: 100, aceite: 5 }, ['Cuece los guisantes 4 minutos y aplástalos con el aceite.', 'Ponlos sobre el pan tostado con el tomate.']),
  M('c11', 'comida', 'Quinoa con garbanzos y verduras', 25, { quinoa: 70, garbanzo: 200, pimiento: 100, calabacin: 150, aceite: 8 }, ['Lava la quinoa y cuécela 15 minutos.', 'Saltea la verdura, añade los garbanzos escurridos y mezcla.']),
  M('c12', 'comida', 'Lentejas con tomate, espinacas y arroz', 20, { lenteja: 300, arroz: 50, tomatetrit: 150, espinaca: 100, aceite: 8 }, ['Cuece el arroz.', 'Calienta el tomate con las espinacas 6 minutos, añade las lentejas escurridas y sirve con el arroz.']),
  M('n11', 'cena', 'Crema de guisantes con quinoa', 25, { guisante: 350, patata: 100, quinoa: 40, aceite: 8 }, ['Cuece los guisantes y la patata 15 minutos y tritura.', 'Cuece la quinoa aparte y ponla encima.']),
  M('n12', 'cena', 'Tortilla de garbanzo con champiñones', 15, { harinagarb: 80, champi: 200, espinaca: 80, aceite: 8 }, ['Bate la harina con 170 ml de agua y deja reposar 5 minutos.', 'Saltea la verdura, añade la masa y cuaja por los dos lados.']),
  M('n13', 'cena', 'Ensalada de alubias, guisantes y aguacate', 10, { alubia: 250, guisante: 150, tomate: 150, aguacate: 50 }, ['Cuece los guisantes 4 minutos y enfríalos.', 'Mezcla todo con las alubias escurridas y aliña.']),
  M('t7', 'tentempie', 'Batido de guisante y plátano', 3, { protguis: 25, platano: 120 }, ['Tritura con 250 ml de agua fría.']),
  M('t8', 'tentempie', 'Garbanzos tostados con fruta', 10, { garbanzo: 100, aceite: 3, manzana: 180 }, ['Seca los garbanzos y dóralos en la sartén.', 'Sírvelos con la fruta aparte.']),
  M('t1', 'tentempie', 'Yogur griego con fruta', 3, { yogur: 125, manzana: 180 }, ['Corta la fruta y mezcla.']),
  M('t2', 'tentempie', 'Queso batido con plátano', 3, { skyr: 250, platano: 120 }, ['Corta el plátano y mezcla.']),
  M('t3', 'tentempie', 'Tostada con hummus', 5, { pan: 50, hummus: 40, tomate: 60 }, ['Tuesta el pan, unta y añade el tomate.']),
  M('t4', 'tentempie', 'Batido de soja y plátano', 3, { soja: 300, platano: 120 }, ['Tritura todo.']),
  M('t5', 'tentempie', 'Tostada con pavo', 5, { pan: 50, pavo: 60, tomate: 60 }, ['Haz el pavo a la plancha por completo.', 'Ponlo sobre el pan con el tomate.']),
  M('t6', 'tentempie', 'Yogur de soja con plátano', 3, { yogsoja: 250, platano: 120 }, ['Corta el plátano y mezcla.']),
];

export const DIETS = [['todo', 'Como de todo'], ['pescado', 'Sin carne'], ['vegetariana', 'Vegetariana'], ['vegana', 'Vegana']];
const DIET_TAGS = { todo: [], pescado: ['carne'], vegetariana: ['carne', 'pescado', 'marisco'], vegana: ['carne', 'pescado', 'marisco', 'huevo', 'lacteo', 'animal'] };
export const AVOID = [['gluten', 'Gluten'], ['lacteo', 'Lácteos'], ['huevo', 'Huevo'], ['pescado', 'Pescado'], ['marisco', 'Marisco'], ['frutos', 'Frutos secos'], ['cacahuete', 'Cacahuete'], ['soja', 'Soja'], ['sesamo', 'Sésamo']];
/** Quien marca frutos secos suele pensar también en el cacahuete, aunque sea una legumbre: se quitan los dos y puede devolverlo. */
export const toggleAvoid = (avoid, v) => v === 'nada' ? [] : avoid.includes(v) ? avoid.filter(x => x !== v) : [...new Set([...avoid, v, ...(v === 'frutos' ? ['cacahuete'] : [])])];
export const GOALS = [['perder', 'Perder peso'], ['ganar', 'Ganar músculo'], ['mantener', 'Mantenerme'], ['fondo', 'Resistencia (correr, bici)']];
export const MEALS = [['desayuno', 'Desayuno', 0.25], ['comida', 'Comida', 0.35], ['tentempie', 'Tentempié', 0.12], ['cena', 'Cena', 0.28]];

export function nutritionBlock({ age, height, weight, goal, health }) {
  if (age < 18) return 'Los planes de comida son solo para mayores de 18 años.';
  if (health) return 'En tu caso el plan debe hacerlo un médico o dietista-nutricionista. Puedes usar las recetas sueltas.';
  const bmi = weight / (height / 100) ** 2;
  if (bmi < 18.5 && goal !== 'ganar') return 'Tu peso es bajo para tu altura. La app no hará un plan para bajar o mantener: consúltalo con un médico o dietista-nutricionista.';
  return null;
}

/** Mifflin-St Jeor por actividad. Déficit del 15 %, superávit del 10 %, y gasto extra de fondo. */
export function targets({ sex, age, height, weight, activity, goal, endurance = 0 }) {
  const base = 10 * weight + 6.25 * height - 5 * age + (sex === 'mujer' ? -161 : 5);
  const spend = base * activity + (goal === 'fondo' ? endurance * weight * 0.15 / 7 : 0);
  const kcal = Math.round(Math.max(spend * ({ perder: 0.85, ganar: 1.1 }[goal] ?? 1), sex === 'mujer' ? 1300 : 1600) / 10) * 10;
  const ref = Math.min(weight, 27 * (height / 100) ** 2);
  const protein = Math.round(ref * ({ perder: 1.8, ganar: 1.8 }[goal] ?? 1.6));
  const fat = Math.round(kcal * (goal === 'fondo' ? 0.25 : 0.3) / 9);
  return { kcal, protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4) };
}

export const allowed = (recipe, { diet = 'todo', avoid = [] }) => {
  const out = [...DIET_TAGS[diet], ...avoid];
  return !Object.keys(recipe.items).some(f => FOODS[f].tags.some(t => out.includes(t)));
};

export function portion(recipe, factor = 1) {
  return Object.fromEntries(Object.entries(recipe.items).map(([f, g]) => {
    const step = FOODS[f].unit ?? (g <= 15 ? 1 : 5);
    return [f, Math.max(step, Math.round(g * factor / step) * step)];
  }));
}

export function nutrients(items) {
  const t = [0, 0, 0, 0];
  for (const [f, g] of Object.entries(items)) FOODS[f].per.forEach((v, i) => { t[i] += v * g / 100; });
  const [kcal, protein, carbs, fat] = t.map(Math.round);
  return { kcal, protein, carbs, fat };
}

export function serve(recipe, meal, target, scale = 1) {
  const share = MEALS.find(m => m[0] === meal)[2];
  const factor = Math.min(2.5, Math.max(0.5, target.kcal * share * scale / nutrients(recipe.items).kcal));
  const items = portion(recipe, factor);
  return { id: recipe.id, items, ...nutrients(items) };
}

/** Lo que añade la persona: [kcal, proteína, hidratos, grasa] por 100 g y los gramos que come. */
export const extraNutrients = ({ per, g }) => { const [kcal, protein, carbs, fat] = per.map(v => Math.round(v * g / 100)); return { kcal, protein, carbs, fat }; };

/** Un día con lo añadido. Lo que va «en lugar de» quita la receta; el resto se ajusta, sin bajar de 3/4 ni pasar de 5/4 de su ración. */
export function dayPlan(day, target, extras = []) {
  const swapped = new Set(extras.filter(x => x.instead).map(x => x.meal));
  const slots = MEALS.map(([meal, name, share]) => ({ meal, name, share, r: RECIPES.find(r => r.id === day[meal]) ?? null, extras: extras.filter(x => x.meal === meal), swapped: swapped.has(meal) }));
  const left = slots.filter(s => s.r && !s.swapped).reduce((n, s) => n + s.share, 0);
  const all = slots.filter(s => s.r || s.swapped).reduce((n, s) => n + s.share, 0);
  const eaten = extras.reduce((n, x) => n + extraNutrients(x).kcal, 0);
  const scale = extras.length && left ? Math.min(1.25, Math.max(0.75, (target.kcal * all - eaten) / (target.kcal * left))) : 1;
  const meals = slots.map(s => ({ ...s, s: s.r && !s.swapped ? serve(s.r, s.meal, target, scale) : null }));
  const parts = [...meals.map(m => m.s).filter(Boolean), ...extras.map(extraNutrients)];
  return { meals, scale, total: Object.fromEntries(['kcal', 'protein', 'carbs', 'fat'].map(k => [k, parts.reduce((n, x) => n + x[k], 0)])) };
}
const served = (week, target, extras) => week.flatMap((day, i) => dayPlan(day, target, extras.filter(x => x.day === i)).meals.map(m => m.s).filter(Boolean));

/** Lunes de la semana de una fecha: lo añadido solo vale para su semana. */
export function monday(t = Date.now()) { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }

/** Revisa un producto escrito a mano. Devuelve el fallo, o null. */
export function productError({ name, per }) {
  if (!name.trim()) return 'Ponle un nombre.';
  if (per.some(v => v === '' || !Number.isFinite(Number(v)) || Number(v) < 0)) return 'Escribe calorías, proteína, hidratos y grasa. Si no tiene, pon 0.';
  const [kcal, p, c, f] = per.map(Number);
  if (kcal > 900) return 'Más de 900 kcal por 100 g no puede ser. Mira que no hayas puesto los kJ.';
  if (p + c + f > 101) return 'Proteína, hidratos y grasa suman más de 100 g. Revisa que sean por 100 g.';
  return null;
}
/** Aviso, sin bloquear, si las calorías no cuadran con lo demás (fibra y alcohol lo explican a veces). */
export function productDoubt(per) { const [kcal, p, c, f] = per.map(Number), sum = Math.round(4 * p + 4 * c + 9 * f); return Math.abs(sum - kcal) > Math.max(40, kcal * 0.25) ? `Con esos números saldrían unas ${sum} kcal. Compruébalo en la etiqueta.` : null; }

export function options(meal, prefs) { return RECIPES.filter(r => r.meal === meal && allowed(r, prefs)); }

/** Raciones de los grupos que limita o recomienda la AESAN, y gramos de fruta y verdura. */
export function counts(items) {
  const has = f => (f in items ? 1 : 0), any = list => Math.max(0, ...list.map(has));
  return { legumbre: any(['garbanzo', 'lenteja', 'alubia', 'harinagarb']), pescado: any(['salmon', 'merluza', 'atun', 'gambas']), carne: any(['pollo', 'pavo', 'ternera', 'lomo']), huevos: Math.round((items.huevo ?? 0) / 55),
    vegetal: Object.entries(items).reduce((n, [f, g]) => n + ((FOODS[f].aisle === 'Verdura' && !['patata', 'boniato'].includes(f)) || (FOODS[f].aisle === 'Fruta' && f !== 'limon') || ['frutosrojos', 'tomatetrit'].includes(f) ? g : 0), 0) };
}

export function weekCounts(week, target, extras = []) {
  const total = { legumbre: 0, pescado: 0, carne: 0, huevos: 0, vegetal: 0 };
  for (const x of served(week, target, extras)) for (const [k, n] of Object.entries(counts(x.items))) total[k] += n;
  return { ...total, vegetal: Math.round(total.vegetal / week.length) };
}

/** Lo que se suele tener ya en casa. */
export const STAPLES = ['aceite', 'miel', 'nueces', 'cacahuete', 'limon'];
// Tamaños corrientes, en gramos. Orientativos: cambian según la marca.
const PACK = { avena: [500, 'paquete'], arroz: [1000, 'paquete'], pasta: [500, 'paquete'], pan: [450, 'paquete'], pansg: [300, 'paquete'], tortitas: [320, 'paquete'], cuscus: [500, 'paquete'], quinoa: [500, 'paquete'], harinagarb: [500, 'paquete'], protguis: [500, 'bote'],
  garbanzo: [400, 'bote'], lenteja: [400, 'bote'], alubia: [400, 'bote'], atun: [56, 'lata'], huevo: [660, 'docena'], claras: [500, 'botella'], yogur: [125, 'yogur', 'yogures'], yogsoja: [125, 'yogur', 'yogures'], skyr: [500, 'tarrina'], leche: [1000, 'litro'], soja: [1000, 'litro'], tofu: [250, 'bloque'],
  tomatetrit: [400, 'bote'], frutosrojos: [300, 'bolsa'], espinaca: [300, 'bolsa'], ensalada: [150, 'bolsa'], guisante: [400, 'bolsa'], hummus: [200, 'tarrina'], texturizada: [250, 'paquete'], nueces: [150, 'bolsa'], cacahuete: [300, 'bote'] };
/** Cuántos envases comprar, o null si se vende a peso. */
export function packs(food, g) {
  if (!PACK[food]) return null;
  const [size, one, many = `${one}s`] = PACK[food], n = Math.max(1, Math.ceil(g / size - 0.05));
  return { n, text: `${n} ${n === 1 ? one : many}`, size: one === 'docena' || one === 'litro' ? '' : `de unos ${size} g` };
}

/** Semana de 7 días: reparte recetas sin repetir de más y prefiere las que se acercan a la proteína. */
export function weekPlan(prefs, target, shift = 0) {
  // A quien come de todo, lo que sustituye a la carne o la leche le sale menos.
  const swaps = ['todo', 'pescado'].includes(prefs.diet ?? 'todo') ? ['tofu', 'texturizada', 'protguis', ...(prefs.avoid?.includes('lacteo') ? [] : ['soja', 'yogsoja'])] : [];
  const density = target.protein / target.kcal, used = {}, week = {}, basket = new Set(STAPLES);
  return Array.from({ length: 7 }, (_, d) => Object.fromEntries(MEALS.map(([meal]) => {
    const list = options(meal, prefs);
    if (!list.length) return [meal, null];
    const score = (r, i) => {
      const n = nutrients(r.items);
      const c = counts(serve(r, meal, target).items);
      const over = (week.carne ?? 0) + c.carne > 3 || (week.huevos ?? 0) + c.huevos > 4;
      const wanted = (c.legumbre && (week.legumbre ?? 0) < 4) || (c.pescado && (week.pescado ?? 0) < 3);
      return (swaps.some(f => f in r.items) ? 4 : 0) + (over && (c.carne || c.huevos) ? 12 : 0) - (wanted ? 2.5 : 0) + (used[r.id] ?? 0) * 2 + Math.max(0, density - n.protein / n.kcal) * 40 + ((i + d + shift) % list.length) * 0.3 + Object.keys(r.items).filter(f => !basket.has(f)).length * 0.8;
    };
    const best = list.map((r, i) => [score(r, i), r]).sort((a, b) => a[0] - b[0])[0][1];
    used[best.id] = (used[best.id] ?? 0) + 1;
    for (const f of Object.keys(best.items)) basket.add(f);
    for (const [k, n] of Object.entries(counts(serve(best, meal, target).items))) week[k] = (week[k] ?? 0) + n;
    return [meal, best.id];
  })));
}

/** Media diaria de proteína de la semana. */
export const weekProtein = (week, target, extras = []) => Math.round([...served(week, target, extras), ...extras.map(extraNutrients)].reduce((n, x) => n + x.protein, 0) / week.length);

const HOME = 'Quizá ya lo tienes en casa';
export function shoppingList(week, target, people = 1, extras = []) {
  const total = {};
  for (const x of served(week, target, extras)) for (const [f, g] of Object.entries(x.items)) total[f] = (total[f] ?? 0) + g * people;
  const aisles = {};
  for (const [f, g] of Object.entries(total)) (aisles[STAPLES.includes(f) ? HOME : FOODS[f].aisle] ??= []).push([f, g]);
  return Object.entries(aisles).sort((a, b) => (a[0] === HOME) - (b[0] === HOME) || a[0].localeCompare(b[0]));
}

export function amount(food, g) {
  const { unit } = FOODS[food];
  if (unit) { const n = Math.round(g / unit); return n === 1 ? '1 unidad' : `${n} unidades`; }
  return g >= 1000 ? `${(g / 1000).toFixed(1).replace('.', ',')} kg` : `${g} g`;
}
