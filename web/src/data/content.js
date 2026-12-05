/* ═════════════════════════════════════════════════════════════
   COLEGIO PARTICULAR CHARLES BABBAGE · TEXTOS DE LA WEB
   Todo lo que se lee en la página se edita en este archivo.
   ═════════════════════════════════════════════════════════════ */

/* Colores de acento para tarjetas (los generales están en tailwind.config.js) */
const ROJO = "#E0364F";
const DORADO = "#D4A942";
const ORO_CLARO = "#F0C96A";
const GRANATE = "#D9242D";

/* ═════════════════════════════════════════════════════════════
   IMPORTANTE: estos son los valores POR DEFECTO.
   El administrador puede cambiarlos desde el Sistema Académico
   (menú "Página web"). Lo que guarde ahí tiene prioridad sobre
   lo que está escrito en este archivo.
   ═════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────────────────────
   ENLACES

   El enlace del SISTEMA ACADÉMICO NO se cambia aquí:
   se cambia en  public/config.js  (una sola línea). Así puedes
   cambiarlo incluso en la web ya publicada sin volver a compilar.
   ───────────────────────────────────────────────────────────── */
const CFG = (typeof window !== "undefined" && window.CB_CONFIG) || {};

export let ENLACES = {
  sistema: CFG.sistemaAcademico || "/sistema/login.html",
  aulaVirtual: CFG.aulaVirtual || "https://charlesbabbage.enlinea-ec.com",
  inscripciones: "https://zfrmz.com/tQqvYsG1HBLcPxfLVCm9",
  matriculas: "https://zfrmz.com/E5ai1x6Vs4BO72371Zib",
  asesor: "https://share.hsforms.com/1lGkBQ_YtTuOPALNo_47Udg4t00s",
  malla: "https://colegio-particular-charles.web.app/doc/Malla_Curricular.pdf",
  hojaMatricula: "https://colegio-particular-charles.web.app/doc/Hoja_de_matricula.pdf",
  facebook: "https://www.facebook.com/CharlesBabbage2009",
  instagram: "https://www.instagram.com/charlesbabbage2009/",
};

export let CONTACTO = {
  telefono: "099 866 9407",
  tel: "tel:+593998669407",
  whatsapp: "https://wa.me/593998669407",
  correo: "contacto@colegiocharlesbabbage.com",
  direccion: "Calle Enrique Tello · Sangolquí, Pichincha, Ecuador",
  mapa: "https://www.google.com/maps?q=Colegio+Particular+Charles+Babbage+Enrique+Tello+Sangolqui&output=embed",
};

export let NAV = [
  { label: "Nosotros", href: "#nosotros" },
  { label: "Plataformas", href: "#lineas" },
  { label: "Servicios", href: "#ecosistema" },
  { label: "Cursos", href: "#ruta" },
  { label: "Noticias", href: "#proyectos" },
  { label: "Admisiones", href: "#instituciones" },
];

/* ─────────────────────────────────────────────────────────────
   GALERÍA DEL CARRUSEL (debajo del banner)
   Fotos en  public/img/galeria/  →  img1.jpg … img6.jpg
   Si falta una, se ve un recuadro con el nombre del archivo que espera.
   Proporción ideal 4:3, mínimo 1000 px de ancho.
   ───────────────────────────────────────────────────────────── */
export let GALERIA = [
  { src: "/imagenes/galeria/img1.jpg", titulo: "Vida estudiantil", pie: "Compañerismo, respeto y disciplina" },
  { src: "/imagenes/galeria/img2.jpg", titulo: "Ciencia en el aula", pie: "Laboratorio y experimentación" },
  { src: "/imagenes/galeria/img3.jpg", titulo: "Robótica", pie: "Metodología STEAM" },
  { src: "/imagenes/galeria/img4.jpg", titulo: "Actos cívicos", pie: "Abanderados y ceremonias" },
  { src: "/imagenes/galeria/img5.jpg", titulo: "Casa abierta", pie: "Proyectos de nuestros estudiantes" },
  { src: "/imagenes/galeria/img6.jpg", titulo: "Deporte y formación", pie: "Cuerpo y mente en equilibrio" },
];

