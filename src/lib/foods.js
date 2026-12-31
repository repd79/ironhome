import { useEffect, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { readLabel } from './label.mjs';

const LabelReader = registerPlugin('LabelReader');
export const canReadLabels = Capacitor.isNativePlatform();

// Alimentos y platos: [grupo, nombre, gramos de una ración, cómo se llama la ración, [kcal, proteína, hidratos, grasa] por 100 g, sinónimos].
// Productos de súper: [tienda, nombre, marca, valores por 100 g].
const SHOP = { m: 'Mercadona', l: 'Lidl', a: 'Aldi' };
let cache = null;
export function useFoods() {
  const [list, setList] = useState(cache);
  useEffect(() => {
    if (cache) return;
    Promise.all(['alimentos', 'supermercado'].map(f => fetch(`./${f}.json`).then(r => r.json()))).then(([a, b]) => {
      cache = [
        ...a.map(([kind, name, portion, unit, per, words]) => ({ id: `n:${name}`, kind, name, portion, unit, per, words })),
        ...b.map(([s, name, brand, per]) => ({ id: `${s}:${name}`, kind: 'super', shop: SHOP[s], name, brand, portion: 100, unit: '', per, words: `${brand} ${SHOP[s]}` })),
      ];
      setList(cache);
    }).catch(() => setList([]));
  }, []);
  return list;
}

async function draw(file, paint) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    return paint(img, img.naturalWidth, img.naturalHeight, document.createElement('canvas'));
  } finally { URL.revokeObjectURL(url); }
}

/** Encoge la foto a un cuadrado pequeño (unos 15 kB) para poder guardarla dentro de la app. */
export const shrinkPhoto = (file, side = 280) => draw(file, (img, w, h, box) => {
  const size = Math.min(w, h);
  box.width = box.height = side;
  box.getContext('2d').drawImage(img, (w - size) / 2, (h - size) / 2, size, size, 0, 0, side, side);
  return box.toDataURL('image/jpeg', 0.72);
});

/** Lee la etiqueta dentro del móvil. La foto no se guarda. Devuelve { per, found, sure } o null. */
export async function scanLabel(file) {
  const image = await draw(file, (img, w, h, box) => {
    const k = Math.min(1, 2400 / Math.max(w, h));
    box.width = Math.round(w * k); box.height = Math.round(h * k);
    box.getContext('2d').drawImage(img, 0, 0, box.width, box.height);
    return box.toDataURL('image/jpeg', 0.92).split(',')[1];
  });
  return readLabel((await LabelReader.read({ image })).words);
}
