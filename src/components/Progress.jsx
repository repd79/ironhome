import React, { useState } from 'react';
import { Trophy, Ruler, TrendingUp } from 'lucide-react';
import { localDay, seriesFor } from '../utils/training.mjs';

const labels = { load: 'Carga máxima', strength: 'Fuerza estimada · 1RM', volume: 'Volumen' };
const fields = { kg:'Peso', waist:'Cintura', hip:'Cadera', chest:'Pecho', arm:'Brazo', thigh:'Muslo' };
const fmt = value => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });

function Chart({ data, metric, unit }) {
  const values = data.filter(point => point[metric] > 0);
  if (!values.length) return <p>Aún no hay datos para esta gráfica.</p>;
  const points = values.slice(-12);
  const max = Math.max(...points.map(p => p[metric]));
  const min = Math.min(...points.map(p => p[metric]));
  const x = i => points.length === 1 ? 160 : 10 + i * 300 / (points.length - 1);
  const y = v => max === min ? 55 : 96 - 84 * (v-min)/(max-min);
  return <div>
    <div className="row"><strong className="text-2xl">{fmt(points.at(-1)[metric])} {unit}</strong>
      <span className="text-orange-300">Máx. {fmt(Math.max(...values.map(p => p[metric])))} {unit}</span></div>
    <svg viewBox="0 0 320 110" className="w-full max-h-48" role="img" aria-label="Evolución de los últimos registros">
      {[12,54,96].map(v => <path key={v} d={'M10 '+v+' H310'} stroke="#343439" strokeDasharray="4 4"/>)}
      <polyline fill="none" stroke="#fb923c" strokeWidth="3" points={points.map((p,i) => x(i)+','+y(p[metric])).join(' ')}/>
      {points.map((p,i) => <circle key={i} cx={x(i)} cy={y(p[metric])} r="4" fill="#fdba74"><title>{p.date} · {fmt(p[metric])} {unit}</title></circle>)}
    </svg>
    <div className="row text-xs text-zinc-400"><span>{points[0].date}</span><span>{points.at(-1).date}</span></div>
    <details><summary>Ver valores</summary>{points.map((p,i) => <p key={i}>{p.date} · {fmt(p[metric])} {unit}</p>)}</details>
  </div>;
}

async function smallPhoto(file) {
  if (!file?.size) return '';
  const bitmap = await createImageBitmap(file);
  const factor = Math.min(1, 540 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * factor));
  canvas.height = Math.max(1, Math.round(bitmap.height * factor));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.72);
}

export default function Progress({ history, measurements, save, children }) {
  const options = new Map(history.flatMap(s => (s.exercises || []).filter(ex => ex.setsDone && !ex.kind).map(ex => [ex.exerciseId, ex.name])));
  const [id, choose] = useState('');
  const [metric, setMetric] = useState('load');
  const [field, setField] = useState('kg');
  const [busy, setBusy] = useState(false);
  const selected = options.has(id) ? id : options.keys().next().value;
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const entry = { date: data.get('date'), id: String(Date.now()) };
    for (const key of Object.keys(fields)) if (data.get(key)) entry[key] = Number(data.get(key));
    setBusy(true);
    try {
      entry.photo = await smallPhoto(data.get('photo'));
      if (!entry.photo && !Object.keys(fields).some(k => entry[k])) return alert('Introduce una medida o añade una foto.');
      if (save([...measurements, entry].sort((a,b) => a.date.localeCompare(b.date)))) form.reset();
    } catch { alert('No se pudo leer la foto. Prueba con una imagen JPEG o PNG.'); }
    finally { setBusy(false); }
  }
  return <section className="studio">
    <div className="panel">
      <h3><Trophy size={20}/> Marcas por ejercicio</h3>
      {options.size ? <>
        <select aria-label="Ejercicio del gráfico" value={selected} onChange={e => choose(e.target.value)}>
          {[...options].map(([key,name]) => <option key={key} value={key}>{name}</option>)}
        </select>
        <select aria-label="Métrica" value={metric} onChange={e => setMetric(e.target.value)}>
          {Object.entries(labels).map(([key,title]) => <option key={key} value={key}>{title}</option>)}
        </select>
        <Chart data={seriesFor(history,selected)} metric={metric} unit="kg"/>
        <p>Introduce la carga en kg. El volumen suma kg × repeticiones exactas. El 1RM usa la fórmula de Epley de 1 a 12 repeticiones. Se muestran hasta 12 sesiones.</p>
      </> : <p>Guarda una sesión con cargas para ver tus marcas.</p>}
    </div>
    <div className="panel">
      <h3><TrendingUp size={20}/> Evolución corporal</h3>
      <select aria-label="Medida corporal" value={field} onChange={e => setField(e.target.value)}>
        {Object.entries(fields).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <Chart data={measurements} metric={field} unit={field === 'kg' ? 'kg' : 'cm'}/>
      <details>
        <summary>Añadir medidas o foto</summary>
        <form className="space-y-3 pt-3" onSubmit={submit}>
          <label>Fecha<input type="date" name="date" defaultValue={localDay()} max={localDay()} required/></label>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(fields).map(([key,label]) => <label key={key}>{label} ({key === 'kg' ? 'kg' : 'cm'})
              <input type="number" step="0.1" min="0.1" max="999" name={key}/></label>)}
          </div>
          <label>Foto opcional<input type="file" accept="image/*" name="photo"/></label>
          <p>La foto se reduce y guarda en este dispositivo. Las copias de seguridad también la incluyen.</p>
          <button className="action" disabled={busy}><Ruler size={16}/> Guardar registro</button>
        </form>
      </details>
      {measurements.length > 0 && <details><summary>Registros y fotos ({measurements.length})</summary>
        <div className="grid grid-cols-2 gap-3 pt-3">
          {measurements.slice().reverse().map(entry => <div key={entry.id}>
            <strong>{entry.date}</strong>
            {entry.photo && <img loading="lazy" className="rounded-xl my-2" alt={'Progreso del '+entry.date} src={entry.photo}/>}
            {Object.entries(fields).map(([key,label]) => entry[key] && <p key={key}>{label} · {fmt(entry[key])} {key === 'kg' ? 'kg' : 'cm'}</p>)}
            <button disabled={busy} onClick={() => confirm('¿Eliminar este registro y su foto?') && save(measurements.filter(m => m.id !== entry.id))}>Eliminar</button>
          </div>)}
        </div>
      </details>}
    </div>
    {children}
  </section>;
}