export let HERO_TAGS = ["Ciencia", "Tecnología", "Ingeniería", "Arte", "Matemáticas", "Valores", "Disciplina"];

export let MARQUEE = [
  "Metodología STEAM",
  "Valores cívicos y humanos",
  "Disciplina",
  "Robótica",
  "Bachillerato General Unificado",
  "Excelencia académica",
  "Condecoración Rita Lecumberri",
  "Sangolquí · Ecuador",
];

/* Cifras de la web anterior: actualízalas con los datos de este año */
export let STATS = [
  { n: 200, label: "Graduados", color: "text-fb-cyan" },
  { n: 12, label: "Docentes", color: "text-fb-orange" },
  { n: 12, label: "Años de experiencia", color: "text-fb-purple" },
  { n: 22, label: "Proyectos sociales", color: "text-fb-orange" },
];

/* ─────────────────────────────────────────────────────────────
   PLATAFORMAS (sección "Mi colegio en línea")
   ───────────────────────────────────────────────────────────── */
export let LINEAS = [
  {
    num: "PLATAFORMA 01",
    titulo: "Sistema\nAcadémico",
    acc: ORO_CLARO,
    texto:
      "Consulta de calificaciones en línea. Estudiantes, docentes y administración ingresan con su usuario para revisar notas, libretas y reportes.",
    items: ["Calificaciones", "Libretas", "Docentes", "Estudiantes", "Reportes"],
    enlace: ENLACES.sistema,
    enlaceTexto: "Ingresar al sistema",
  },
  {
    num: "PLATAFORMA 02",
    titulo: "Aula\nVirtual",
    acc: ROJO,
    texto:
      "Herramientas de aprendizaje y comunicación en línea: tareas, recursos y contacto directo entre docentes y estudiantes.",
    items: ["Tareas", "Recursos", "Comunicación", "Clases en línea"],
    enlace: ENLACES.aulaVirtual,
    enlaceTexto: "Ir al aula virtual",
  },
  {
    num: "PLATAFORMA 03",
    titulo: "Biblioteca\nVirtual",
    acc: DORADO,
    texto:
      "Libros y recursos en línea disponibles las 24 horas: química, física, cálculo, inglés y más.",
    items: ["Química", "Física", "Cálculo", "Inglés · Cambridge", "Recursos 24/7"],
    enlace: "#ecosistema",
    enlaceTexto: "Ver servicios",
  },
];

/* ─────────────────────────────────────────────────────────────
   SERVICIOS (tarjetas que se abren con el detalle)

   IMÁGENES DE FONDO en  public/img/servicios/  con el nombre del
   campo "img". Si no existe, la tarjeta usa un degradado.
   ───────────────────────────────────────────────────────────── */
