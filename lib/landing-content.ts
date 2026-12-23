import type { CVData, CVLocale } from "@/types/cv"

// Textos de la página de inicio. Todo lo que se afirma aquí es algo que la app hace hoy.
const es = {
  navHow: "Cómo funciona",
  navFeatures: "Características",
  navTemplates: "Plantillas",
  cta: "Crear mi CV",
  badge: "Gratis · Sin registro · Código en GitHub",
  heroTitle: "Tu hoja de vida,",
  heroTitleAccent: "lista para enviar",
  heroText:
    "Escribe tu experiencia, elige una plantilla y mira cómo queda mientras la completas. Descárgala en PDF cuando esté lista.",
  ctaPrimary: "Crear mi CV gratis",
  ctaSecondary: "Ver en GitHub",
  heroNote: "No necesitas cuenta. Tu CV se guarda en tu navegador.",
  featuresTitle: "Qué incluye",
  featuresText: "Lo que hace la aplicación hoy.",
  features: [
    { title: "Más de diez plantillas", text: "Desde la clásica de Harvard hasta diseños con color, con foto o a dos columnas. El contenido es el mismo: cambias de plantilla con un clic." },
    { title: "Vista previa en vivo", text: "La hoja se actualiza mientras escribes y te muestra cuántas páginas ocupa y dónde corta cada una." },
    { title: "PDF con texto real", text: "El PDF lleva texto, no una imagen de la hoja: se puede seleccionar, buscar y copiar. Las palabras no se parten al final de la línea." },
    { title: "Tus datos son tuyos", text: "Todo se guarda en tu navegador. No hay cuentas, ni servidores que almacenen tu información." },
    { title: "Español e inglés", text: "Cambia el idioma con un clic: la interfaz, los títulos de sección y las fechas se adaptan." },
    { title: "Edición cómoda", text: "Secciones plegables, entradas que se reordenan arrastrando, deshacer al eliminar y modo noche." },
  ],
  templatesTitle: "Elige tu plantilla",
  templatesText: "Más de diez diseños para el mismo contenido, algunos con foto. Cámbiala cuando quieras desde el editor y descarga el PDF con la que elijas.",
  useTemplate: "Usar esta plantilla",
  previous: "Plantilla anterior",
  next: "Plantilla siguiente",
  pause: "Pausar el cambio de plantilla",
  play: "Reanudar el cambio de plantilla",
  chips: { templates: "Plantillas con color", photo: "Con o sin foto", languages: "Español e inglés", pdf: "PDF listo para enviar" },
  stats: ["plantillas", "idiomas", "pasos para tener tu PDF", "cuentas que crear"],
  templateNotes: {
    harvard: "La clásica: serif, centrada y en negro.",
    modern: "Sans serif con azul en nombre y títulos.",
    elegant: "Nombre en mayúsculas espaciadas y títulos centrados.",
    compact: "Letra y márgenes menores para que quepa más.",
    executive: "Contacto a la derecha y títulos sobre franja gris.",
    banner: "Franja azul oscuro con el nombre en blanco.",
    timeline: "Fechas y lugar en una columna a la izquierda.",
    minimal: "Sin líneas, con mucho aire y títulos en gris.",
    technical: "Monoespaciada, con una barra verde en los títulos.",
    academic: "Serif a la izquierda; el título o cargo va primero.",
    creative: "Verde azulado, con barra junto a cada título.",
    classicPhoto: "Serif clásica con tu foto junto al nombre.",
    modernPhoto: "Foto redonda centrada sobre el nombre.",
    sidebar: "Lateral con foto, perfil, idiomas y habilidades.",
    colorSidebar: "Lateral con fondo de color y títulos grandes.",
    wave: "Lateral ondulada con foto, contacto y \"Sobre mí\".",
  },

  continueCta: "Continuar mi CV",
  navFaq: "Preguntas",

  demoTitle: "Pruébalo aquí mismo",
  demoText: "Escribe tu nombre y tu cargo, cambia de plantilla y de color, y mira cómo queda la hoja.",
  demoNoColor: "Esta plantilla va siempre en su color. Prueba Moderna, Onda, Franja o Creativa para cambiarlo.",
  demoCta: "Seguir en el editor",
  demoLive: "En vivo",

  guideTitle: "Elige por estilo",
  guideText: "Las plantillas agrupadas por lo que cambia de una a otra.",
  guide: [
    { title: "Sobrias, en una columna", text: "Tipografía serif, sin color y todo el contenido en una sola columna." },
    { title: "Con color", text: "El nombre, los títulos y las líneas llevan un color que puedes cambiar." },
    { title: "Con foto", text: "Muestran la foto que subas, junto al nombre o sobre él." },
    { title: "A dos columnas", text: "Una columna lateral con el perfil y los idiomas, y la experiencia en la principal." },
    { title: "Otra distribución", text: "Fechas en una columna a la izquierda, contacto a la derecha del nombre, o letra y márgenes menores para que quepa más." },
  ],

  atsTitle: "El PDF lleva texto, no una imagen",
  atsText: "Lo que descargas se puede seleccionar, buscar y copiar. A la derecha está el texto de la hoja de la izquierda, en el orden en que queda en el PDF.",
  atsSheet: "La hoja",
  atsPlain: "El texto que contiene",
  atsPoints: [
    "El PDF lleva texto real, no una imagen de la hoja.",
    "Los títulos de sección son nombres comunes: Experiencia laboral, Educación, Habilidades.",
    "Las palabras no se parten al final de la línea.",
  ],
  atsNote: "No hemos probado estos PDF con programas de selección de personal, así que no afirmamos cómo los leerá cada uno.",

  tipsTitle: "Tres recomendaciones de la guía de CV de Harvard",
  tipsText: "Salen de la guía para redactar el currículum del centro de carreras de Harvard. Son recomendaciones de esa guía, no resultados de un estudio; los ejemplos son nuestros, para ilustrarlas.",
  tipsSourceLabel: "Fuente",
  tipsSource: "Harvard College Guide to Creating a Strong Resume, Mignone Center for Career Success (Harvard FAS)",
  tipsExample: "Ejemplo",
  tips: [
    { title: "Lenguaje activo, no pasivo", text: "La guía pide un lenguaje activo en lugar de pasivo, y cuenta entre los errores más comunes usar lenguaje pasivo en vez de palabras de acción.", before: "Responsable del desarrollo de la app móvil.", after: "Desarrollé la app móvil para iOS y Android." },
    { title: "Basado en hechos: cuantifica", text: "La guía pide que el lenguaje esté basado en hechos, cuantificando y calificando lo que cuentas.", before: "Mejoré bastante el tiempo de carga.", after: "Reduje el tiempo de carga de 4 a 1,5 segundos." },
    { title: "Específico y con resultados", text: "La guía pide un lenguaje específico en lugar de general, y señala como error frecuente no demostrar resultados.", before: "Trabajo con React, Node.js y MySQL.", after: "Construí el panel de pedidos con React y Node.js." },
  ],

  faqTitle: "Preguntas frecuentes",
  faqText: "Lo que suele preguntarse antes de empezar.",
  faq: [
    { question: "¿Es gratis?", answer: "Sí. No hay planes de pago ni registro: abres el editor y empiezas." },
    { question: "¿Dónde se guardan mis datos?", answer: "En tu navegador, en este equipo. No se envían a ningún servidor ni hay cuentas. Por eso mismo, si borras los datos del navegador o cambias de equipo, tu CV no estará allí: descarga el PDF cuando lo termines." },
    { question: "¿Sirve para filtros ATS?", answer: "No lo hemos probado con programas de selección de personal, así que no podemos prometerlo. Lo que sí podemos decir es qué contiene el PDF: texto real (no una imagen), títulos de sección con nombres comunes y palabras sin partir." },
    { question: "¿Puedo poner una foto?", answer: "Sí. La subes, la encuadras y aparece en las plantillas que la admiten, marcadas con un icono de cámara. En las demás no se muestra, aunque queda guardada." },
    { question: "¿Puedo añadir referencias?", answer: "Sí, laborales o personales. Es una sección opcional que va al final de la hoja. Las plantillas Harvard y Compacta no la muestran, aunque los datos quedan guardados." },
    { question: "¿Puedo hacerlo en inglés?", answer: "Sí. Al cambiar el idioma cambian la interfaz, los títulos de sección y el formato de las fechas. El contenido lo escribes tú: la app no traduce." },
    { question: "¿Puedo cambiar de plantilla después?", answer: "Cuando quieras. El contenido es el mismo en todas, así que cambias de plantilla o de color con un clic y vuelves a descargar." },
    { question: "¿Puedo tener varias versiones?", answer: "Sí. Puedes duplicar tu CV, ponerle nombre a cada versión y cambiar entre ellas. Se guardan en el mismo navegador." },
    { question: "¿Puedo adjuntar certificados?", answer: "Sí. Agregas tus PDF y, al descargar, van después del CV en un solo archivo. La unión se hace en tu navegador. Hasta 10 MB por archivo y 25 MB en total; los protegidos con contraseña no se pueden unir." },
    { question: "¿En qué formato se descarga?", answer: "En PDF tamaño A4, con tu nombre en el nombre del archivo." },
  ],
  howTitle: "Tres pasos",
  steps: [
    { title: "Completa tus datos", text: "Contacto, perfil, experiencia, educación, habilidades y certificaciones, sección por sección." },
    { title: "Revisa la vista previa", text: "Ajusta el orden y el texto hasta que la hoja quede como quieres." },
    { title: "Descarga el PDF", text: "Un archivo con tu nombre, listo para adjuntar a una postulación." },
  ],
  language: "Idioma",
  darkMode: "Modo noche",
  lightMode: "Modo día",
  previewAlt: "Ejemplo de hoja de vida generada con la aplicación",
}

