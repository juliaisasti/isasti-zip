// Los objetos se arrastran por toda la página. Solo se agarran por la parte dibujada, no por la transparente.
// Doble clic: el objeto vuelve a su sitio. Las posiciones se recuerdan en el navegador de quien visita.
const caja = document.querySelector('#objetos');
let objetos = [...caja.children], sitio = {}, agarrado = null, frenar = false;
try { sitio = JSON.parse(localStorage.getItem('objetos2')) ?? {}; } catch {}
const guardar = () => { try { localStorage.setItem('objetos2', JSON.stringify(sitio)); } catch {} };
const poner = (o, x, y) => { o.style.setProperty('--dx', x + 'px'); o.style.setProperty('--dy', y + 'px'); };
const mapas = new Map();
for (const o of objetos) {
  const s = sitio[o.dataset.n];
  if (s) poner(o, Math.min(s[0], innerWidth - o.getBoundingClientRect().right + 40), s[1]);
  const mapa = () => { try { const c = document.createElement('canvas'); c.width = c.height = 100; const g = c.getContext('2d', { willReadFrequently: true });
    const e = Math.max(o.offsetWidth / o.naturalWidth, o.offsetHeight / o.naturalHeight), w = o.naturalWidth * e / o.offsetWidth * 100, h = o.naturalHeight * e / o.offsetHeight * 100;
    g.drawImage(o, (100 - w) / 2, (100 - h) / 2, w, h); mapas.set(o, g.getImageData(0, 0, 100, 100).data); } catch {} };
  o.complete && o.naturalWidth ? mapa() : o.addEventListener('load', mapa);
}
function tocado(x, y) {
  if (caja.closest('[inert]')) return; // solo en la pantalla de inicio
  return objetos.findLast(o => { const r = o.getBoundingClientRect(); let i = Math.floor((x - r.left) / r.width * 100), j = Math.floor((y - r.top) / r.height * 100);
    if (i < 0 || j < 0 || i > 99 || j > 99) return false; if ('volteado' in o.dataset) j = 99 - j;
    const m = mapas.get(o); return !m || [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => m[((Math.min(99, Math.max(0, j + b))) * 100 + Math.min(99, Math.max(0, i + a))) * 4 + 3] > 40); });
}
const actual = o => [parseFloat(o.style.getPropertyValue('--dx')) || 0, parseFloat(o.style.getPropertyValue('--dy')) || 0];
addEventListener('pointerdown', e => { if (e.button) return; const o = tocado(e.clientX, e.clientY); if (!o) return; e.preventDefault();
  const [x, y] = actual(o); agarrado = { o, x: x - e.pageX, y: y - e.pageY, id: e.pointerId }; frenar = true;
  objetos = objetos.filter(p => p !== o).concat(o); objetos.forEach((p, i) => p.style.zIndex = i); document.documentElement.style.cursor = 'grabbing'; });
addEventListener('pointermove', e => { if (agarrado) { if (e.pointerId === agarrado.id) poner(agarrado.o, agarrado.x + e.pageX, agarrado.y + e.pageY); }
  else if (e.pointerType === 'mouse') { document.documentElement.style.cursor = tocado(e.clientX, e.clientY) ? 'grab' : ''; } });
const soltar = () => { if (!agarrado) return; sitio[agarrado.o.dataset.n] = actual(agarrado.o); guardar(); agarrado = null; document.documentElement.style.cursor = ''; setTimeout(() => frenar = false); };
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
addEventListener('touchstart', e => { const t = e.touches[0]; if (tocado(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
addEventListener('click', e => { if (frenar) { e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('dblclick', e => { const o = tocado(e.clientX, e.clientY); if (o) { poner(o, 0, 0); delete sitio[o.dataset.n]; guardar(); } });