export let BENTO = [
  {
    tag: "Admisiones",
    titulo: "Inscripciones abiertas",
    texto: "Conoce el proceso de admisión y habla con un asesor del colegio.",
    acc: ORO_CLARO,
    span: "md:col-span-2 md:row-span-2",
    img: "/imagenes/servicios/admisiones.jpg",
    detalle: {
      intro:
        "Te acompañamos en todo el proceso de admisión. Llena el formulario de inscripción y un asesor se comunicará contigo para resolver tus dudas y coordinar los siguientes pasos.",
      items: [
        "Formulario de inscripción en línea",
        "Contacto con un asesor del colegio",
        "Información de pensiones y requisitos",
        "Visita a las instalaciones",
      ],
      entrega: "Con la inscripción aprobada, pasas al proceso de matrícula en línea.",
      enlace: ENLACES.inscripciones,
      enlaceTexto: "Inscribirme ahora",
    },
  },
  {
    tag: "Bachillerato",
    titulo: "Bachillerato General Unificado",
    texto: "Aprobado por el Ministerio de Educación del Ecuador.",
    acc: ROJO,
    span: "md:col-span-2",
    img: "/imagenes/servicios/bachillerato.jpg",
    detalle: {
      intro:
        "Nuestra oferta de secundaria es el Bachillerato General Unificado aprobado por el Ministerio de Educación, con una malla fortalecida en ciencias y tecnología.",
      items: ["Robótica", "Electrónica", "Química", "Física", "Matemáticas y cálculo", "Biología", "Inglés"],
      entrega: "Descarga la malla curricular completa en PDF.",
      enlace: ENLACES.malla,
      enlaceTexto: "Ver malla curricular",
    },
  },
  {
    tag: "Matrículas",
    titulo: "Matrículas en línea",
    texto: "Proceso 100 % virtual que inicia en agosto.",
    acc: DORADO,
    span: "",
    img: "/imagenes/servicios/matriculas.jpg",
    detalle: {
      intro:
        "El proceso de matrícula inicia en agosto y se realiza completamente en línea. Antes de empezar, revisa los requisitos y descarga la hoja de matrícula.",
      items: ["Revisar requisitos", "Descargar hoja de matrícula", "Llenar el formulario en línea", "Confirmación del colegio"],
      enlace: ENLACES.matriculas,
      enlaceTexto: "Matricularme",
    },
  },
  {
    tag: "Biblioteca",
    titulo: "Biblioteca virtual",
    texto: "Recursos de estudio disponibles 24/7.",
    acc: ROJO,
    span: "",
    img: "/imagenes/servicios/biblioteca.jpg",
    detalle: {
      intro: "Material de estudio organizado por asignatura, disponible a cualquier hora desde casa.",
      items: [
        "Química de 1.º, 2.º y 3.º BGU",
        "Precálculo, cálculo diferencial e integral",
        "Física vectorial y física general",
        "Práctica de inglés en Cambridge LMS",
        "Bibliotecas abiertas de matemáticas y ciencias",
      ],
    },
  },
  {
    tag: "DECE",
    titulo: "Consejería estudiantil",
    texto: "Acompañamiento personal, social y emocional.",
    acc: ORO_CLARO,
    span: "md:col-span-2",
    img: "/imagenes/servicios/dece.jpg",
    detalle: {
      intro:
        "El Departamento de Consejería Estudiantil promueve el desarrollo integral de nuestros estudiantes, con énfasis en su desarrollo personal, social y emocional. Lo integran profesionales de psicología y del área social.",
      items: [
        "Consejería profesional para estudiantes",
        "Orientación a las familias",
        "Asesoría a docentes y autoridades",
        "Responsable: Lic. José Luis Pachacama Moreno",
      ],
      entrega: "Contacto DECE: 099 819 5886",
    },
  },
  {
    tag: "STEAM",
    titulo: "Ciencia y robótica",
    texto: "Aprender haciendo, desde el primer día.",
    acc: DORADO,
    span: "",
    img: "/imagenes/servicios/steam.jpg",
    detalle: {
      intro:
        "Integramos ciencia, tecnología, ingeniería, arte y matemáticas en proyectos reales. Nuestros estudiantes presentan sus trabajos en la Casa Abierta.",
      items: ["Robótica", "Electrónica", "Proyectos científicos", "Casa abierta"],
    },
  },
  {
    tag: "Formación",
    titulo: "Valores y disciplina",
    texto: "Valores cívicos y humanos con disciplina militar.",
    acc: ROJO,
    span: "",
    img: "/imagenes/servicios/disciplina.jpg",
    detalle: {
      intro:
        "Formamos personas exitosas para un país mejor: con valores cívicos y humanos, y con la disciplina que forma carácter, responsabilidad y liderazgo.",
      items: ["Puntualidad y orden", "Respeto y compañerismo", "Civismo", "Liderazgo"],
    },
  },
  {
    tag: "Aula virtual",
    titulo: "Aprendizaje en línea",
    texto: "Tareas y recursos siempre disponibles.",
    acc: ORO_CLARO,
    span: "",
    img: "/imagenes/servicios/aula-virtual.jpg",
    detalle: {
      intro: "La plataforma de aula virtual del colegio reúne tareas, recursos y comunicación con los docentes.",
      items: ["Tareas en línea", "Material de clase", "Comunicación con docentes"],
      enlace: ENLACES.aulaVirtual,
      enlaceTexto: "Ir al aula virtual",
    },
  },
];

