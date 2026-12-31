// Qué buscar en cada súper, sin precios. Solo productos vistos en una fuente; lo que no se pudo confirmar no está.
// Mercadona: catálogo de su tienda online recogido por datania (Hugging Face, 28-12-2026). Aldi: aldi.es (31-12-2026).
// Lidl: Open Food Facts (31-12-2026), porque su web solo muestra las ofertas de la semana.
export const SHOPS = [['mercadona', 'Mercadona'], ['lidl', 'Lidl'], ['aldi', 'Aldi']];
export const SHOP_SOURCE = {
  mercadona: ['Catálogo de la tienda online, recogido por datania', 'https://huggingface.co/datasets/datania/mercadona-catalog'],
  aldi: ['Web de Aldi España', 'https://www.aldi.es/productos.html'],
  lidl: ['Open Food Facts, licencia ODbL', 'https://world.openfoodfacts.org'],
};
const H = name => `${name} Hacendado`;
export const PRODUCTS = {
  avena: { mercadona: 'Copos de avena Brüggen', aldi: 'Copos de avena integral Golden Bridge' },
  arroz: { mercadona: H('Arroz redondo'), aldi: 'Arroz largo Bon-Ri', lidl: 'Arroz thai jazmín Golden Sun' },
  pasta: { mercadona: H('Macarrón'), aldi: 'Rigatoni Cucina' },
  pan: { mercadona: H('Pan de molde 100 % integral'), aldi: 'Pan de molde integral ecológico de centeno con espelta verde Bio', lidl: 'Pan integral de centeno clásico Grafschafter' },
  tortitas: { mercadona: H('Tortillas de trigo'), lidl: 'Tortilla Wraps XXL Snack Day' },
  cuscus: { aldi: 'Cous cous La Cocina' },
  garbanzo: { mercadona: H('Garbanzo cocido'), aldi: 'Garbanzos cocidos extra All Seasons' },
  lenteja: { mercadona: H('Lenteja cocida'), aldi: 'Lentejas cocidas extra All Seasons' },
  alubia: { mercadona: H('Alubia cocida blanca'), aldi: 'Alubias blancas cocidas extra All Seasons' },
  pollo: { mercadona: 'Filetes pechuga de pollo' }, pavo: { mercadona: 'Filetes pechuga de pavo' },
  ternera: { mercadona: 'Preparado de carne picada vacuno' }, lomo: { mercadona: 'Filetes lomo de cerdo corte fino' },
  salmon: { mercadona: H('Lomos de salmón sin piel, congelado,') },
  merluza: { mercadona: H('Filetes de merluza del Cabo sin piel'), aldi: 'Filetes de merluza del Cabo Golden Seafood' },
  atun: { mercadona: H('Atún claro al natural') },
  gambas: { mercadona: H('Gamba pelada cruda'), aldi: 'Gamba pelada Flete' },
  huevo: { mercadona: 'Huevos grandes L' }, claras: { mercadona: 'Claras de huevo líquidas pasteurizadas' },
  yogur: { mercadona: H('Yogur griego natural'), aldi: 'Yogur al estilo griego natural Milsani', lidl: 'Yogur griego Milbona' },
  skyr: { mercadona: H('Queso fresco batido desnatado 0 %'), aldi: 'Queso fresco batido desnatado 0 % Milsani', lidl: 'Skyr natural Milbona, que es parecido' },
  leche: { mercadona: H('Leche semidesnatada'), aldi: 'Leche semidesnatada Milsani' },
  queso: { mercadona: H('Queso fresco Burgos natural'), aldi: 'Queso fresco burgos Milsani' },
  mozzarella: { mercadona: H('Mozzarella fresca de vaca') },
  soja: { mercadona: H('Bebida de soja con calcio y vitaminas sin azúcares añadidos') },
  yogsoja: { mercadona: H('Postre de soja natural') }, tofu: { mercadona: H('Tofu firme') }, texturizada: { mercadona: 'Soja texturizada Luengo' },
  frutosrojos: { mercadona: H('Mix frutos rojos'), aldi: 'Frutas del bosque All Seasons' },
  tomatetrit: { mercadona: H('Tomate triturado'), aldi: 'Tomate triturado All Seasons' },
  brocoli: { mercadona: H('Brócoli ultracongelado') }, espinaca: { mercadona: 'Espinacas cortadas y lavadas' }, ensalada: { mercadona: 'Ensalada mezcla 4 estaciones lavada' },
  champi: { mercadona: 'Champiñones laminados limpios' }, judia: { mercadona: H('Judía verde plana ultracongelada') },
  aceite: { mercadona: H('Aceite de oliva virgen extra'), aldi: 'Aceite de oliva virgen extra Olearia del Olivar' },
  nueces: { mercadona: H('Nuez natural pelada') }, cacahuete: { mercadona: H('Crema de cacahuete 100 %') },
  hummus: { mercadona: H('Hummus de garbanzos receta clásica') }, miel: { mercadona: H('Miel de flores') },
};
