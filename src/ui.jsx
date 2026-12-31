import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

// Pila para el botón atrás de Android y la tecla Escape: manda lo último abierto.
export const backStack = [];
export function useBack(handler, active = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    const entry = () => ref.current();
    backStack.push(entry);
    return () => { backStack.splice(backStack.indexOf(entry), 1); };
  }, [active]);
}

export const UI = createContext(null);
export const useUI = () => useContext(UI);

export function Sheet({ title, onClose, children }) {
  useBack(onClose);
  return (
    <div className="veil" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Page({ title, onClose, actions, children }) {
  useBack(onClose);
  return (
    <div className="page" role="dialog" aria-modal="true" aria-label={title}>
      <header className="bar">
        <button className="icon" onClick={onClose} aria-label="Cerrar">✕</button>
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </header>
      {children}
    </div>
  );
}

export const Chips = ({ options, value, onChange, label, wrap }) => (
  <div className={wrap ? 'chips wrap' : 'chips'} role="group" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={String(v)} aria-pressed={Array.isArray(value) ? value.includes(v) : value === v} onClick={() => onChange(v)}>{text}</button>
    ))}
  </div>
);

/** Número que se puede vaciar mientras se escribe. Lo válido se guarda al momento, por si se sale con el botón atrás. */
export function NumInput({ value, min, max, onChange }) {
  const [text, setText] = useState(null);
  return <input inputMode="numeric" value={text ?? value} onFocus={e => { setText(String(value)); e.target.select(); }} onChange={e => { const t = e.target.value.replace(/\D/g, ''); setText(t); if (t && Number(t) >= min && Number(t) <= max) onChange(Number(t)); }}
    onBlur={() => { if (text) onChange(Math.min(max, Math.max(min, Number(text)))); setText(null); }} />;
}

export const date = t => new Date(t).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
