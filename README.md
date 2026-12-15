# CVit

Build your CV in the browser, pick a template and download it as a PDF. No sign-up: your data is saved only in your browser.

![CVit home page](docs/screenshots/landing.png)

## Features

- **Editor with live preview.** The form is on the left and the page on the right. The page updates as you type and shows where each page breaks.
- **16 templates.** From the classic Harvard layout to designs with color, a photo or two columns. The content stays the same: switch templates with one click.
- **The PDF matches the preview.** Both are drawn with the same measurements, so what you see is what you download.
- **Real text in the PDF.** It contains text, not an image of the page: you can select, search and copy it, and words are not split at the end of a line. It has not been tested with applicant tracking systems (ATS).
- **Several versions of your CV.** Duplicate your CV, name each version and switch between them. Each one keeps its own content, template and attachments.
- **Attached documents.** Add certificates or other PDFs and they are placed after the CV when you download it.
- **Spanish and English.** The language changes the interface, the section titles and the date format.
- **Optional photo.** Upload it, frame it (move and zoom) and it appears in the templates that support one.
- **Optional references.** Professional or personal, at the end of the CV.
- **Custom color** in the creative templates.
- **Job posting comparison (in testing).** Uses Gemini to see which requirements of a posting the CV covers and to suggest wording improvements. Off by default.
- **Vit, the character.** The logo with eyes, arms and feet. Vit strolls between the sections of the home page (and is dazzled when the pointer lights it up), greets you on an empty CV, works while the PDF is generated and shows the way on the 404 page. It never appears in the CV or the PDF.
- **Light and dark mode.**

## Screenshots

| Editor | Template gallery |
| --- | --- |
| ![Editor with the Harvard template](docs/screenshots/editor.png) | ![Template gallery open](docs/screenshots/editor-templates.png) |

| CV versions | Attached documents |
| --- | --- |
| ![List of saved CV versions](docs/screenshots/editor-versions.png) | ![Attached PDFs, listed after the CV in the preview](docs/screenshots/editor-attachments.png) |

| Template with photo and color, in dark mode | Template carousel on the home page |
| --- | --- |
| ![Wave template in dark mode](docs/screenshots/editor-dark.png) | ![Template carousel](docs/screenshots/landing-templates.png) |

| Job posting comparison (in testing) | Match and recommendations |
| --- | --- |
| ![Panel to paste the posting, with the rules and what is sent](docs/screenshots/analysis-form.png) | ![Requirements covered, partly covered and missing](docs/screenshots/analysis-result.png) |

![Wording suggestion with the current and the proposed text](docs/screenshots/analysis-rewrites.png)

The people, companies and job posting shown are fictional. The comparison screenshots are in Spanish and show a real Gemini response.

## Technologies

