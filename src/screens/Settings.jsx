import React, { useState } from 'react';
import { Bone, BookOpen, Copy, Download, FileSpreadsheet, FolderOpen, MapPin, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Go, Page, Sheet, date, useUI } from '../ui.jsx';
import Info from './Info.jsx';
import { toCSV } from '../lib/session.mjs';
import { exportData, importData, readBackup, KEYS, PREFIX } from '../lib/store.js';

const BackupFile = registerPlugin('BackupFile');

export default function Settings({ onClose, onSetup, onGear, history, exercises, mass }) {
  const { notify: setMessage } = useUI();
  const [found, setFound] = useState(null);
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
    const before = exportData();
    importData(pending);
    setFound(null);
    setMessage('Copia restaurada', () => importData(before));
  };

  // La página de cargas lee de aquí el peso de la persona.
  const openLoads = () => {
    const kg = Math.round(Number(mass));
    try { if (kg) localStorage.setItem('articulaciones', JSON.stringify({ ...JSON.parse(localStorage.getItem('articulaciones') ?? '{}'), cuerpo: Math.min(130, Math.max(45, kg)) })); } catch { /* sin espacio: usa el suyo */ }
    setLoads(true);
  };

  return (
    <Page title="Ajustes" onClose={onClose}>
      <main>
        <Go icon={SlidersHorizontal} onClick={onSetup}>Mi material, objetivo y datos</Go>
        <Go icon={MapPin} onClick={onGear}>Lugares, discos y mancuernas</Go>
        <Go icon={BookOpen} onClick={() => setInfo(true)}>Recomendaciones y fuentes</Go>
        <Go icon={Bone} onClick={openLoads}>Carga en las articulaciones</Go>
        <h3>Copia de seguridad</h3>
        <button className="wide" onClick={() => save('json', 'application/json', exportData())}><Download />Guardar en un archivo</button>
        <button className="wide" disabled={!history.length} onClick={() => save('csv', 'text/csv', toCSV(history, exercises))}><FileSpreadsheet />Exportar entrenos a hoja de cálculo</button>
        <button className="wide" onClick={share}><Copy />Copiar mis datos</button>
        {backup && <textarea readOnly aria-label="Copia" value={backup} onFocus={e => e.target.select()} />}
        <label className="file"><FolderOpen />{pending ? 'Copia elegida: pulsa Restaurar' : 'Elegir una copia guardada'}<input type="file" accept=".json,application/json" onChange={async e => { const f = e.target.files[0]; setPending(f ? await f.text() : null); }} /></label>
        <textarea aria-label="Pegar copia" placeholder="Pega aquí una copia para restaurarla" onChange={e => setPending(e.target.value.trim() || null)} />
        <button className="wide" disabled={!pending} onClick={() => { const b = readBackup(pending); if (b) setFound(b); else setMessage('Esto no es una copia de Ironheim.'); }}><Upload />Restaurar</button>
        <button className="wide danger" onClick={() => setWipe(true)}><Trash2 />Borrar todos mis datos</button>
        <h3>Créditos</h3>
        <p className="muted">Animaciones y visor 3D propios; base del cuerpo MakeHuman (CC0). Datos de ejercicios adaptados de MoveKit (CC BY 4.0). Tipografía Mona Sans (OFL). Iconos Lucide (ISC). La app no es consejo médico.</p>
      </main>
      {found && (
        <Sheet title="¿Restaurar esta copia?" onClose={() => setFound(null)}>
          <p>Tiene {found.workouts === 1 ? '1 entreno' : `${found.workouts} entrenos`}{found.last ? `, el último del ${date(found.last)}` : ''}. Sustituye todo lo que hay ahora en la app.</p>
          <button className="primary" onClick={restore}>Restaurar</button>
          <button onClick={() => setFound(null)}>Cancelar</button>
        </Sheet>
      )}
      {wipe && (
        <Sheet title="¿Borrar todo?" onClose={() => setWipe(false)}>
          <p>Se borran rutina, historial y perfil de este dispositivo. No se puede deshacer.</p>
          <button className="danger" onClick={() => { KEYS.forEach(k => localStorage.removeItem(PREFIX + k)); window.location.reload(); }}>Borrar</button>
          <button onClick={() => setWipe(false)}>Cancelar</button>
        </Sheet>
      )}
      {info && <Info onClose={() => setInfo(false)} onLoads={openLoads} />}
      {loads && (
        <Page title="Carga en las articulaciones" onClose={() => setLoads(false)}>
          <iframe className="full" src="./articulaciones.html" title="Carga en las articulaciones" />
        </Page>
      )}
    </Page>
  );
}
