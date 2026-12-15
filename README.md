# CVit

Crea tu hoja de vida en el navegador, elige una plantilla y descárgala en PDF. Sin registro: los datos se guardan solo en tu navegador.

![Página de inicio de CVit](docs/screenshots/landing.png)

## Qué hace

- **Editor con vista previa en vivo.** El formulario va a la izquierda y la hoja a la derecha; la hoja se actualiza mientras escribes y marca dónde corta cada página.
- **16 plantillas.** Desde la clásica de Harvard hasta diseños con color, con foto o a dos columnas. El contenido es el mismo: cambias de plantilla con un clic.
- **PDF igual a la vista previa.** Las dos se dibujan con las mismas medidas, así que lo que ves es lo que descargas.
- **PDF con texto real.** El PDF lleva texto, no una imagen de la hoja: se puede seleccionar, buscar y copiar, y las palabras no se parten al final de la línea. No se ha probado con programas de selección de personal (ATS).
- **Español e inglés.** El idioma cambia la interfaz, los títulos de sección y el formato de las fechas.
- **Foto opcional.** Se sube, se encuadra (mover y acercar) y aparece en las plantillas que la admiten.
- **Referencias opcionales.** Laborales o personales, al final de la hoja.
- **Color configurable** en las plantillas creativas.
- **Privado.** No hay cuentas ni base de datos: el CV se guarda en el `localStorage` del navegador. La única excepción, si se enciende, es la comparación con una vacante, que pide permiso antes de enviar nada.
- **Comparación con una vacante (en pruebas).** Usa Gemini para ver qué requisitos de una oferta cubre el CV y proponer mejoras de redacción.
- **Modo claro y oscuro.**

## Capturas

| Editor | Galería de plantillas |
| --- | --- |
| ![Editor con la plantilla Harvard](docs/screenshots/editor.png) | ![Galería de plantillas abierta](docs/screenshots/editor-templates.png) |

| Plantilla con foto y color, en modo oscuro | Carrusel de plantillas en la página de inicio |
| --- | --- |
| ![Plantilla Onda en modo oscuro](docs/screenshots/editor-dark.png) | ![Carrusel de plantillas](docs/screenshots/landing-templates.png) |

| Comparación con una vacante (en pruebas) | Compatibilidad y recomendaciones |
| --- | --- |
| ![Panel para pegar la vacante, con las reglas y lo que se envía](docs/screenshots/analysis-form.png) | ![Requisitos cubiertos, en parte y ausentes](docs/screenshots/analysis-result.png) |

![Propuesta de redacción con el texto actual y el sugerido](docs/screenshots/analysis-rewrites.png)

Las capturas usan una persona y una vacante ficticias. El análisis que se ve es una respuesta real de Gemini.

## Plantillas

| Grupo | Plantillas |
| --- | --- |
| Clásicas | Harvard, Elegante, Compacta, Ejecutiva, Cronológica, Minimalista, Académica, Clásica con foto |
| Creativas | Moderna, Franja, Técnica, Creativa, Moderna con foto, Dos columnas, Lateral de color, Onda |

- **Admiten foto:** Franja, Creativa, Clásica con foto, Moderna con foto, Dos columnas, Lateral de color y Onda.
- **Muestran referencias:** todas menos Harvard y Compacta.
- **Permiten elegir color:** Moderna, Franja, Técnica, Creativa, Lateral de color y Onda.

## Empezar

Necesitas Node.js y npm.

```bash
npm install
npm run dev
```

