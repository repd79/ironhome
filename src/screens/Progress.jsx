import React, { useState } from 'react';
import { Activity, BatteryCharging, Scale, CalendarPlus, ChevronRight, Dumbbell, Trash2, TrendingUp, Trophy } from 'lucide-react';
import { Page, Sheet, date, useUI } from '../ui.jsx';
import { weeklySets } from '../lib/session.mjs';
import { curve, recovery } from '../lib/strength.mjs';
import { volumeFor } from '../lib/generator.mjs';

function Detail({ session, exercises, onChange, onDelete, onSaveDay, onClose }) {
  const { notify } = useUI();
  const [items, setItems] = useState(session.items);
  const [asking, setAsking] = useState(false);
  const leave = () => (items === session.items ? onClose() : setAsking(true));
  const edit = (i, k, field, v) => setItems(items.map((x, n) => n !== i ? x : { ...x, sets: x.sets.map((s, m) => (m === k ? { ...s, [field]: v } : s)) }));
  const save = () => {
    onChange({ ...session, items: items.map(x => ({ ...x, sets: x.sets.map(s => ({ ...s, reps: Number(s.reps) || 0, kg: Number(s.kg) || 0 })) })) });
    if (items !== session.items) notify('Cambios guardados');
    onClose();
  };
  return (
    <Page title={session.name} onClose={leave} actions={<button onClick={save}>Guardar</button>}>
      <main>
        <p className="muted">{date(session.finishedAt)} · {Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60000))} min</p>
        {items.map((item, i) => (
          <section className="card" key={i}>
            <b>{exercises[item.key]?.name ?? item.key}</b>
            {item.sets.map((s, k) => (
              <div className="set" key={k}>
                <span>{k + 1}</span>
                <input aria-label="Peso en kg" inputMode="decimal" value={s.kg} onFocus={e => e.target.select()} onChange={e => { const v = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (!(Number(v) > 500)) edit(i, k, 'kg', v); }} />
                <input aria-label={item.unit === 's' ? 'Segundos' : 'Repeticiones'} inputMode="numeric" value={s.reps} onFocus={e => e.target.select()} onChange={e => edit(i, k, 'reps', e.target.value.replace(/\D/g, '').slice(0, 3))} />
                <span className="muted">{exercises[item.key]?.pair ? 'kg cada una' : 'kg'} · {item.unit === 's' ? 's' : 'reps'}</span>
              </div>
            ))}
          </section>
        ))}
        <button className="wide" onClick={() => { onSaveDay(session); onClose(); }}><CalendarPlus />Guardar como día de mi rutina</button>
        <button className="wide danger" onClick={() => { onDelete(); onClose(); }}><Trash2 />Borrar entreno</button>
      </main>
      {asking && <Sheet title="¿Guardar los cambios?" onClose={() => setAsking(false)}>
        <button className="primary" onClick={save}>Guardar</button>
        <button className="danger" onClick={onClose}>Salir sin guardar</button>
      </Sheet>}
    </Page>
  );
}

const num = n => String(n).replace('.', ',');

/** Las primeras filas, y el resto al pedirlo. */
function Few({ items, n = 5, render }) {
  const [all, setAll] = useState(false);
  return <>{(all ? items : items.slice(0, n)).map(render)}{items.length > n && <button onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver los ${items.length}`}</button>}</>;
}

function Curve({ exercise, name, history, onClose }) {
  const points = curve(history, exercise).slice(-30), W = 320, H = 150;
  const lo = Math.min(...points.map(p => p.rm)), hi = Math.max(...points.map(p => p.rm)), span = Math.max(hi - lo, 2.5);
  const x = i => (points.length === 1 ? W / 2 : 10 + i * (W - 20) / (points.length - 1)), y = v => H - 15 - (v - lo) / span * (H - 30);
  return (
    <Page title={name} onClose={onClose}>
      <main>
        <h1>Fuerza estimada</h1>
        {!points.length ? <p>Hacen falta series con peso y de 1 a 12 repeticiones.</p> : <>
          <svg className="curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`De ${num(points[0].rm)} a ${num(points.at(-1).rm)} kg en ${points.length} entrenos`}>
            <polyline points={points.map((p, i) => `${x(i)},${y(p.rm)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" />
            {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.rm)} r="4" fill="var(--ink)" />)}
          </svg>
          {points.length === 1 && <p>Es tu primer día con este ejercicio. Cuando lo repitas verás aquí la línea.</p>}
          <p>Última: <b>{num(points.at(-1).rm)} kg</b>. Mejor: <b>{num(hi)} kg</b>.</p>
          {[...points].reverse().map((p, i) => <div className="rule" key={i}><span>{date(p.at)}</span><b>{num(p.kg)} kg</b><small>{num(p.rm)} kg estimados</small></div>)}
        </>}
        <p className="muted">Es lo máximo que levantarías una vez, calculado con la fórmula de Epley. No intentes comprobarlo sin experiencia ni ayuda.</p>
      </main>
    </Page>
  );
}

