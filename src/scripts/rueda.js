// Girar la rueda pasa las pantallas como fotos de un carrete: cada diente suena y empuja la pantalla un poco.
// Como en una cámara, al completar una foto la rueda hace tope: hay que soltar para pasar la siguiente.
import { diente, tope, alternar, conRuido } from './ruido.js';

const DIENTES = 10;        // dientes por pantalla
const HUECO = 40;          // franja negra entre fotos, en píxeles
const GRADOS = 12, RADIO = 130;

const rollo = document.querySelector('#rollo'), pantallas = [...rollo.children];
const rueda = document.querySelector('.rueda'), disco = rueda.querySelector('.disco'), svg = disco.querySelector('svg');
const destino = rueda.querySelector('.destino'), botonRuido = rueda.querySelector('.ruido');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const total = pantallas.length, vuelta = n => (n + total) % total;
const nombre = n => pantallas[n].dataset.nombre;

let actual = Math.max(0, pantallas.findIndex(p => p.dataset.seccion === location.hash.slice(1)));
let pos = 0, vista = 0;    // dientes girados (con signo) y lo que se ve, que lo persigue
let giro = 0;              // ángulo acumulado del dibujo
let vecina = null, dedo = null, ocupada = false, antes = 0, bucle = 0;

const rayas = Array.from({ length: 180 / GRADOS + 1 }, () => {
  const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  l.setAttribute('y1', 5); l.setAttribute('y2', 39); svg.append(l); return l;
});
function dibujar(dientes) {
  const resto = (((giro - dientes) * GRADOS) % GRADOS + GRADOS) % GRADOS;
  rayas.forEach((l, i) => {
    const a = (i * GRADOS + resto - 90) * Math.PI / 180, x = 130 + RADIO * Math.sin(a), c = Math.max(0, Math.cos(a));
    l.setAttribute('x1', x); l.setAttribute('x2', x);
    l.style.strokeWidth = 0.6 + 5 * c; l.style.opacity = Math.abs(a) > Math.PI / 2 ? 0 : 1;
  });
}

function mostrar(n) {
  actual = n; vecina = null;
  pantallas.forEach((p, i) => { p.inert = i !== n; p.classList.toggle('activa', i === n); p.classList.remove('vecina'); p.style.transform = p.style.top = ''; });
  destino.textContent = `gira → ${nombre(vuelta(n + 1))}`;
  disco.setAttribute('aria-label', `Pasar a ${nombre(vuelta(n + 1))}`);
  document.title = n ? `${nombre(n)} | isasti.zip` : 'isasti.zip';
}

// La pantalla avanza a tirones: casi quieta entre dientes, y salta en cada uno.
const tiron = v => { const n = Math.trunc(v), f = v - n; return n + Math.sign(f) * Math.abs(f) ** 3; };

function pintar(t) {
  const dt = Math.min(50, t - antes); antes = t;
  const meta = tiron(pos);
  vista += (meta - vista) * (1 - Math.exp(-dt / 28));
  if (Math.abs(meta - vista) < 0.004) vista = meta;
  dibujar(pos);
  const lado = Math.sign(vista || pos), n = lado ? vuelta(actual + lado) : null;
  if (n !== vecina) {
    if (vecina !== null) { pantallas[vecina].classList.remove('vecina'); pantallas[vecina].style.transform = ''; }
    vecina = n;
    if (n !== null) { pantallas[n].classList.add('vecina'); pantallas[n].style.top = scrollY + 'px'; }
  }
  const ancho = document.documentElement.clientWidth + HUECO, x = -vista / DIENTES * ancho;
  pantallas[actual].style.transform = vista ? `translateX(${x}px)` : '';
  if (vecina !== null) pantallas[vecina].style.transform = `translateX(${x + lado * ancho}px)`;
  bucle = pos || vista ? requestAnimationFrame(pintar) : 0;
}
const mover = () => { if (!bucle) { antes = performance.now(); bucle = requestAnimationFrame(pintar); } };

function girar(v) {
  v = Math.max(-DIENTES, Math.min(DIENTES, v));
  const pasados = Math.abs(Math.trunc(v) - Math.trunc(pos));
  for (let i = 0; i < pasados; i++) diente(i * 0.014);
  pos = v; mover();
}