Abre [http://localhost:3001](http://localhost:3001). La página de inicio está en `/` y el editor en `/editor`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 3001 |
| `npm run build` | Compila para producción |
| `npm run start` | Sirve la compilación de producción |
| `npm run lint` | Revisa el código con ESLint |

## Cómo se usa

1. Entra al editor y completa las secciones: contacto, perfil, experiencia, educación, habilidades, certificaciones, idiomas y, si quieres, referencias.
2. Elige plantilla con el botón **Plantilla** que hay sobre la vista previa. En las creativas aparece además el botón **Color**.
3. Pulsa **Descargar PDF**. Si falta algún dato obligatorio, el editor te lleva a la sección que hay que corregir.

Las secciones y las entradas se pliegan, y las entradas se reordenan arrastrándolas. Al eliminar algo aparece un aviso con **Deshacer**.

## CVs locales en desarrollo

Para no escribir tu CV cada vez que pruebas, guarda uno o varios archivos `.json` en la carpeta `data/` (por ejemplo, uno en español y otro en inglés).

Con `npm run dev` aparece en la barra superior del editor un selector **dev** con esos archivos:

- Al elegir uno, se carga en el formulario.
- El botón de recargar vuelve a leer el archivo del disco sin recargar la página.
- Si editas el archivo y vuelves a la pestaña, el editor lo detecta y se actualiza solo.

La carpeta `data/` está en `.gitignore` y solo se lee en desarrollo, así que tus datos no se suben al repositorio ni llegan a producción.

El formato del archivo es el mismo que valida el editor. Está definido en [types/cv.ts](types/cv.ts).

## Comparación con una vacante

Función en pruebas y **apagada por defecto**. Se enciende con `AI_ANALYSIS_ENABLED=1` y necesita una key de la [API de Gemini](https://aistudio.google.com/apikey). En local van en `.env.local`; en producción, en las variables de entorno del alojamiento:

```bash
AI_ANALYSIS_ENABLED=1
GEMINI_API_KEY=tu_key
GEMINI_MODEL=gemini-3.5-flash-lite # opcional, este es el de por defecto
```

- Con `GEMINI_SIMULATE=1` en `.env.local`, en desarrollo las respuestas son simuladas y no gastan cuota. El panel las marca como "Datos simulados". Para ver los errores, escribe en la oferta `simular: limite`, `simular: saturado` o `simular: construccion`.
- Si el modelo está saturado, se prueba con `gemini-3.1-flash-lite`.
- Apagada, la función no aparece en la web y la ruta no llama a Gemini aunque haya una key.
- La key solo se lee en el servidor.
- Se envían la oferta y el texto profesional del CV. No se envían nombre, contacto, ubicación, foto ni referencias.
- La compatibilidad la calcula la app, no el modelo: requisitos cubiertos entre requisitos totales, y los cubiertos en parte cuentan la mitad. Un requisito solo cuenta si su cita existe en la oferta y la prueba existe en el CV.
- Se descartan las propuestas de redacción que pueden añadir datos: cifras, siglas o nombres que no estaban en la línea original, palabras tomadas de la oferta o demasiadas palabras nuevas.
- Los años de experiencia los calcula la app con las fechas, sin contar dos veces los periodos que se solapan.
- Hay un tope de 5 análisis cada 10 minutos por persona y 100 al día, en la memoria del servidor.

## Estructura

```
app/
  page.tsx              Página de inicio
  editor/page.tsx       Editor
  api/local-cvs/        Lee data/*.json (solo en desarrollo)
  api/analyze/          Compara el CV con una vacante usando Gemini
  icon.svg              Favicon
components/
  cv-editor.tsx         Editor: barra superior, navegación y guardado
  cv-form.tsx           Secciones y campos del formulario
  cv-preview.tsx        Hoja en HTML, paginación y selectores de plantilla y color
  cv-document.tsx       La misma hoja en PDF
  analysis-panel.tsx    Panel de comparación con una vacante
  photo-cropper.tsx     Encuadre de la foto
  landing.tsx           Página de inicio
  landing-parts.tsx     Portada, carrusel y cifras de la página de inicio
lib/
  cv-templates.ts       Catálogo de plantillas
  cv-format.ts          Fechas, contacto y títulos de sección del CV
  ai-switch.ts          Interruptor del análisis con IA
  cv-analysis.ts        Reglas y comprobaciones de la comparación con una vacante
  analysis-simulator.ts Respuestas simuladas para desarrollo
  i18n.ts               Textos de la interfaz en español e inglés
  landing-content.ts    Textos y CV de ejemplo de la página de inicio
  brand.ts              Nombre del producto
types/cv.ts             Esquema del CV y validación
```

## Añadir una plantilla

Las plantillas son datos, no componentes. La vista previa y el PDF leen la misma definición, así que una plantilla nueva sale igual en los dos.

1. Añade su identificador a `TEMPLATE_IDS` en [lib/cv-templates.ts](lib/cv-templates.ts).
2. Define sus medidas, tipografía y colores en `definitions`, en el mismo archivo. Lo habitual es partir de `harvard` y cambiar solo lo que difiere.
3. Ponle nombre en `templates` dentro de [lib/i18n.ts](lib/i18n.ts) y una descripción en `templateNotes` dentro de [lib/landing-content.ts](lib/landing-content.ts), en español e inglés.

Para que permita elegir color, marca `colorable: true` y usa `ACCENT` o `SOFT` en los colores que deban seguir al color elegido.

## Hecho con

- [Next.js](https://nextjs.org) 16 y React 19
- [Tailwind CSS](https://tailwindcss.com)
- [@react-pdf/renderer](https://react-pdf.org) para generar el PDF en el navegador
- [React Hook Form](https://react-hook-form.com) y [Zod](https://zod.dev) para el formulario y su validación
- [dnd kit](https://dndkit.com), [Sonner](https://sonner.emilkowal.ski), [Embla Carousel](https://www.embla-carousel.com), [react-easy-crop](https://github.com/ValentinH/react-easy-crop) y [next-themes](https://github.com/pacocoursey/next-themes)

## Autor

Thiago Lopez

- Sitio: [thiago-lopez.vercel.app](https://thiago-lopez.vercel.app)
- GitHub: [@10075016-22](https://github.com/10075016-22)

Powered by Aria.