/* ─────────────────────────────────────────────────────────────
   CURSOS (scroll horizontal). Las materias son referenciales:
   ajústalas con la malla oficial.
   ───────────────────────────────────────────────────────────── */
export let NIVELES = [
  {
    num: "EGB SUPERIOR",
    acc: GRANATE,
    titulo: "Octavo año",
    texto: "Inicio de la Educación General Básica Superior: hábitos de estudio, disciplina y bases científicas.",
    items: ["Matemáticas", "Lengua", "Ciencias Naturales", "Estudios Sociales", "Inglés"],
  },
  {
    num: "EGB SUPERIOR",
    acc: DORADO,
    titulo: "Noveno año",
    texto: "Consolidamos el razonamiento lógico, la lectura crítica y el trabajo por proyectos.",
    items: ["Matemáticas", "Lengua", "Ciencias Naturales", "Estudios Sociales", "Inglés"],
  },
  {
    num: "EGB SUPERIOR",
    acc: GRANATE,
    titulo: "Décimo año",
    texto: "Preparación para el bachillerato con énfasis en ciencias y tecnología.",
    items: ["Matemáticas", "Ciencias Naturales", "Inglés", "Robótica"],
  },
  {
    num: "BACHILLERATO",
    acc: DORADO,
    titulo: "Primero de BGU",
    texto: "Bachillerato General Unificado con una malla fortalecida en ciencias.",
    items: ["Precálculo", "Química", "Física", "Biología", "Inglés"],
  },
  {
    num: "BACHILLERATO",
    acc: GRANATE,
    titulo: "Segundo de BGU",
    texto: "Profundizamos en cálculo, física y electrónica aplicada.",
    items: ["Cálculo diferencial", "Química", "Física", "Electrónica", "Inglés"],
  },
  {
    num: "BACHILLERATO",
    acc: DORADO,
    titulo: "Tercero de BGU",
    texto: "Cierre del bachillerato y preparación para el ingreso a la universidad.",
    items: ["Cálculo integral", "Física", "Química", "Robótica", "Ingreso universitario"],
  },
];

/* STEAM: las letras de nuestra metodología */
export let METODO = [
  { n: "S", t: "Ciencia", d: "Observamos, preguntamos y experimentamos para comprender el mundo." },
  { n: "T", t: "Tecnología", d: "Usamos y creamos herramientas digitales para resolver problemas." },
  { n: "E", t: "Ingeniería", d: "Diseñamos, construimos y probamos soluciones reales." },
  { n: "A", t: "Arte", d: "La creatividad y la expresión forman parte de cada proyecto." },
  { n: "M", t: "Matemáticas", d: "El lenguaje que une todo: razonamiento, medición y lógica." },
];

/* RECONOCIMIENTOS */
export let TRAYECTORIA = [
  { yr: "2016", ev: "Condecoración al mérito «Rita Lecumberri»", pl: "Concejo Municipal · mejor puntaje 2015-2016", m: "bg-fb-orange" },
  { yr: "Ranking", ev: "Puesto 29 entre los mejores colegios de Quito y Pichincha", pl: "Pruebas de ingreso a la universidad", m: "bg-fb-cyan" },
  { yr: "2020", ev: "Casa Abierta: proyectos de nuestros estudiantes", pl: "Sangolquí", m: "bg-fb-purple" },
  { yr: "2021", ev: "Reconocimiento a los abanderados 2020-2021", pl: "Sangolquí", m: "bg-fb-orange" },
];