export type LandingText = typeof es

const en: LandingText = {
  navHow: "How it works",
  navFeatures: "Features",
  navTemplates: "Templates",
  cta: "Build my CV",
  badge: "Free · No sign-up · Code on GitHub",
  heroTitle: "Your CV,",
  heroTitleAccent: "ready to send",
  heroText:
    "Write your experience, pick a template and watch it take shape as you fill it in. Download it as a PDF when it is ready.",
  ctaPrimary: "Build my CV for free",
  ctaSecondary: "View on GitHub",
  heroNote: "No account needed. Your CV is saved in your browser.",
  featuresTitle: "What is included",
  featuresText: "What the app does today.",
  features: [
    { title: "More than ten templates", text: "From the classic Harvard layout to designs with color, a photo or two columns. Same content: switch template in one click." },
    { title: "Live preview", text: "The sheet updates as you type and shows how many pages it takes and where each one breaks." },
    { title: "PDF with real text", text: "The PDF contains text, not a picture of the sheet: it can be selected, searched and copied. Words never break at the end of a line." },
    { title: "Your data is yours", text: "Everything is saved in your browser. No accounts, no servers storing your information." },
    { title: "Spanish and English", text: "Switch language in one click: the interface, section titles and dates all adapt." },
    { title: "Comfortable editing", text: "Collapsible sections, drag to reorder entries, undo after removing and dark mode." },
  ],
  templatesTitle: "Pick your template",
  templatesText: "More than ten designs for the same content, some with a photo. Switch whenever you like from the editor and download the PDF with the one you pick.",
  useTemplate: "Use this template",
  previous: "Previous template",
  next: "Next template",
  pause: "Pause template rotation",
  play: "Resume template rotation",
  chips: { templates: "Templates with color", photo: "With or without photo", languages: "Spanish and English", pdf: "PDF ready to send" },
  stats: ["templates", "languages", "steps to get your PDF", "accounts to create"],
  templateNotes: {
    harvard: "The classic: serif, centered, all black.",
    modern: "Sans serif with blue name and titles.",
    elegant: "Name in spaced capitals and centered titles.",
    compact: "Smaller type and margins to fit more.",
    executive: "Contact on the right, titles on a gray band.",
    banner: "Dark blue band with the name in white.",
    timeline: "Dates and place in a left-hand column.",
    minimal: "No rules, lots of air, gray titles.",
    technical: "Monospaced, with a green bar on titles.",
    academic: "Left-aligned serif; degree or role comes first.",
    creative: "Teal, with a bar next to each title.",
    classicPhoto: "Classic serif with your photo next to the name.",
    modernPhoto: "Round photo centered above the name.",
    sidebar: "Side column with photo, summary, languages and skills.",
    colorSidebar: "Tinted side column and large titles.",
    wave: "Wavy side column with photo, contact and \"About me\".",
  },

  continueCta: "Continue my CV",
  navFaq: "FAQ",

  demoTitle: "Try it right here",
  demoText: "Type your name and role, switch template and color, and watch the sheet change.",
  demoNoColor: "This template always uses its own color. Try Modern, Wave, Banner or Creative to change it.",
  demoCta: "Continue in the editor",
  demoLive: "Live",

  guideTitle: "Choose by style",
  guideText: "The templates grouped by what changes from one to the next.",
  guide: [
    { title: "Sober, single column", text: "Serif type, no color and all the content in one column." },
    { title: "With color", text: "The name, titles and rules use a color you can change." },
    { title: "With a photo", text: "They show the photo you upload, next to the name or above it." },
    { title: "Two columns", text: "A side column with the summary and languages, and the experience in the main one." },
    { title: "Other layouts", text: "Dates in a left-hand column, contact to the right of the name, or smaller type and margins to fit more." },
  ],

  atsTitle: "The PDF contains text, not a picture",
  atsText: "What you download can be selected, searched and copied. On the right is the text of the sheet on the left, in the order it has in the PDF.",
  atsSheet: "The sheet",
  atsPlain: "The text it contains",
  atsPoints: [
    "The PDF contains real text, not a picture of the sheet.",
    "Section titles are common names: Work experience, Education, Skills.",
    "Words never break at the end of a line.",
  ],
  atsNote: "We have not tested these PDFs with recruiting software, so we make no claim about how each one will read them.",

  tipsTitle: "Three recommendations from Harvard's resume guide",
  tipsText: "They come from the resume guide published by Harvard's career center. They are that guide's recommendations, not the findings of a study; the examples are ours, to illustrate them.",
  tipsSourceLabel: "Source",
  tipsSource: "Harvard College Guide to Creating a Strong Resume, Mignone Center for Career Success (Harvard FAS)",
  tipsExample: "Example",
  tips: [
    { title: "Active language, not passive", text: "The guide asks for language that is active rather than passive, and lists using passive language instead of action words among the most common mistakes.", before: "Responsible for the mobile app development.", after: "Built the mobile app for iOS and Android." },
    { title: "Fact-based: quantify", text: "The guide asks for language that is fact-based, quantifying and qualifying what you describe.", before: "Greatly improved load time.", after: "Cut load time from 4 to 1.5 seconds." },
    { title: "Specific, and showing results", text: "The guide asks for language that is specific rather than general, and names not demonstrating results as a frequent mistake.", before: "I work with React, Node.js and MySQL.", after: "Built the orders dashboard with React and Node.js." },
  ],

  faqTitle: "Frequently asked questions",
  faqText: "What people usually ask before starting.",
  faq: [
    { question: "Is it free?", answer: "Yes. There are no paid plans and no sign-up: open the editor and start." },
    { question: "Where is my data stored?", answer: "In your browser, on this device. Nothing is sent to a server and there are no accounts. For the same reason, if you clear your browser data or switch devices your CV will not be there: download the PDF when you finish." },
    { question: "Does it work with ATS filters?", answer: "We have not tested it with recruiting software, so we cannot promise that. What we can say is what the PDF contains: real text (not a picture), section titles with common names and unbroken words." },
    { question: "Can I add a photo?", answer: "Yes. Upload it, frame it, and it appears in the templates that support one, marked with a camera icon. In the others it is not shown, though it stays saved." },
    { question: "Can I add references?", answer: "Yes, professional or personal. It is an optional section at the end of the sheet. The Harvard and Compact templates do not show it, though the details stay saved." },
    { question: "Can I write it in English?", answer: "Yes. Switching language changes the interface, the section titles and the date format. You write the content yourself: the app does not translate." },
    { question: "Can I change template later?", answer: "Whenever you like. The content is the same in all of them, so you switch template or color in one click and download again." },
    { question: "Can I keep several versions?", answer: "Yes. You can duplicate your CV, name each version and switch between them. They are saved in the same browser." },
    { question: "Can I attach certificates?", answer: "Yes. Add your PDFs and, when you download, they go after the CV in a single file. They are joined in your browser. Up to 10 MB per file and 25 MB in total; password-protected files cannot be joined." },
    { question: "What format does it download in?", answer: "As an A4 PDF, with your name in the file name." },
  ],
  howTitle: "Three steps",
  steps: [
    { title: "Fill in your details", text: "Contact, summary, experience, education, skills and certifications, section by section." },
    { title: "Check the preview", text: "Adjust the order and wording until the sheet looks the way you want." },
    { title: "Download the PDF", text: "A file named after you, ready to attach to an application." },
  ],
  language: "Language",
  darkMode: "Dark mode",
  lightMode: "Light mode",
  previewAlt: "Sample CV generated with the app",
}

