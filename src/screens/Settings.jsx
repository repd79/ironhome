import React, { useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Page, Sheet } from '../ui.jsx';
import Info from './Info.jsx';
import { toCSV } from '../lib/session.mjs';
import { exportData, importData, KEYS, PREFIX } from '../lib/store.js';

const BackupFile = registerPlugin('BackupFile');

export default function Settings({ onClose, onSetup, onGear, history, exercises }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(null);
  const [wipe, setWipe] = useState(false);
  const [info, setInfo] = useState(false);
  const [loads, setLoads] = useState(false);
  const [backup, setBackup] = useState('');

  // Android no descarga archivos desde la web: lo guarda el complemento nativo.
  const save = async (ext, type, content) => {
    const name = `ironheim-${new Date().toISOString().slice(0, 10)}.${ext}`;
    try {
      if (Capacitor.isNativePlatform()) await BackupFile.save({ name, content, type });
      else {
        const url = URL.createObjectURL(new Blob([content], { type }));
        Object.assign(document.createElement('a'), { href: url, download: name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (e) { setMessage(e.message); }
  };
  const share = async () => {
    const text = exportData();
    setBackup(text);
    try { await navigator.clipboard.writeText(text); setMessage('Copia en el portapapeles. Pégala en un lugar seguro.'); }
    catch { setMessage('Selecciona y copia el texto de abajo.'); }
  };
  const restore = () => {
    try { importData(pending); window.location.reload(); }
    catch (e) { setMessage(e.message); setPending(null); }
  };

  return (
    <Page title="Ajustes" onClose={onClose}>
      <main>
        <button className="wide" onClick={onSetup}>Mi material, objetivo y datos</button>
        <button className="wide" onClick={onGear}>Lugares, discos y mancuernas</button>
        <button className="wide" onClick={() => setInfo(true)}>Recomendaciones y fuentes</button>
        <button className="wide" onClick={() => setLoads(true)}>Carga en las articulaciones</button>
        <h3>Copia de seguridad</h3>
        <button className="wide" onClick={() => save('json', 'application/json', exportData())}>Guardar en un archivo</button>
        <button className="wide" disabled={!history.length} onClick={() => save('csv', 'text/csv', toCSV(history, exercises))}>Exportar entrenos a hoja de cálculo</button>
        <button className="wide" onClick={share}>Copiar mis datos</button>
        {backup && <textarea readOnly aria-label="Copia" value={backup} onFocus={e => e.target.select()} />}
        <label className="field">Restaurar desde un archivo<input type="file" accept=".json,application/json" onChange={async e => { const f = e.target.files[0]; setPending(f ? await f.text() : null); }} /></label>
        <textarea aria-label="Pegar copia" placeholder="Pega aquí una copia para restaurarla" onChange={e => setPending(e.target.value.trim() || null)} />
        <button className="wide" disabled={!pending} onClick={restore}>Restaurar (sustituye lo actual)</button>
        {message && <p className="warn" role="status">{message}</p>}
        <button className="wide danger" onClick={() => setWipe(true)}>Borrar todos mis datos</button>
        <h3>Créditos</h3>
        <p className="muted">Animaciones y visor 3D propios; base del cuerpo MakeHuman (CC0). Datos de ejercicios adaptados de MoveKit (CC BY 4.0). Tipografía Mona Sans (OFL). La app no es consejo médico.</p>
      </main>
      {wipe && (
        <Sheet title="¿Borrar todo?" onClose={() => setWipe(false)}>
          <p>Se borran rutina, historial y perfil de este dispositivo. No se puede deshacer.</p>
          <button className="danger" onClick={() => { KEYS.forEach(k => localStorage.removeItem(PREFIX + k)); window.location.reload(); }}>Borrar</button>
          <button onClick={() => setWipe(false)}>Cancelar</button>
        </Sheet>
      )}
      {info && <Info onClose={() => setInfo(false)} onLoads={() => setLoads(true)} />}
      {loads && (
        <Page title="Carga en las articulaciones" onClose={() => setLoads(false)}>
          <iframe className="full" src="./articulaciones.html" title="Carga en las articulaciones" />
        </Page>
      )}
    </Page>
  );
}