function Weight({ body, onWeigh }) {
  const [text, setText] = useState('');
  const kg = Number(text), points = body.slice(0, 30).reverse(), all = points.map(p => p.kg), lo = Math.min(...all), hi = Math.max(...all);
  const x = i => 12 + i * 296 / Math.max(1, points.length - 1), y = v => 70 - (hi === lo ? 30 : (v - lo) / (hi - lo) * 56);
  return (
    <section className="card">
      <h2><Scale /> Tu peso</h2>
      {points.length > 0 && <p><b>{num(body[0].kg)} kg</b> <small>{date(body[0].at)}{body.length > 1 ? ` · ${body[0].kg - body.at(-1).kg > 0 ? '+' : ''}${num(Math.round((body[0].kg - body.at(-1).kg) * 10) / 10)} kg desde el ${date(body.at(-1).at)}` : ''}</small></p>}
      {points.length > 1 && <svg viewBox="0 0 320 84" role="img" aria-label={`Peso de ${num(points[0].kg)} a ${num(points.at(-1).kg)} kg`}>
        <polyline points={points.map((p, i) => `${x(i)},${y(p.kg)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" />
        {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.kg)} r="4" fill="var(--ink)" />)}</svg>}
      <div className="weigh"><input aria-label="Tu peso de hoy, en kg" inputMode="decimal" placeholder="Peso de hoy, en kg" value={text} onChange={e => setText(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} />
        <button disabled={!(kg >= 30 && kg <= 300)} onClick={() => { onWeigh(kg); setText(''); }}>Apuntar</button></div>
    </section>
  );
}

export default function Progress({ history, setHistory, exercises, profile, body, onWeigh, onSaveDay }) {
  const { undoable } = useUI();
  const [open, setOpen] = useState(null);
  const muscles = weeklySets(history, exercises);
  const [low, high] = volumeFor(profile.goal, profile.level);
  const [chart, setChart] = useState(null);
  const tired = recovery(history, exercises);
  const max = muscles[0]?.[1] ?? 1;
  const best = {};
  for (const s of history) for (const item of s.items) for (const set of item.sets) if (set.reps > 0 && set.kg > (best[item.key] ?? 0)) best[item.key] = set.kg;
  // Primera y última vez de cada ejercicio con peso.
  const compared = Object.keys(best).map(k => [k, curve(history, k)]).filter(([, c]) => c.length > 1).map(([k, c]) => [k, c[0].rm, c.at(-1).rm]).sort((a, b) => b[2] / b[1] - a[2] / a[1]);
  const better = compared.filter(([, was, is]) => is > was).length;
  const current = history.find(s => s.id === open);
  return (
    <main>
      <h1>Progreso</h1>
      {!history.length && <p>Cuando guardes un entreno aparecerá aquí.</p>}
      {history.length > 0 && <section className="card"><h2><TrendingUp /> ¿Voy a mejor?</h2>
        {!compared.length ? <p>Aún no se puede saber: hacen falta dos días con el mismo ejercicio y con peso. Sigue tu rutina, apunta los kilos y saldrá solo.</p>
          : <><p><b>{better === 0 ? 'De momento, igual que al principio.' : `Sí: has subido en ${better} de ${compared.length} ${compared.length === 1 ? 'ejercicio' : 'ejercicios'}.`}</b></p>
            <Few items={compared} n={3} render={([k, was, is]) => <button className="item" key={k} onClick={() => setChart(k)}><span>{exercises[k]?.name ?? 'Ejercicio borrado'}<small>{is > was ? 'Más fuerza' : is === was ? 'Igual' : 'Algo menos: un día flojo es normal'}</small></span><b>{is > was ? '+' : ''}{num(Math.round((is / was - 1) * 100))} %</b></button>} /></>}
      </section>}
      {history.length > 0 && <h3>Últimos entrenos</h3>}
      <Few items={history} n={3} render={s => (
        <button className="item" key={s.id} onClick={() => setOpen(s.id)}>
          <i className="badge"><Dumbbell /></i><span><b>{s.name}</b><small>{date(s.finishedAt)} · {(n => `${n} ${n === 1 ? 'serie' : 'series'}`)(s.items.reduce((n, i) => n + i.sets.length, 0))}</small></span><ChevronRight />
        </button>
      )} />
      {muscles.length > 0 && <section className="card">
        <h2><Activity /> Series por músculo, 7 días</h2>
        <p className="muted">Para tu objetivo y nivel, entre {low} y {high} {profile.goal === 'fuerza' ? 'por levantamiento principal' : 'por músculo grande'}.</p>
        <Few items={muscles} render={([m, n]) => <div className="meter" key={m}><span>{m}</span><i style={{ width: `${(n / max) * 100}%` }} /><b>{String(n).replace('.', ',')}</b></div>} />
      </section>}
      {tired.length > 0 && <section className="card">
        <h2><BatteryCharging /> Recuperación</h2>
        <Few items={tired} render={([m, v, h]) => <div className="meter hours" key={m}><span>{m}</span><i style={{ width: `${Math.max(v, 6)}%`, background: v < 50 ? '#ff6a20' : v < 80 ? '#ffb23e' : '#4ec98a' }} /><b>{h} h</b></div>} />
        <p className="muted">Horas que les faltan, estimadas según las series que hiciste. El resto está recuperado.</p>
      </section>}
      {Object.keys(best).length > 0 && <section className="card">
        <h2><Trophy /> Tu máximo peso</h2>
        <Few items={Object.entries(best)} render={([k, kg]) => <button className="item" key={k} onClick={() => setChart(k)}><span>{exercises[k]?.name ?? 'Ejercicio borrado'}<small>Ver evolución</small></span><b>{num(kg)} kg</b></button>} />
      </section>}
      <Weight body={body} onWeigh={onWeigh} />
      {chart && <Curve exercise={chart} name={exercises[chart]?.name ?? 'Ejercicio borrado'} history={history} onClose={() => setChart(null)} />}
      {current && <Detail session={current} exercises={exercises} onSaveDay={onSaveDay} onClose={() => setOpen(null)}
        onChange={next => setHistory(history.map(s => (s.id === next.id ? next : s)))}
        onDelete={() => { const before = history; undoable('Entreno borrado', () => setHistory(before)); setHistory(history.filter(s => s.id !== current.id)); }} />}
    </main>
  );
}