export const landingText: Record<CVLocale, LandingText> = { es, en }

// Con el análisis de IA encendido, la respuesta sobre los datos tiene que contarlo.
const STORAGE_WITH_AI = {
  es: [
    "No se envían a ningún servidor ni hay cuentas.",
    "No hay cuentas ni guardamos copias. Solo sale texto de tu CV si usas la comparación con una vacante, una función en pruebas que lo envía a Google Gemini, sin tu nombre ni tu contacto, y te pide permiso antes.",
  ],
  en: [
    "Nothing is sent to a server and there are no accounts.",
    "There are no accounts and we keep no copies. Text from your CV only leaves it if you use the job posting comparison, a feature in testing that sends it to Google Gemini, without your name or contact details, and asks for permission first.",
  ],
} as const

export function getLandingText(locale: CVLocale, aiAnalysis: boolean): LandingText {
  const text = landingText[locale]
  if (!aiAnalysis) return text
  const [without, withAI] = STORAGE_WITH_AI[locale]
  return { ...text, faq: text.faq.map((item) => ({ ...item, answer: item.answer.replace(without, withAI) })) }
}

// Silueta neutra para las plantillas con foto: la persona de ejemplo es ficticia.
const SAMPLE_PHOTO =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23CBD5E1'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%2394A3B8'/%3E%3Cpath d='M12 80c2-18 14-27 28-27s26 9 28 27z' fill='%2394A3B8'/%3E%3C/svg%3E"

