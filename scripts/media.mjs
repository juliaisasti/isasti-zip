// Lee Letterboxd, Goodreads y la playlist de Spotify de sitio.json, y lo guarda en src/data/media.json,
// con las portadas en public/portadas. Si una web falla, se conserva lo que ya había.
import { readFile, writeFile } from 'node:fs/promises';
const raiz = new URL('../', import.meta.url);
const leer = async r => JSON.parse(await readFile(new URL(r, raiz), 'utf8'));
const sitio = await leer('src/data/sitio.json'), antes = await leer('src/data/media.json');
const limpio = s => s?.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim() ?? '';
const campo = (x, t) => limpio(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);
const pedir = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${r.status} en ${new URL(u).host}`); return r; };
const items = async u => (await (await pedir(u)).text()).split('<item>').slice(1);

const fuentes = {
  // Título y portada de la playlist elegida a mano ("playlist" en sitio.json)
  async spotify() {
    if (!sitio.playlist) return [];
    const p = await (await pedir('https://open.spotify.com/oembed?url=' + encodeURIComponent(sitio.playlist))).json();
    return [{ titulo: p.title, detalle: '', nota: 0, enlace: sitio.playlist, portada: p.thumbnail_url }];
  },
  async letterboxd() {
    return (await items(`https://letterboxd.com/${sitio.letterboxd}/rss/`)).filter(x => campo(x, 'letterboxd:watchedDate')).slice(0, 8).map(x => ({
      fecha: campo(x, 'letterboxd:watchedDate'), titulo: campo(x, 'letterboxd:filmTitle'), detalle: campo(x, 'letterboxd:filmYear'),
      nota: +campo(x, 'letterboxd:memberRating') || 0, enlace: campo(x, 'link'), portada: x.match(/<img src="([^"]+)"/)?.[1] }));
  },
  // Goodreads retiró los RSS en 2026: se lee el widget público que ofrece para poner en webs.
  async goodreads() {
    const estante = async (nombre, estado, n) => {
      const q = new URLSearchParams({ shelf: nombre, sort: nombre === 'read' ? 'date_read' : 'date_updated', order: 'd', num_books: n, show_author: 1, show_cover: 1, show_rating: 1, show_title: 1, widget_id: Date.now() });
      const html = (await (await pedir(`https://www.goodreads.com/review/custom_widget/${sitio.goodreads}?${q}`)).text()).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1');
      return html.split('gr_custom_each_container').slice(1).map(x => ({
        estado, titulo: limpio(x.match(/gr_custom_title[^>]*>\s*<a[^>]*>([^<]+)/)?.[1]), detalle: limpio(x.match(/gr_custom_author[^>]*>\s*by\s*<a[^>]*>([^<]+)/)?.[1]),
        nota: (x.match(/star_active/g) ?? []).length, enlace: x.match(/href="(https:[^"?]+\/review\/show\/\d+)/)?.[1] ?? '', portada: x.match(/<img[^>]*src="([^"]+books[^"]+)"/)?.[1]?.replace(/\._[^.]+_\./, '._SY475_.') })).filter(m => m.titulo);
    };
    return [...await estante('currently-reading', 'leyendo', 3), ...await estante('read', 'leído', 5)];
  },
};
let todo = [];
for (const [fuente, f] of Object.entries(fuentes)) {
  try {
    const lista = [];
    for (const [i, m] of (await f()).entries()) {
      let portada = '';
      if (m.portada) try { portada = `portadas/${fuente}-${i}.jpg`; await writeFile(new URL('public/' + portada, raiz), Buffer.from(await (await pedir(m.portada)).arrayBuffer())); } catch { portada = ''; }
      lista.push({ fuente, ...m, portada });
    }
    todo.push(...lista); console.log(`${fuente}: ${lista.length}`);
  } catch (e) { console.warn(`${fuente}: no disponible (${e.cause?.code ?? e.message}); se conserva lo anterior`); todo.push(...antes.filter(m => m.fuente === fuente)); }
}
await writeFile(new URL('src/data/media.json', raiz), JSON.stringify(todo, null, 2) + '\n');
