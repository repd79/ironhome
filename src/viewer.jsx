import React, { useCallback, useEffect, useRef, useState } from 'react';

const post = (frame, message) => frame.contentWindow.postMessage({ app: 1, ...message }, window.location.origin);

/** Visor 3D propio (public/visor): por fuera, músculos, esqueleto y carga. */
/** Los ejercicios propios usan la animación del original. */
const model = k => k.split('~')[0];

export function Viewer({ exercise: key, className = 'viewer', joints = null, onLayer, scrolls = false }) {
  const exercise = model(key);
  const frame = useRef(null);
  const tell = useRef(onLayer);
  tell.current = onLayer;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const listen = e => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.tipo === 'listo') setReady(true);
      if (e.data?.tipo === 'vista') tell.current?.(e.data.v);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);
  useEffect(() => { if (ready) post(frame.current, { tipo: 'ejercicio', k: exercise }); }, [ready, exercise]);
  useEffect(() => { if (ready) post(frame.current, { tipo: 'cargas', k: exercise, j: joints }); }, [ready, exercise, joints]);
  return <iframe ref={frame} className={className} src={`./visor/index.html?emb=1${scrolls ? '&pasa=1' : ''}`} title="Animación 3D del ejercicio" />;
}

// Un visor oculto atiende, de uno en uno, miniaturas y posturas para el cálculo de cargas.
const cache = new Map(), waiting = new Map(), queue = [];
let worker = null, ready = false, busy = null;

function next() {
  if (!ready || busy || !queue.length) return;
  busy = queue.shift();
  const [tipo, k] = busy.split(':');
  post(worker, { tipo, k });
}

function ensureWorker() {
  if (worker) return;
  worker = document.createElement('iframe');
  worker.className = 'shooter';
  worker.setAttribute('aria-hidden', 'true');
  worker.tabIndex = -1;
  worker.src = './visor/index.html?emb=1&foto=1';
  window.addEventListener('message', e => {
    if (e.source !== worker.contentWindow || !e.data?.visor) return;
    if (e.data.tipo === 'listo') ready = true;
    else if (busy && ['foto', 'posturas', 'error'].includes(e.data.tipo)) {
      const result = e.data.url ?? e.data.f ?? null;
      if (result) cache.set(busy, result);
      waiting.get(busy)?.forEach(f => f(result));
      waiting.delete(busy);
      busy = null;
    }
    next();
  });
  document.body.appendChild(worker);
}

/** Pide algo al visor oculto; devuelve la función para dejar de esperar. */
function ask(id, done, urgent) {
  if (cache.has(id)) { done(cache.get(id)); return () => {}; }
  ensureWorker();
  if (!waiting.has(id)) { waiting.set(id, new Set()); if (urgent) queue.unshift(id); else queue.push(id); }
  waiting.get(id).add(done);
  next();
  return () => waiting.get(id)?.delete(done);
}

export function usePostures(keys) {
  const [found, setFound] = useState({});
  const id = keys.join();
  useEffect(() => {
    const stops = (id ? id.split(',') : []).map(k => ask(`posturas:${model(k)}`, f => setFound(old => ({ ...old, [k]: f })), true));
    return () => stops.forEach(f => f());
  }, [id]);
  return found;
}

export function Thumb({ exercise: key }) {
  const exercise = model(key);
  const box = useRef(null);
  const [url, setUrl] = useState(null);
  const show = useCallback(u => setUrl(u), []);
  useEffect(() => {
    setUrl(cache.get(`foto:${exercise}`) ?? null);
    let stop = () => {};
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      stop = ask(`foto:${exercise}`, show);
    });
    watch.observe(box.current);
    return () => { watch.disconnect(); stop(); };
  }, [exercise, show]);
  return <span ref={box} className="thumb">{url && <img src={url} alt="" />}</span>;
}
