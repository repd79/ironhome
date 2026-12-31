export function beep() {
  try {
    const ctx = new AudioContext(), o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g).connect(ctx.destination); g.gain.value = 0.2; o.frequency.value = 880; o.start(); o.stop(ctx.currentTime + 0.35);
    o.onended = () => ctx.close();
  } catch { /* sin audio */ }
  navigator.vibrate?.([200, 100, 200]);
}
