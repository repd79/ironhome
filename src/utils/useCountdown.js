import { useState, useEffect } from 'react';
import { playFinishChime, playTickBeep } from './sound';

export default function useCountdown(sound = true, ticks = false) {
  const [remaining, setRemaining] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!deadline) return;
    let last = Math.ceil((deadline - Date.now()) / 1000);
    function sync() {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (!next) {
        setDeadline(null);
        if (sound) playFinishChime();
      } else if (sound && ticks && next <= 3 && last !== next) {
        playTickBeep();
      }
      last = next;
    }
    const id = setInterval(sync, 250);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [deadline, sound, ticks]);

  function start(seconds) {
    setTotal(seconds);
    setRemaining(seconds);
    setDeadline(seconds ? Date.now() + seconds * 1000 : null);
  }
  function adjust(delta) {
    const next = Math.max(0, remaining + delta);
    setRemaining(next);
    setTotal(Math.max(total, next));
    if (deadline) setDeadline(next ? deadline + delta * 1000 : null);
  }
  function toggle() {
    setDeadline(deadline ? null : Date.now() + remaining * 1000);
  }
  return { remaining, total, running: Boolean(deadline), start, adjust, toggle };
}
