import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';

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

/** Al abrir: el foco va al título y lo de detrás queda inactivo. Al cerrar: vuelve a donde estaba. */
function useFocus() {
  const box = useRef(null);
  useLayoutEffect(() => {
    const el = box.current, from = document.activeElement, off = [];
    for (let n = el; n.parentElement && n !== document.body; n = n.parentElement)
      for (const x of n.parentElement.children) if (x !== n && !x.inert && !x.matches('.toast, script, style')) { x.inert = true; off.push(x); }
    if (!el.contains(document.activeElement) || document.activeElement === document.body) el.querySelector('h1, h2')?.focus({ preventScroll: true });
    return () => { off.forEach(x => { x.inert = false; }); if (from?.isConnected && !el.contains(from)) from.focus({ preventScroll: true }); };
  }, []);
  return box;
}

export function Sheet({ title, onClose, children }) {
  useBack(onClose);
  const box = useFocus();
  return (
    <div ref={box} className="veil" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <h2 tabIndex={-1}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Page({ title, onClose, actions, children }) {
  useBack(onClose);
  const box = useFocus();
  return (
    <div ref={box} className="page" role="dialog" aria-modal="true" aria-label={title}>
      <header className="bar">
        <button className="icon" onClick={onClose} aria-label="Cerrar"><X /></button>
        <h1 tabIndex={-1}>{title}</h1>
        <div className="row">{actions}</div>
      </header>
      {children}
    </div>
  );
}

/** Fila que lleva a otro sitio: icono, texto y flecha. */
export const Go = ({ icon: Icon, note, danger, children, ...rest }) => (
  <button className={`wide go${danger ? ' danger' : ''}`} {...rest}><i><Icon /></i><span>{children}{note && <small>{note}</small>}</span><ChevronRight className="end" /></button>
);

/** Opciones [valor, texto, icono]. Con icono, el texto solo se ve en la elegida; el lector de pantalla lo dice siempre. */
export const Chips = ({ options, value, onChange, label, wrap }) => (
  <div className={`chips${wrap ? ' wrap' : ''}${options.some(o => o[2]) ? ' icons' : ''}`} role="group" aria-label={label}>
    {options.map(([v, text, Icon]) => (
      <button key={String(v)} aria-pressed={Array.isArray(value) ? value.includes(v) : value === v} onClick={e => { const b = e.currentTarget; onChange(v); if (Icon) requestAnimationFrame(() => b.scrollIntoView({ inline: 'center', block: 'nearest' })); }} aria-label={Icon ? text : undefined} title={Icon ? text : undefined}>{Icon ? <><Icon /><span>{text}</span></> : text}</button>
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