/* ─────────────────────────────────────────────────────────────
   NOTICIAS
   Cada tarjeta puede llevar:
     video  → archivo .mp4 en public/videos/  (corto, sin audio)
     media  → imagen (una URL o un archivo en public/img/noticias/)
     enlace → a dónde lleva el botón "Ver más"
   Si la imagen no existe, la tarjeta muestra un degradado con el título.
   ───────────────────────────────────────────────────────────── */
export let PROYECTOS = [
  {
    titulo: "Casa Abierta",
    label: "Casa\nAbierta",
    acc: ROJO,
    media: "https://img.youtube.com/vi/d-Ugb66FJKc/hqdefault.jpg",
    texto: "Nuestros estudiantes presentaron sus proyectos de ciencia, tecnología y robótica a toda la comunidad.",
    stack: ["Proyectos", "STEAM", "Comunidad"],
    enlace: "https://www.youtube.com/watch?v=d-Ugb66FJKc",
  },
  {
    titulo: "Abanderados 2020-2021",
    label: "Abanderados",
    acc: ORO_CLARO,
    media: "/imagenes/noticias/abanderados.jpg",
    texto: "Reconocimiento a nuestros cadetes por su esfuerzo, disciplina y excelencia académica.",
    stack: ["Civismo", "Excelencia", "Cadetes"],
    enlace: "https://www.facebook.com/informativoidentidadtv/videos/1078566789000253/",
  },
  {
    titulo: "Conoce el colegio",
    label: "Conoce el\ncolegio",
    acc: DORADO,
    media: "https://img.youtube.com/vi/EHIVtZcyYSI/hqdefault.jpg",
    texto: "Un recorrido por nuestra vida institucional, nuestras aulas y nuestra gente.",
    stack: ["Video", "Institucional"],
    enlace: "https://www.youtube.com/watch?v=EHIVtZcyYSI",
  },
  {
    titulo: "Matrículas abiertas",
    label: "Matrículas\nabiertas",
    acc: GRANATE,
    media: "/imagenes/noticias/matriculas.jpg",
    texto: "El proceso de matrícula es 100 % en línea. Revisa los requisitos y asegura tu cupo.",
    stack: ["Admisiones", "En línea"],
    enlace: ENLACES.matriculas,
  },
];

/* MISIÓN Y VISIÓN (revisa la redacción oficial y ajústala si hace falta) */
export let FILOSOFIA = {
  mision:
    "Formar integralmente a los y las estudiantes mediante el cultivo de la ciencia, la práctica de valores y la disciplina, con docentes en constante capacitación metodológica.",
  puntos: [
    { t: "Misión", d: "Formación integral basada en la ciencia, los valores y la disciplina." },
    {
      t: "Visión",
      d: "Consolidarnos como un colegio científico y técnico-humanístico, con un bachillerato fortalecido y orientado a la excelencia.",
    },
    { t: "Valores", d: "Valores cívicos y humanos que forman personas exitosas para un país mejor." },
    { t: "Docentes", d: "Un equipo en constante capacitación metodológica y científica." },
  ],
};

/* ADMISIONES: pasos */
export let INSTITUCIONES = [
  { t: "1. Inscríbete", d: "Llena el formulario de inscripción en línea.", acc: ORO_CLARO, enlace: ENLACES.inscripciones },
  { t: "2. Habla con un asesor", d: "Resolvemos tus dudas y coordinamos una visita.", acc: GRANATE, enlace: ENLACES.asesor },
  { t: "3. Revisa requisitos", d: "Descarga la hoja de matrícula y prepara los documentos.", acc: DORADO, enlace: ENLACES.hojaMatricula },
  { t: "4. Matricúlate", d: "Completa la matrícula 100 % en línea desde agosto.", acc: ROJO, enlace: ENLACES.matriculas },
];