// Llega al tope: la pantalla vecina pasa a ser la actual.
function encajar(apuntar = true) {
  const lado = Math.sign(pos), n = vuelta(actual + lado);
  tope();
  cancelAnimationFrame(bucle); bucle = 0;
  const conFoco = pantallas[actual].contains(document.activeElement);
  giro -= pos; pos = vista = 0;
  mostrar(n); dibujar(0);
  document.documentElement.scrollTop = 0;
  if (conFoco) pantallas[n].querySelector('[aria-current]').focus({ preventScroll: true });
  if (apuntar) try { history.pushState(null, '', '#' + pantallas[n].dataset.seccion); } catch {}
}

const cuadro = () => new Promise(requestAnimationFrame);
// Gira sola, a golpes de pulgar: "rrrk, rrrk".
async function hasta(meta, prisa = 1) {
  while (pos !== meta) {
    const de = pos, falta = meta - pos, a = Math.abs(falta) > 6 ? de + falta / 2 : meta;
    const dura = Math.abs(a - de) * 52 / prisa, t0 = performance.now();
    for (let k = 0; k < 1;) { k = Math.min(1, (await cuadro() - t0) / dura); k = Math.max(0, k); girar(de + (a - de) * (1 - (1 - k) ** 1.7)); }
    if (a !== meta) await new Promise(r => setTimeout(r, 70 / prisa));
    pos = a;
  }
}
async function completar(lado, prisa, apuntar) {
  if (quieto.matches) pos = lado * DIENTES;
  else { await hasta(lado * DIENTES, prisa); while (Math.abs(vista) < DIENTES - 0.15) await cuadro(); }
  encajar(apuntar);
}
async function ir(n, apuntar = true) {
  if (ocupada || dedo || n === actual) return;
  ocupada = true;
  let pasos = vuelta(n - actual); if (pasos > total / 2) pasos -= total;
  const cuantos = Math.abs(pasos);
  for (let i = 0; i < cuantos; i++) await completar(Math.sign(pasos), cuantos > 1 ? 1.5 : 1, apuntar && i === cuantos - 1);
  ocupada = false;
}

// Dedo o ratón
disco.addEventListener('pointerdown', e => {
  e.stopPropagation();
  if (e.button || ocupada || dedo) return;
  disco.setPointerCapture(e.pointerId);
  dedo = { id: e.pointerId, x: e.clientX, paso: disco.offsetWidth / 260 * RADIO * GRADOS * Math.PI / 180, movido: false, tope: false };
});
disco.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
disco.addEventListener('pointermove', e => {
  if (e.pointerId !== dedo?.id || dedo.tope) return;
  const d = (dedo.x - e.clientX) / dedo.paso;
  if (Math.abs(d) > 0.2) dedo.movido = true;
  if (!dedo.movido) return;
  girar(d);
  if (Math.abs(pos) === DIENTES) { dedo.tope = true; encajar(); }
});
let arrastrada = false;
async function soltar(e) {
  if (e.pointerId !== dedo?.id) return;
  const { tope: hecho, movido } = dedo;
  arrastrada = movido; setTimeout(() => arrastrada = false); dedo = null;
  if (hecho || !movido) return;
  ocupada = true;
  if (Math.abs(pos) >= 3) await completar(Math.sign(pos)); else { await hasta(0, 1.5); }
  ocupada = false;
}
disco.addEventListener('pointerup', soltar);
disco.addEventListener('pointercancel', soltar);

// Un toque sin arrastrar, Intro o las flechas también la giran
disco.addEventListener('click', () => { if (!arrastrada) ir(vuelta(actual + 1)); });
disco.addEventListener('keydown', e => {
  const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (lado) { e.preventDefault(); ir(vuelta(actual + lado)); }
});

// El menú usa la misma rueda
rollo.addEventListener('click', e => {
  const enlace = e.target.closest('nav a'); if (!enlace) return;
  e.preventDefault(); ir(pantallas.findIndex(p => '#' + p.dataset.seccion === enlace.hash));
});
addEventListener('popstate', () => ir(Math.max(0, pantallas.findIndex(p => p.dataset.seccion === location.hash.slice(1))), false));

const rotulo = si => { botonRuido.textContent = si ? 'con ruido' : 'sin ruido'; botonRuido.setAttribute('aria-pressed', si); };
botonRuido.addEventListener('click', () => rotulo(alternar()));

rotulo(conRuido()); mostrar(actual); dibujar(0);
