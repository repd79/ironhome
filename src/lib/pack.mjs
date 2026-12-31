/** Imagen de un producto sin foto: el envase que suele tener, según su nombre. */
const PACKS = [
  ['botella', /\b(leche|bebida|zumo|agua|refresco|cola|aceite|batido|cerveza|vino|kefir|vinagre|salsa|gazpacho|salmorejo|smoothie|horchata|isotonica|te frio|liquid\w*)\b/],
  ['tarro', /\b(yogur\w*|skyr|natillas?|flan\w*|cuajada|helados?|queso (batido|fresco|crema|untar|de untar)|hummus|mermelada|miel|crema|mantequilla|margarina|guacamole|pate|gelatina|postre|pudin\w*|mousse|tarrina|bote|tarro)\b/],
  ['caja', /\b(galletas?|cereales|barritas?|muesli|pizza|bombones|infusion|caldo|huevos?|corn flakes|copos|turron|lasana|canelones|croquetas|caja)\b/],
  ['plato', /\b(ensalada|lentejas|garbanzos|guiso|sopa|pure|estofado|paella|arroz con|pollo con|tortilla de|plato|fabada|poke|bol|casero|casera|macarrones con|espaguetis con|pasta con|bocadillo)\b/],
];
export const packOf = (name = '') => {
  const t = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Solo cuentan las dos primeras palabras: «galletas con leche» es una caja y «atún en aceite de oliva» no es una botella.
  return PACKS.map(([k, re]) => [k, t.search(re)]).filter(x => x[1] >= 0 && t.slice(0, x[1]).split(/\s+/).length <= 2).sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'bolsa';
};
