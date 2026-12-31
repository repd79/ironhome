import React from 'react';
import { Page } from '../ui.jsx';
import { GUIDES } from '../lib/sources.mjs';

const READ = { entera: 'leída entera', resumen: 'leído el resumen', partes: 'leídas las partes usadas' };

export default function Info({ onClose, onLoads }) {
  return (
    <Page title="Qué recomendaciones seguimos" onClose={onClose}>
      <main>
        <p className="warn">Esta app informa; no sustituye a un médico, un fisioterapeuta ni un dietista-nutricionista. Ante dolor en el pecho, falta de aire o desmayo, para y llama al 112.</p>
        {GUIDES.map(g => (
          <section key={g.title}>
            <h1>{g.title}</h1>
            <p><b>{g.who}</b></p>
            <ul>{g.follow.map(t => <li key={t}>{t}</li>)}</ul>
            {g.sources.length > 0 ? <details><summary>Fuentes ({g.sources.length})</summary>
              <ul>{g.sources.map(([name, url, read]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a><small>{READ[read]}</small></li>)}</ul>
            </details> : <button className="wide" onClick={onLoads}>Ver el cálculo y sus fuentes</button>}
          </section>
        ))}
      </main>
    </Page>
  );
}
