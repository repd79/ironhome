import { useEffect, useRef, useState } from 'react';

export const PREFIX = 'ironheim_v2_';
export const KEYS = ['profile', 'plan', 'session', 'history', 'favorites', 'food', 'notes', 'custom', 'pain', 'body', 'foods'];

const read = (key, initial) => {
  try { const raw = localStorage.getItem(PREFIX + key); return raw === null ? initial : JSON.parse(raw) ?? initial; } catch { return initial; }
};

export function useStored(key, initial) {
  const [value, setValue] = useState(() => read(key, initial));
  // Solo se escribe lo que cambia aquí: así una pestaña vieja no pisa lo guardado en otra.
  const synced = useRef(value);
  useEffect(() => {
    if (synced.current === value) return;
    synced.current = value;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { window.dispatchEvent(new Event('storage-full')); }
  }, [key, value]);
  useEffect(() => {
    const listen = e => {
      if (e.key !== PREFIX + key && e.key !== null) return;
      synced.current = read(key, initial);
      setValue(synced.current);
    };
    window.addEventListener('storage', listen);
    return () => window.removeEventListener('storage', listen);
  }, [key]);
  return [value, setValue];
}

export const exportData = () => JSON.stringify({ format: 'ironheim-2', data: Object.fromEntries(KEYS.map(k => [k, JSON.parse(localStorage.getItem(PREFIX + k) ?? 'null')])) });

/** Lee una copia sin aplicarla. Devuelve null si no es de Ironheim. */
export function readBackup(text) {
  try {
    const parsed = JSON.parse(text), h = parsed?.data?.history;
    return parsed?.format === 'ironheim-2' && parsed.data && (h == null || Array.isArray(h)) ? { ...parsed, workouts: h?.length ?? 0, last: h?.[0]?.finishedAt ?? null } : null;
  } catch { return null; }
}

export function importData(text) {
  const parsed = readBackup(text);
  if (!parsed) throw new Error('Esto no es una copia de Ironheim.');
  for (const k of KEYS) localStorage.setItem(PREFIX + k, JSON.stringify(parsed.data[k] ?? null));
  window.dispatchEvent(new StorageEvent('storage'));
}
