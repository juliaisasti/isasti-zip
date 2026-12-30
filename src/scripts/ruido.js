// El ruido del carrete, hecho con Web Audio: no hay ningún archivo de sonido.
let ctx, salida, soplo, callado = false;
try { callado = localStorage.getItem('ruido') === 'no'; } catch {}

export const conRuido = () => !callado;
export function alternar() {
  callado = !callado;
  try { localStorage.setItem('ruido', callado ? 'no' : 'si'); } catch {}
  return !callado;
}

// Los navegadores solo dejan sonar algo después de que la persona toque la página.
export function despertar() {
  if (!ctx) {
    if (!window.AudioContext) return;
    ctx = new AudioContext();
    salida = ctx.createGain(); salida.gain.value = 0.55;
    salida.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    soplo = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const d = soplo.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, despertar, { capture: true });

function golpe(t, { tipo, tono, q = 1, fuerza, dura }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = soplo; f.type = tipo; f.frequency.value = tono; f.Q.value = q;
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura);
  s.connect(f).connect(g).connect(salida); s.start(t, Math.random() * 0.02, dura);
}
function cuerpo(t, de, a, fuerza, dura) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + dura);
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura);
  o.connect(g).connect(salida); o.start(t); o.stop(t + dura);
}
const listo = () => !callado && ctx?.state === 'running';

// Un diente de la rueda
export function diente(retraso = 0) {
  navigator.vibrate?.(4);
  if (!listo()) return;
  const t = ctx.currentTime + retraso, v = 0.85 + Math.random() * 0.3;
  golpe(t, { tipo: 'bandpass', tono: 2500 * v, q: 1.4, fuerza: 0.9, dura: 0.022 });
  golpe(t + 0.007, { tipo: 'highpass', tono: 5200 * v, fuerza: 0.25, dura: 0.012 });
  cuerpo(t, 420 * v, 190, 0.22, 0.018);
}
// El tope: la foto queda en su sitio
export function tope() {
  navigator.vibrate?.(14);
  if (!listo()) return;
  const t = ctx.currentTime + 0.01;
  golpe(t, { tipo: 'lowpass', tono: 1100, fuerza: 1, dura: 0.06 });
  cuerpo(t, 170, 70, 0.6, 0.08);
  golpe(t + 0.045, { tipo: 'bandpass', tono: 3400, q: 2, fuerza: 0.6, dura: 0.025 });
}