export let FAQS = [
  {
    q: "¿Qué niveles ofrece el colegio?",
    a: "Educación General Básica Superior (octavo, noveno y décimo) y Bachillerato General Unificado (primero, segundo y tercero de BGU).",
  },
  {
    q: "¿El bachillerato está aprobado por el Ministerio de Educación?",
    a: "Sí. Ofrecemos el Bachillerato General Unificado aprobado por el Ministerio de Educación del Ecuador, con una malla fortalecida en robótica, química, física, matemáticas, cálculo, inglés, biología y electrónica.",
  },
  {
    q: "¿Cuándo y cómo son las matrículas?",
    a: "El proceso inicia en agosto y es completamente virtual. Revisa los requisitos, descarga la hoja de matrícula y completa el formulario en línea.",
  },
  {
    q: "¿Cómo consulto las calificaciones?",
    a: "En el Sistema Académico. Usa el botón «Sistema Académico» de la parte superior e ingresa con tu usuario y contraseña.",
  },
  {
    q: "¿Qué es la metodología STEAM?",
    a: "Es un enfoque que integra ciencia, tecnología, ingeniería, arte y matemáticas. Como dice nuestro lema: para saber lo que queremos hacer, tenemos que hacer lo que queremos saber.",
  },
  {
    q: "¿Cuentan con apoyo psicológico?",
    a: "Sí. El Departamento de Consejería Estudiantil (DECE) brinda consejería a estudiantes, orientación a las familias y asesoría a docentes.",
  },
  {
    q: "¿Dónde están ubicados?",
    a: "En la calle Enrique Tello, Sangolquí, provincia de Pichincha. Puedes ver el mapa al final de esta página.",
  },
];


/* ─────────────────────────────────────────────────────────────
   IMÁGENES PRINCIPALES (rutas locales o URLs completas)
   ───────────────────────────────────────────────────────────── */
export let IMAGENES = {
  logo: "/imagenes/logo.png",
  portada: "/imagenes/portada.jpg",
  portadaVideo: "/imagenes/video/portada.mp4",
  instalaciones: "/imagenes/instalaciones.jpg",
  mision: "/imagenes/mision.jpg",
};

/* ─────────────────────────────────────────────────────────────
   TEXTOS DE CADA SECCIÓN (títulos, subtítulos, párrafos)
   ───────────────────────────────────────────────────────────── */
export let TEXTOS = {
  hero: {
    eyebrow: "Sangolquí, Ecuador",
    titulo: "Ciencia, valores y disciplina",
    texto:
      "Formamos personas exitosas para un país mejor, con metodología STEAM, valores cívicos y humanos y disciplina.",
    lema: "Disciplina y ciencia",
    lemaSub: "al servicio de la patria",
  },
  galeria: { eyebrow: "Galería", titulo: "Así se vive el Charles Babbage" },
  nosotros: {
    eyebrow: "Nuestro colegio",
    titulo: "Formamos personas para un país mejor",
    texto:
      "El Colegio Particular Charles Babbage es una institución de Sangolquí con valores cívicos y humanos y disciplina militar. Desarrollamos el potencial de nuestros estudiantes para que respondan con éxito a una sociedad globalizada y en constante cambio.",
    texto2:
      "Trabajamos con la metodología STEAM, que integra ciencia, tecnología, ingeniería, arte y matemáticas. Somos una institución reconocida con la condecoración «Rita Lecumberri», otorgada a los centros con el mejor índice de educación.",
    cita: "«Disciplina y ciencia al servicio de la patria.»",
  },
  plataformas: {
    eyebrow: "Mi colegio en línea",
    titulo: "Tu colegio, a un clic",
    texto:
      "Calificaciones, tareas y recursos de estudio desde cualquier lugar. Estudiantes, docentes y familias conectados con el colegio.",
  },
  filosofia: { eyebrow: "Filosofía institucional", titulo: "Misión y visión" },
  servicios: {
    eyebrow: "Servicios",
    titulo: "Todo lo que encuentras aquí",
    texto:
      "Admisiones, bachillerato, matrículas, biblioteca y acompañamiento estudiantil. Toca cualquier tarjeta para ver el detalle.",
  },
  instalaciones: {
    eyebrow: "Nuestras instalaciones",
    titulo: "Un lugar para aprender haciendo",
    texto:
      "Aulas, laboratorios y espacios donde la ciencia se practica. Ven a conocernos en Sangolquí y descubre cómo vive el colegio cada día.",
  },
  cursos: { eyebrow: "Cursos", titulo: "De octavo a tercero de bachillerato", nota: "EGB Superior → BGU" },
  steam: {
    eyebrow: "Metodología STEAM",
    titulo: "Ciencia que se vive",
    texto:
      "Integramos ciencia, tecnología, ingeniería, arte y matemáticas para que nuestros estudiantes aprendan resolviendo problemas reales.",
  },
  reconocimientos: {
    eyebrow: "Reconocimientos",
    titulo: "Excelencia que se reconoce",
    texto:
      "El esfuerzo de nuestros estudiantes y docentes ha sido reconocido por la comunidad y por los resultados académicos.",
  },
  noticias: { eyebrow: "Noticias", titulo: "Lo que pasa en el colegio" },
  admisiones: {
    eyebrow: "Admisiones",
    titulo: "Únete a la familia Babbage",
    texto: "Inscripciones y matrículas abiertas. Todo el proceso se hace en línea, en cuatro pasos.",
  },
  faq: { eyebrow: "Preguntas frecuentes", titulo: "Preguntas de las familias" },
  contacto: {
    eyebrow: "Contacto",
    titulo: "¿Quieres ser parte del colegio?",
    chips: ["Octavo a tercero de BGU", "Metodología STEAM", "Robótica", "Valores y disciplina", "Matrículas en línea"],
  },
  pie: {
    descripcion: "Disciplina y ciencia al servicio de la patria.",
    credito: "Desarrollado por Fractal Systems Development",
  },
};