| Area | Technology |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) 16 (App Router), [React](https://react.dev) 19, [TypeScript](https://www.typescriptlang.org) |
| Styles | [Tailwind CSS](https://tailwindcss.com) 3, [next-themes](https://github.com/pacocoursey/next-themes) for dark mode |
| Interface | [Radix UI](https://www.radix-ui.com), [Lucide](https://lucide.dev) icons, [Sonner](https://sonner.emilkowal.ski) notifications, [Embla Carousel](https://www.embla-carousel.com) |
| Forms | [React Hook Form](https://react-hook-form.com), [Zod](https://zod.dev) validation |
| Drag and drop | [dnd kit](https://dndkit.com) |
| PDF | [@react-pdf/renderer](https://react-pdf.org) to generate the CV, [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) to append the attachments |
| Photo | [react-easy-crop](https://github.com/ValentinH/react-easy-crop) |
| Storage | `localStorage` and IndexedDB, through [idb](https://github.com/jakearchibald/idb) |
| AI (optional) | [Gemini API](https://ai.google.dev), through `@google/genai` |

The CV and its attachments are turned into a PDF in the browser, not on a server.

## Getting started

You need Node.js and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001). The home page is at `/` and the editor at `/editor`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm run start` | Serves the production build |
| `npm run lint` | Checks the code with ESLint |

## How to use it

1. Open the editor and fill in the sections: contact, summary, experience, education, skills, certifications, languages and, if you want, references.
2. Pick a template with the **Template** button above the preview. Creative templates also show a **Color** button.
3. If you need to send certificates, add them under **Attached documents**.
4. Press **Download PDF**. If a required field is missing, the editor takes you to the section to fix.

Sections and entries can be collapsed, and entries are reordered by dragging. When you delete something, a notice appears with an **Undo** button.

### CV versions

The selector above the sections shows the CV that is open. From there you can create, rename, duplicate, open or delete versions. The PDF is downloaded with the name of the version.

### Attached documents

- Up to 10 MB per file and 25 MB in total for each version.
- They are added in the order of the list, which you can change by dragging.
- Their pages are scaled to the size of the CV pages, without distortion. Landscape pages stay landscape.
- Uncheck **Include when downloading** to get only the CV without losing the documents.
- The preview lists the attachments but does not show their pages.
- Password-protected or damaged PDFs cannot be added.

## Privacy

There are no accounts and no database. Everything is saved in the browser: `localStorage` for the CV you are editing, and IndexedDB for the versions and their attachments. If you clear the browser's site data, you lose them.

The only exception, when it is turned on, is the job posting comparison, which asks for permission before sending anything.

## Local CVs in development

To avoid typing your CV every time you test, save one or more `.json` files in the `data/` folder (for example, one in Spanish and one in English).

With `npm run dev`, a **dev** selector with those files appears in the editor's top bar:

- Choosing one loads it into the form.
- The reload button reads the file from disk again without reloading the page.
- If you edit the file and go back to the tab, the editor detects it and updates.
- The file is only synced with the CV version where it was loaded, so it does not overwrite the others.

The `data/` folder is in `.gitignore` and is only read in development, so your data is not pushed to the repository and does not reach production.

The file format is the one the editor validates. It is defined in [types/cv.ts](types/cv.ts).

## Templates

| Group | Templates |
| --- | --- |
| Classic | Harvard, Elegant, Compact, Executive, Chronological, Minimal, Academic, Classic with photo |
| Creative | Modern, Banner, Technical, Creative, Modern with photo, Two columns, Color sidebar, Wave |

- **Support a photo:** Banner, Creative, Classic with photo, Modern with photo, Two columns, Color sidebar and Wave.
- **Show references:** all except Harvard and Compact.
- **Let you choose the color:** Modern, Banner, Technical, Creative, Color sidebar and Wave.

### Adding a template

Templates are data, not components. The preview and the PDF read the same definition, so a new template looks the same in both.

1. Add its identifier to `TEMPLATE_IDS` in [lib/cv-templates.ts](lib/cv-templates.ts).
2. Define its measurements, typography and colors in `definitions`, in the same file. The usual approach is to start from `harvard` and change only what differs.
3. Give it a name in `templates` inside [lib/i18n.ts](lib/i18n.ts) and a description in `templateNotes` inside [lib/landing-content.ts](lib/landing-content.ts), in Spanish and English.

To let people choose its color, set `colorable: true` and use `ACCENT` or `SOFT` for the colors that should follow the chosen one.

## Job posting comparison

In testing and **off by default**. Turn it on with `AI_ANALYSIS_ENABLED=1`; it needs a [Gemini API](https://aistudio.google.com/apikey) key. Locally, the variables go in `.env.local`; in production, in your hosting provider's environment variables:

```bash
AI_ANALYSIS_ENABLED=1
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-3.5-flash-lite # optional, this is the default
```

- With `GEMINI_SIMULATE=1` in `.env.local`, responses in development are simulated and use no quota. The panel labels them as simulated data. To see the error states, write `simular: limite`, `simular: saturado` or `simular: construccion` in the posting.
- If the model is overloaded, `gemini-3.1-flash-lite` is tried.
- When it is off, the feature does not appear on the site and the route does not call Gemini, even if there is a key.
- The key is only read on the server.
- The posting and the professional text of the CV are sent. The name, contact details, location, photo and references are not.
- The match is calculated by the app, not by the model: requirements covered divided by total requirements, with partly covered ones counting as half. A requirement only counts if its quote exists in the posting and its evidence exists in the CV.
- Wording suggestions that may add facts are discarded: figures, acronyms or names that were not in the original line, words taken from the posting, or too many new words.
- Years of experience are calculated by the app from the dates, without counting overlapping periods twice.
- There is a limit of 5 comparisons every 10 minutes per person and 100 per day, kept in the server's memory.

## Project structure

```
app/
  page.tsx                  Home page
  editor/page.tsx           Editor
  not-found.tsx             404 page
  api/local-cvs/            Reads data/*.json (development only)
  api/analyze/              Compares the CV with a job posting using Gemini
  icon.svg                  Favicon
components/
  cv-editor.tsx             Editor: top bar, navigation and saving
  cv-form.tsx               Form sections and fields
  version-switcher.tsx      List of CV versions
  attachments-section.tsx   Attached PDFs
  cv-preview.tsx            HTML page, pagination, template and color pickers
  cv-document.tsx           The same page as a PDF
  analysis-panel.tsx        Job posting comparison panel
  photo-cropper.tsx         Photo framing
  vit.tsx                   Draws Vit, the character
  vit-walk.tsx              Vit strolling through the home page
  pointer-spotlight.tsx     Light that follows the pointer on the home page
  landing.tsx               Home page
  landing-parts.tsx         Hero, carousel and figures of the home page
  ui/                       Base components: buttons, fields, tooltip
lib/
  cv-templates.ts           Template catalog
  cv-storage.ts             The CV being edited, in localStorage
  cv-library.ts             Versions and attachments, in IndexedDB
  use-cv-library.ts         State of the versions in the editor
  pdf-attachments.ts        Reads and appends the attached PDFs
  cv-format.ts              Dates, contact details and section titles of the CV
  ai-switch.ts              Switch for the AI comparison
  cv-analysis.ts            Rules and checks of the job posting comparison
  analysis-simulator.ts     Simulated responses for development
  i18n.ts                   Interface texts in Spanish and English
  landing-content.ts        Home page texts and sample CV
  brand.ts                  Product name
  vit.ts                    Vit's gestures and movement
types/cv.ts                 CV schema and validation
```

`lib/cv-library.ts` is the only file that knows where versions and attachments are stored, so moving them to a server later would start there.

## Author

Thiago Lopez

- Website: [thiago-lopez.vercel.app](https://thiago-lopez.vercel.app)
- GitHub: [@10075016-22](https://github.com/10075016-22)

Powered by Aria.
