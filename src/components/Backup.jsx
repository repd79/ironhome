import React from 'react';
import { Download, Upload, Archive } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { readBackup, restore } from '../utils/backup.mjs';
import { localDay } from '../utils/training.mjs';

const BackupFile = registerPlugin('BackupFile');

export default function Backup({ data }) {
  async function download() {
    try {
      const content = JSON.stringify({ format: 'ironhome-1', data });
      readBackup(content);
      const name = 'IronHome-' + localDay() + '.json';
      if (Capacitor.getPlatform() === 'android') return await BackupFile.save({ name, content });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([content], { type:'application/json' }));
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch { alert('No se pudo exportar la copia. Los datos originales se conservan.'); }
  }
  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error();
      const next = readBackup(await file.text());
      if (!confirm('¿Reemplazar todos los datos locales por esta copia? Contiene ' + next.ROUTINES.length + ' rutinas. Sesiones guardadas · ' + next.HISTORY.length + '. Registros corporales · ' + next.MEASUREMENTS.length + '.')) return;
      restore(localStorage, next);
      window.location.reload();
    } catch { alert('No se pudo restaurar. Revisa el archivo y el espacio disponible.'); }
  }
  return <div className="panel">
    <h3><Archive size={20}/> Copia de seguridad</h3>
    <p>Incluye tus rutinas, plan, historial, equipo, favoritos, medidas y fotos. El archivo JSON no está cifrado. Guárdalo en un lugar privado.</p>
    <button className="action" onClick={download}><Download size={16}/> Exportar copia</button>
    <label className="upload"><Upload size={16}/> Restaurar copia<input aria-label="Restaurar copia" className="sr-only" type="file" accept=".json,application/json" onChange={upload}/></label>
  </div>;
}