/* ═════════════════════════════════════════════════════════════
   CONTENIDO EDITABLE DESDE EL PANEL DEL ADMINISTRADOR

   Cada "sección" de la tabla web_contenido de Supabase reemplaza
   uno de los bloques de arriba. Los campos de diseño que el panel
   no muestra (colores, tamaños) se conservan de estos valores.
   ═════════════════════════════════════════════════════════════ */
const DISENO = ["acc", "span", "m", "color", "label"];

function mezclarLista(base, nueva) {
  if (!Array.isArray(nueva)) return base;
  return nueva
    .filter((x) => x !== null && x !== undefined)
    .map((item, i) => {
      if (typeof item !== "object") return item;
      const ref = base.length ? base[i % base.length] : {};
      const out = { ...item };
      DISENO.forEach((k) => {
        if (k === "span" && i >= base.length) return; // las tarjetas nuevas salen de tamaño normal
        if ((out[k] === undefined || out[k] === "") && ref && ref[k] !== undefined) out[k] = ref[k];
      });
      if (!out.label && out.titulo) out.label = out.titulo;
      if (out.detalle && ref && ref.detalle) out.detalle = { ...out.detalle };
      return out;
    });
}

function mezclarObjeto(base, nuevo) {
  if (!nuevo || typeof nuevo !== "object" || Array.isArray(nuevo)) return base;
  const out = { ...base };
  Object.keys(nuevo).forEach((k) => {
    const v = nuevo[k];
    if (v === null || v === undefined || v === "") return;
    if (base[k] && typeof base[k] === "object" && !Array.isArray(base[k]) && typeof v === "object" && !Array.isArray(v))
      out[k] = mezclarObjeto(base[k], v);
    else out[k] = v;
  });
  return out;
}

/* En los enlaces se puede escribir {sistema}, {matriculas}, {inscripciones}…
   y se reemplaza por la dirección guardada en la sección "enlaces". Así, si
   cambia la dirección del Sistema Académico, todos los botones se actualizan. */
