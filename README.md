# isasti.zip

La web personal de Julia, hecha con [Astro](https://astro.build).

## Qué tocar

- **Entradas del blog:** un archivo `.md` por entrada en `src/content/blog/`.
- **Playlist, set de SoundCloud y usuarios:** `src/data/sitio.json`.
- **Colores y letras:** `src/styles/global.css`.
- **Objetos que se arrastran:** imágenes en `public/objetos/`, posiciones en `src/components/Collage.astro`.

Cada cambio en `main` publica la web sola. Además se reconstruye una vez al día para traer pelis y libros nuevos.
Si nadie toca el repositorio en 60 días, GitHub pausa esa actualización diaria: se reactiva en la pestaña Actions.

- **Ruido de la rueda:** `src/sonidos/carrete.wav`, cortado de una grabación de kai_audio.
- **Orden de las secciones:** `src/data/secciones.js`.

## Verla en tu ordenador

Con [Node](https://nodejs.org) instalado: `npm install` y después `npm run dev`.
