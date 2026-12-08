# GEMEV — sitio web

Primera versión estática inspirada en las capturas proporcionadas de Airo Builder.

## Archivos

- `index.html` — estructura y contenido.
- `style.css` — diseño visual y responsive.
- `events.js` — lista centralizada de eventos del calendario.
- `script.js` — menú móvil, calendario interactivo, tarjetas de eventos y formulario de contacto.
- `CNAME` — dominio personalizado (`gemev.co`) para GitHub Pages.
- `assets/gemev-logo.png` — logo de GEMEV.

## Cómo agregar o editar eventos

Edita el arreglo `window.GEMEV_EVENTS` en `events.js`. El calendario calcula automáticamente el día de la semana, el mes y las marcas en cada fecha (sin tocar `index.html`):

```js
{
  date: "2026-12-18",
  title: "Encuentro de fin de año GEMEV",
  badge: "ABIERTO AL PÚBLICO",
  time: "5:00 p. m. · hora de Bogotá",
  location: "Bogotá · lugar por confirmar",
  modality: "Presencial",
  description: "Espacio abierto para conectar con actores del ecosistema de electromovilidad.",
  ctaLabel: "Inscribirse",
  ctaUrl: "#contacto" // o un enlace externo https://...
}
```

Solo `date` (`YYYY-MM-DD`) y `title` son obligatorios; también puedes usar `endDate` (`YYYY-MM-DD`) para eventos de varios días.

## Próximos pasos

1. Sustituir `assets/gemev-logo.png` por el archivo original del logo en alta resolución.
2. Ajustar textos reales, cifras, sectores y datos de contacto.
3. Añadir logos reales de empresas afiliadas.
4. Añadir imágenes/eventos cuando estén disponibles.
5. Publicar en GitHub Pages y conectar `gemev.co` mediante DNS de GoDaddy.


## Versión 2

Se refinó la jerarquía visual, el ritmo vertical, las transiciones entre secciones,
el comportamiento de las tarjetas y la adaptación móvil para acercar el resultado
al lenguaje visual de las referencias proporcionadas.