const VIEJO_SISTEMA = /colegio-particular-charles\.web\.app\/login/;
function resolver(valor) {
  if (typeof valor === "string")
    return valor
      .replace(/^\/img\//, "/imagenes/") // rutas de la versión anterior
      .replace(/^\/videos\/portada\.mp4$/, "/imagenes/video/portada.mp4")
      .replace(/\{(\w+)\}/g, (m, k) => (ENLACES[k] !== undefined ? ENLACES[k] : m));
  if (Array.isArray(valor)) return valor.map(resolver);
  if (valor && typeof valor === "object") {
    const o = {};
    Object.keys(valor).forEach((k) => (o[k] = resolver(valor[k])));
    return o;
  }
  return valor;
}

/* secciones: { enlaces: {...}, galeria: [...], ... } tal como vienen de Supabase */
export function aplicarContenido(secciones) {
  if (!secciones || typeof secciones !== "object") return;
  const s = secciones;

  if (s.enlaces) ENLACES = mezclarObjeto(ENLACES, s.enlaces);
  if (s.contacto) CONTACTO = mezclarObjeto(CONTACTO, s.contacto);
  if (s.imagenes) IMAGENES = mezclarObjeto(IMAGENES, s.imagenes);
  if (s.textos) TEXTOS = mezclarObjeto(TEXTOS, s.textos);
  if (s.filosofia) {
    FILOSOFIA = mezclarObjeto(FILOSOFIA, s.filosofia);
    if (Array.isArray(s.filosofia.puntos)) FILOSOFIA.puntos = s.filosofia.puntos;
  }
  if (s.galeria) GALERIA = mezclarLista(GALERIA, s.galeria);
  if (s.estadisticas) STATS = mezclarLista(STATS, s.estadisticas).map((x) => ({ ...x, n: Number(x.n) || 0 }));
  if (s.plataformas) LINEAS = mezclarLista(LINEAS, s.plataformas);
  if (s.servicios) BENTO = mezclarLista(BENTO, s.servicios);
  if (s.cursos) NIVELES = mezclarLista(NIVELES, s.cursos);
  if (s.steam) METODO = mezclarLista(METODO, s.steam);
  if (s.reconocimientos) TRAYECTORIA = mezclarLista(TRAYECTORIA, s.reconocimientos);
  if (s.noticias) PROYECTOS = mezclarLista(PROYECTOS, s.noticias);
  if (s.admisiones) INSTITUCIONES = mezclarLista(INSTITUCIONES, s.admisiones);
  if (s.faq) FAQS = mezclarLista(FAQS, s.faq);
  if (Array.isArray(s.cinta)) MARQUEE = s.cinta.filter(Boolean);
  if (Array.isArray(s.etiquetas)) HERO_TAGS = s.etiquetas.filter(Boolean);

  Object.values(TEXTOS).forEach((t) => {
    if (t && typeof t.eyebrow === "string") t.eyebrow = t.eyebrow.replace(/^\s*\d+\s*[—–-]\s*/, "");
  });

  if (VIEJO_SISTEMA.test(ENLACES.sistema || "")) ENLACES = { ...ENLACES, sistema: "/sistema/login.html" };
  IMAGENES = resolver(IMAGENES);
  LINEAS = resolver(LINEAS);
  BENTO = resolver(BENTO);
  PROYECTOS = resolver(PROYECTOS);
  INSTITUCIONES = resolver(INSTITUCIONES);
  GALERIA = resolver(GALERIA);
}

/* Todo el contenido por defecto, con los mismos nombres de sección que
   usa Supabase. Sirve para generar el SQL inicial (npm run exportar). */
export function contenidoPorDefecto() {
  return {
    textos: TEXTOS,
    imagenes: IMAGENES,
    contacto: CONTACTO,
    enlaces: ENLACES,
    estadisticas: STATS,
    galeria: GALERIA,
    plataformas: LINEAS,
    filosofia: FILOSOFIA,
    servicios: BENTO,
    cursos: NIVELES,
    steam: METODO,
    reconocimientos: TRAYECTORIA,
    noticias: PROYECTOS,
    admisiones: INSTITUCIONES,
    faq: FAQS,
    cinta: MARQUEE,
    etiquetas: HERO_TAGS,
  };
}
