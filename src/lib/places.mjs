/** Varios lugares (casa, gimnasio): cada uno con su material. El activo manda sobre el perfil. */
export const withPlace = p => ({ ...p, ...(p.places?.[p.place ?? 0] ? { owned: p.places[p.place ?? 0].owned, gear: p.places[p.place ?? 0].gear } : {}) });

export function patchPlace(p, patch) {
  const base = p.places?.length ? p.places : [{ name: 'Casa', owned: p.owned, gear: p.gear ?? null }];
  const at = Math.min(p.place ?? 0, base.length - 1);
  return { ...p, place: at, places: base.map((x, i) => (i === at ? { ...x, ...patch } : x)) };
}
