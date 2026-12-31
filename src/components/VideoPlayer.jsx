import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

const SPEEDS = [0.5, 1, 1.5];

export default function VideoPlayer({ src, poster, title, compact = false }) {
  const [status, setStatus] = useState(src ? 'loading' : 'error');
  const [speed, setSpeed] = useState(1);
  const videoRef = useRef(null);

  useEffect(() => {
    setStatus(src ? 'loading' : 'error');
  }, [src]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, status]);

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed);
    setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
  };

  if (!src || status === 'error') {
    return (
      <div className="w-full aspect-video bg-zinc-950 border border-white/10 rounded-3xl flex flex-col items-center justify-center gap-2 text-zinc-400 p-4 text-center">
        <AlertCircle className="w-7 h-7 text-orange-400" />
        <p className="text-xs font-semibold text-zinc-200">No se pudo cargar el vídeo 3D</p>
        <p className="text-[11px] text-zinc-500">Comprueba tu conexión o revisa la guía técnica debajo.</p>
      </div>
    );
  }

  return (
    <div className="relative self-center shrink-0 w-[calc(100%+1.5rem)] sm:w-full aspect-[3/2] landscape:max-h-[max(50dvh,360px)] bg-black rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/70">
      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/85 z-10">
          <Loader2 className="w-7 h-7 text-orange-500 animate-spin" />
          <span className="text-[11px] text-zinc-400 font-medium">Cargando animación 3D...</span>
        </div>
      )}

      <video
        ref={videoRef}
        src={src}
        poster={poster}
        title={title}
        autoPlay
        loop
        muted
        playsInline
        controls={!compact}
        onLoadedData={() => {
          setStatus('ready');
          if (videoRef.current) videoRef.current.playbackRate = speed;
        }}
        onError={() => setStatus('error')}
        className="absolute inset-0 w-full h-full object-contain bg-black"
      />

      {/* Fitbod-style floating speed pill in top-right corner */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-black/75 backdrop-blur-md p-1 rounded-full border border-white/15">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSpeed(s);
            }}
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition cursor-pointer ${
              speed === s
                ? 'bg-orange-500 text-black'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {s}×
          </button>
        ))}
      </div>

      {/* Subtle tap-to-cycle badge for mobile thumb reach */}
      {compact && (
        <button
          type="button"
          onClick={cycleSpeed}
          className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-[11px] font-mono font-bold text-white cursor-pointer"
        >
          {speed.toFixed(1)}×
        </button>
      )}
    </div>
  );
}
