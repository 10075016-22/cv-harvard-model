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
- **Color configurable** en las plantillas creativas.
- **Privado.** No hay cuentas ni base de datos: el CV se guarda en el `localStorage` del navegador.
- **Modo claro y oscuro.**

## Capturas

| Editor | Galería de plantillas |
| --- | --- |
| ![Editor con la plantilla Harvard](docs/screenshots/editor.png) | ![Galería de plantillas abierta](docs/screenshots/editor-templates.png) |

| Plantilla con foto y color, en modo oscuro | Carrusel de plantillas en la página de inicio |
| --- | --- |
| ![Plantilla Onda en modo oscuro](docs/screenshots/editor-dark.png) | ![Carrusel de plantillas](docs/screenshots/landing-templates.png) |

Las capturas usan una persona ficticia.

## Plantillas

| Grupo | Plantillas |
| --- | --- |
| Clásicas | Harvard, Elegante, Compacta, Ejecutiva, Cronológica, Minimalista, Académica, Clásica con foto |
| Creativas | Moderna, Franja, Técnica, Creativa, Moderna con foto, Dos columnas, Lateral de color, Onda |

- **Admiten foto:** Franja, Creativa, Clásica con foto, Moderna con foto, Dos columnas, Lateral de color y Onda.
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

1. Entra al editor y completa las secciones: contacto, perfil, experiencia, educación, habilidades, certificaciones e idiomas.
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

## Estructura

```
app/
  page.tsx              Página de inicio
  editor/page.tsx       Editor
  api/local-cvs/        Lee data/*.json (solo en desarrollo)
  icon.svg              Favicon
components/
  cv-editor.tsx         Editor: barra superior, navegación y guardado
  cv-form.tsx           Secciones y campos del formulario
  cv-preview.tsx        Hoja en HTML, paginación y selectores de plantilla y color
  cv-document.tsx       La misma hoja en PDF
  photo-cropper.tsx     Encuadre de la foto
  landing.tsx           Página de inicio
  landing-parts.tsx     Portada, carrusel y cifras de la página de inicio
lib/
  cv-templates.ts       Catálogo de plantillas
  cv-format.ts          Fechas, contacto y títulos de sección del CV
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