// Persona y empresas ficticias, solo para ilustrar el formato en la página de inicio.
export const sampleCV: Record<CVLocale, CVData> = {
  es: {
    locale: "es",
    personalInfo: {
      name: "Ana García Pérez",
      title: "Diseñadora de Producto",
      email: "ana.garcia@email.com",
      phone: "+57 300 000 0000",
      location: "Bogotá, Colombia",
      linkedin: "https://linkedin.com/in/ana-garcia",
      website: "https://anagarcia.design",
      photo: SAMPLE_PHOTO,
    },
    profile:
      "Diseñadora de producto con seis años de experiencia en aplicaciones web y móviles. Trabajo desde la investigación con usuarios hasta la entrega del diseño final junto a los equipos de desarrollo.",
    experience: [
      {
        company: "Lumina Labs",
        position: "Diseñadora de Producto Senior",
        startDate: "2022-03",
        endDate: "",
        isCurrent: true,
        location: "Bogotá, Colombia",
        description:
          "Diseñé el sistema de componentes que usan las tres aplicaciones de la compañía.\nCoordiné pruebas de usabilidad con doce usuarios por trimestre.\nReduje de cinco a tres los pasos del flujo de registro.",
      },
      {
        company: "Cartera Digital",
        position: "Diseñadora UX",
        startDate: "2019-01",
        endDate: "2022-02",
        isCurrent: false,
        location: "Medellín, Colombia",
        description:
          "Rediseñé la aplicación móvil de pagos para iOS y Android.\nDocumenté los patrones de interacción para el equipo de desarrollo.",
      },
    ],
    education: [
      {
        institution: "Universidad del Valle Central",
        degree: "Diseño Industrial",
        startDate: "2014-02",
        endDate: "2018-12",
        location: "Cali, Colombia",
        description: "",
      },
    ],
    skills: [
      { category: "Diseño", items: ["Figma", "Prototipado", "Sistemas de diseño", "Investigación con usuarios"] },
      { category: "Herramientas", items: ["Notion", "Jira", "HTML", "CSS"] },
    ],
    languages: [
      { language: "Español", level: "Nativo" },
      { language: "Inglés", level: "B2" },
    ],
    references: [],
    complementary: [
      { title: "Certificación en Diseño UX", institution: "Instituto de Diseño Digital", startDate: "2021-06", endDate: "2021-06", isCurrent: false, type: "Certificación" },
    ],
  },
  en: {
    locale: "en",
    personalInfo: {
      name: "Jane Smith",
      title: "Product Designer",
      email: "jane.smith@email.com",
      phone: "+1 555 000 0000",
      location: "Austin, TX",
      linkedin: "https://linkedin.com/in/jane-smith",
      website: "https://janesmith.design",
      photo: SAMPLE_PHOTO,
    },
    profile:
      "Product designer with six years of experience in web and mobile applications. I work from user research through to final design delivery alongside engineering teams.",
    experience: [
      {
        company: "Lumina Labs",
        position: "Senior Product Designer",
        startDate: "2022-03",
        endDate: "",
        isCurrent: true,
        location: "Austin, TX",
        description:
          "Designed the component system used by the company's three applications.\nRan usability tests with twelve users per quarter.\nCut the sign-up flow from five steps to three.",
      },
      {
        company: "Digital Wallet Co.",
        position: "UX Designer",
        startDate: "2019-01",
        endDate: "2022-02",
        isCurrent: false,
        location: "Denver, CO",
        description:
          "Redesigned the mobile payments app for iOS and Android.\nDocumented interaction patterns for the engineering team.",
      },
    ],
    education: [
      {
        institution: "Central Valley University",
        degree: "B.A. in Industrial Design",
        startDate: "2014-08",
        endDate: "2018-05",
        location: "Fresno, CA",
        description: "",
      },
    ],
    skills: [
      { category: "Design", items: ["Figma", "Prototyping", "Design systems", "User research"] },
      { category: "Tools", items: ["Notion", "Jira", "HTML", "CSS"] },
    ],
    languages: [
      { language: "English", level: "Native" },
      { language: "Spanish", level: "B2" },
    ],
    references: [],
    complementary: [
      { title: "UX Design Certificate", institution: "Digital Design Institute", startDate: "2021-06", endDate: "2021-06", isCurrent: false, type: "Certification" },
    ],
  },
}
