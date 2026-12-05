-- =====================================================================
--  03_pagina_web.sql — Página web del colegio editable por el admin
--  Colegio Charles Babbage · diciembre 2026
--
--  Qué hace:
--   1. Crea la tabla web_contenido (textos, fotos, noticias, cifras…).
--      Cualquiera puede LEERLA (la web pública la necesita);
--      solo el administrador puede modificarla.
--   2. Crea la carpeta de archivos "web" (pública) para las fotos.
--      Solo el administrador puede subir, cambiar o borrar fotos.
--   3. Carga el contenido actual de la web, SIN tocar lo que ya exista.
--
--  No borra datos. Se puede ejecutar dos veces sin problema.
--  Requiere haber ejecutado antes 01_mejoras_2026.sql (función cb_es_admin).
-- =====================================================================
begin;

create table if not exists public.web_contenido (
  seccion         text primary key,
  datos           jsonb not null default '{}'::jsonb,
  actualizado     timestamptz not null default now(),
  actualizado_por uuid default auth.uid()
);

create or replace function public.cb_web_tocar()
returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  new.actualizado_por := auth.uid();
  return new;
end $$;

drop trigger if exists cb_web_tocar on public.web_contenido;
create trigger cb_web_tocar before insert or update on public.web_contenido
  for each row execute function public.cb_web_tocar();

alter table public.web_contenido enable row level security;

drop policy if exists cb_web_leer      on public.web_contenido;
drop policy if exists cb_web_insertar  on public.web_contenido;
drop policy if exists cb_web_editar    on public.web_contenido;
drop policy if exists cb_web_borrar    on public.web_contenido;

create policy cb_web_leer on public.web_contenido for select
  to anon, authenticated using (true);
create policy cb_web_insertar on public.web_contenido for insert
  to authenticated with check (public.cb_es_admin());
create policy cb_web_editar on public.web_contenido for update
  to authenticated using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_web_borrar on public.web_contenido for delete
  to authenticated using (public.cb_es_admin());

grant select on public.web_contenido to anon, authenticated;
grant insert, update, delete on public.web_contenido to authenticated;

-- ---------- Carpeta de fotos de la web (pública) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('web', 'web', true, 8388608,
        array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml','video/mp4','application/pdf'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists cb_web_fotos_select on storage.objects;
drop policy if exists cb_web_fotos_insert on storage.objects;
drop policy if exists cb_web_fotos_update on storage.objects;
drop policy if exists cb_web_fotos_delete on storage.objects;

create policy cb_web_fotos_select on storage.objects for select
  to anon, authenticated using (bucket_id = 'web');
create policy cb_web_fotos_insert on storage.objects for insert
  to authenticated with check (bucket_id = 'web' and public.cb_es_admin());
create policy cb_web_fotos_update on storage.objects for update
  to authenticated using (bucket_id = 'web' and public.cb_es_admin());
create policy cb_web_fotos_delete on storage.objects for delete
  to authenticated using (bucket_id = 'web' and public.cb_es_admin());

-- ---------- Contenido inicial ----------
-- Contenido inicial de la web (no sobrescribe lo que el admin ya haya editado)
insert into public.web_contenido (seccion, datos) values
  ('textos', '{"hero":{"eyebrow":"Sangolquí · Ecuador — Bachillerato STEAM","titulo":"Ciencia, valores y disciplina","texto":"Formamos personas exitosas para un país mejor, con metodología STEAM, valores cívicos y humanos y disciplina.","lema":"Disciplina y ciencia","lemaSub":"al servicio de la patria"},"galeria":{"eyebrow":"Galería","titulo":"Así se vive el Charles Babbage"},"nosotros":{"eyebrow":"01 — Nuestro colegio","titulo":"Formamos personas para un país mejor","texto":"El Colegio Particular Charles Babbage es una institución de Sangolquí con valores cívicos y humanos y disciplina militar. Desarrollamos el potencial de nuestros estudiantes para que respondan con éxito a una sociedad globalizada y en constante cambio.","texto2":"Trabajamos con la metodología STEAM, que integra ciencia, tecnología, ingeniería, arte y matemáticas. Somos una institución reconocida con la condecoración «Rita Lecumberri», otorgada a los centros con el mejor índice de educación.","cita":"«Disciplina y ciencia al servicio de la patria.»"},"plataformas":{"eyebrow":"02 — Mi colegio en línea","titulo":"Tu colegio, a un clic","texto":"Calificaciones, tareas y recursos de estudio desde cualquier lugar. Estudiantes, docentes y familias conectados con el colegio."},"filosofia":{"eyebrow":"Filosofía institucional","titulo":"Misión y visión"},"servicios":{"eyebrow":"03 — Servicios","titulo":"Todo lo que encuentras aquí","texto":"Admisiones, bachillerato, matrículas, biblioteca y acompañamiento estudiantil. Toca cualquier tarjeta para ver el detalle."},"instalaciones":{"eyebrow":"Nuestras instalaciones","titulo":"Un lugar para aprender haciendo","texto":"Aulas, laboratorios y espacios donde la ciencia se practica. Ven a conocernos en Sangolquí y descubre cómo vive el colegio cada día."},"cursos":{"eyebrow":"04 — Cursos","titulo":"De octavo a tercero de bachillerato","nota":"EGB Superior → BGU"},"steam":{"eyebrow":"05 — Metodología STEAM","titulo":"Ciencia que se vive","texto":"Integramos ciencia, tecnología, ingeniería, arte y matemáticas para que nuestros estudiantes aprendan resolviendo problemas reales."},"reconocimientos":{"eyebrow":"06 — Reconocimientos","titulo":"Excelencia que se reconoce","texto":"El esfuerzo de nuestros estudiantes y docentes ha sido reconocido por la comunidad y por los resultados académicos."},"noticias":{"eyebrow":"07 — Noticias","titulo":"Lo que pasa en el colegio"},"admisiones":{"eyebrow":"08 — Admisiones","titulo":"Únete a la familia Babbage","texto":"Inscripciones y matrículas abiertas. Todo el proceso se hace en línea, en cuatro pasos."},"faq":{"eyebrow":"09 — Preguntas frecuentes","titulo":"Preguntas de las familias"},"contacto":{"eyebrow":"10 — Contacto","titulo":"¿Quieres ser parte del colegio?","chips":["Octavo a tercero de BGU","Metodología STEAM","Robótica","Valores y disciplina","Matrículas en línea"]},"pie":{"descripcion":"Disciplina y ciencia al servicio de la patria.","credito":"Desarrollado por Fractal Systems Development"}}'::jsonb),
  ('imagenes', '{"logo":"/img/logo.png","portada":"/img/portada.jpg","portadaVideo":"/videos/portada.mp4","instalaciones":"/img/instalaciones.jpg","mision":"/img/mision.jpg"}'::jsonb),
  ('contacto', '{"telefono":"099 866 9407","tel":"tel:+593998669407","whatsapp":"https://wa.me/593998669407","correo":"contacto@colegiocharlesbabbage.com","direccion":"Calle Enrique Tello · Sangolquí, Pichincha, Ecuador","mapa":"https://www.google.com/maps?q=Colegio+Particular+Charles+Babbage+Enrique+Tello+Sangolqui&output=embed"}'::jsonb),
  ('enlaces', '{"sistema":"https://colegio-particular-charles.web.app/login%20form.html","aulaVirtual":"https://charlesbabbage.enlinea-ec.com","inscripciones":"https://zfrmz.com/tQqvYsG1HBLcPxfLVCm9","matriculas":"https://zfrmz.com/E5ai1x6Vs4BO72371Zib","asesor":"https://share.hsforms.com/1lGkBQ_YtTuOPALNo_47Udg4t00s","malla":"https://colegio-particular-charles.web.app/doc/Malla_Curricular.pdf","hojaMatricula":"https://colegio-particular-charles.web.app/doc/Hoja_de_matricula.pdf","facebook":"https://www.facebook.com/CharlesBabbage2009","instagram":"https://www.instagram.com/charlesbabbage2009/"}'::jsonb),
  ('estadisticas', '[{"n":200},{"n":12},{"n":12},{"n":22}]'::jsonb),
  ('galeria', '[{"src":"/img/galeria/img1.jpg","titulo":"Vida estudiantil","pie":"Compañerismo, respeto y disciplina"},{"src":"/img/galeria/img2.jpg","titulo":"Ciencia en el aula","pie":"Laboratorio y experimentación"},{"src":"/img/galeria/img3.jpg","titulo":"Robótica","pie":"Metodología STEAM"},{"src":"/img/galeria/img4.jpg","titulo":"Actos cívicos","pie":"Abanderados y ceremonias"},{"src":"/img/galeria/img5.jpg","titulo":"Casa abierta","pie":"Proyectos de nuestros estudiantes"},{"src":"/img/galeria/img6.jpg","titulo":"Deporte y formación","pie":"Cuerpo y mente en equilibrio"}]'::jsonb),
  ('plataformas', '[{"num":"PLATAFORMA 01","titulo":"Sistema\nAcadémico","texto":"Consulta de calificaciones en línea. Estudiantes, docentes y administración ingresan con su usuario para revisar notas, libretas y reportes.","items":["Calificaciones","Libretas","Docentes","Estudiantes","Reportes"],"enlace":"{sistema}","enlaceTexto":"Ingresar al sistema"},{"num":"PLATAFORMA 02","titulo":"Aula\nVirtual","texto":"Herramientas de aprendizaje y comunicación en línea: tareas, recursos y contacto directo entre docentes y estudiantes.","items":["Tareas","Recursos","Comunicación","Clases en línea"],"enlace":"{aulaVirtual}","enlaceTexto":"Ir al aula virtual"},{"num":"PLATAFORMA 03","titulo":"Biblioteca\nVirtual","texto":"Libros y recursos en línea disponibles las 24 horas: química, física, cálculo, inglés y más.","items":["Química","Física","Cálculo","Inglés · Cambridge","Recursos 24/7"],"enlace":"#ecosistema","enlaceTexto":"Ver servicios"}]'::jsonb),
  ('filosofia', '{"mision":"Formar integralmente a los y las estudiantes mediante el cultivo de la ciencia, la práctica de valores y la disciplina, con docentes en constante capacitación metodológica.","puntos":[{"t":"Misión","d":"Formación integral basada en la ciencia, los valores y la disciplina."},{"t":"Visión","d":"Consolidarnos como un colegio científico y técnico-humanístico, con un bachillerato fortalecido y orientado a la excelencia."},{"t":"Valores","d":"Valores cívicos y humanos que forman personas exitosas para un país mejor."},{"t":"Docentes","d":"Un equipo en constante capacitación metodológica y científica."}]}'::jsonb),
  ('servicios', '[{"tag":"Admisiones","titulo":"Inscripciones abiertas","texto":"Conoce el proceso de admisión y habla con un asesor del colegio.","img":"/img/servicios/admisiones.jpg","detalle":{"intro":"Te acompañamos en todo el proceso de admisión. Llena el formulario de inscripción y un asesor se comunicará contigo para resolver tus dudas y coordinar los siguientes pasos.","items":["Formulario de inscripción en línea","Contacto con un asesor del colegio","Información de pensiones y requisitos","Visita a las instalaciones"],"entrega":"Con la inscripción aprobada, pasas al proceso de matrícula en línea.","enlace":"{inscripciones}","enlaceTexto":"Inscribirme ahora"}},{"tag":"Bachillerato","titulo":"Bachillerato General Unificado","texto":"Aprobado por el Ministerio de Educación del Ecuador.","img":"/img/servicios/bachillerato.jpg","detalle":{"intro":"Nuestra oferta de secundaria es el Bachillerato General Unificado aprobado por el Ministerio de Educación, con una malla fortalecida en ciencias y tecnología.","items":["Robótica","Electrónica","Química","Física","Matemáticas y cálculo","Biología","Inglés"],"entrega":"Descarga la malla curricular completa en PDF.","enlace":"{malla}","enlaceTexto":"Ver malla curricular"}},{"tag":"Matrículas","titulo":"Matrículas en línea","texto":"Proceso 100 % virtual que inicia en agosto.","img":"/img/servicios/matriculas.jpg","detalle":{"intro":"El proceso de matrícula inicia en agosto y se realiza completamente en línea. Antes de empezar, revisa los requisitos y descarga la hoja de matrícula.","items":["Revisar requisitos","Descargar hoja de matrícula","Llenar el formulario en línea","Confirmación del colegio"],"enlace":"{matriculas}","enlaceTexto":"Matricularme"}},{"tag":"Biblioteca","titulo":"Biblioteca virtual","texto":"Recursos de estudio disponibles 24/7.","img":"/img/servicios/biblioteca.jpg","detalle":{"intro":"Material de estudio organizado por asignatura, disponible a cualquier hora desde casa.","items":["Química de 1.º, 2.º y 3.º BGU","Precálculo, cálculo diferencial e integral","Física vectorial y física general","Práctica de inglés en Cambridge LMS","Bibliotecas abiertas de matemáticas y ciencias"]}},{"tag":"DECE","titulo":"Consejería estudiantil","texto":"Acompañamiento personal, social y emocional.","img":"/img/servicios/dece.jpg","detalle":{"intro":"El Departamento de Consejería Estudiantil promueve el desarrollo integral de nuestros estudiantes, con énfasis en su desarrollo personal, social y emocional. Lo integran profesionales de psicología y del área social.","items":["Consejería profesional para estudiantes","Orientación a las familias","Asesoría a docentes y autoridades","Responsable: Lic. José Luis Pachacama Moreno"],"entrega":"Contacto DECE: 099 819 5886"}},{"tag":"STEAM","titulo":"Ciencia y robótica","texto":"Aprender haciendo, desde el primer día.","img":"/img/servicios/steam.jpg","detalle":{"intro":"Integramos ciencia, tecnología, ingeniería, arte y matemáticas en proyectos reales. Nuestros estudiantes presentan sus trabajos en la Casa Abierta.","items":["Robótica","Electrónica","Proyectos científicos","Casa abierta"]}},{"tag":"Formación","titulo":"Valores y disciplina","texto":"Valores cívicos y humanos con disciplina militar.","img":"/img/servicios/disciplina.jpg","detalle":{"intro":"Formamos personas exitosas para un país mejor: con valores cívicos y humanos, y con la disciplina que forma carácter, responsabilidad y liderazgo.","items":["Puntualidad y orden","Respeto y compañerismo","Civismo","Liderazgo"]}},{"tag":"Aula virtual","titulo":"Aprendizaje en línea","texto":"Tareas y recursos siempre disponibles.","img":"/img/servicios/aula-virtual.jpg","detalle":{"intro":"La plataforma de aula virtual del colegio reúne tareas, recursos y comunicación con los docentes.","items":["Tareas en línea","Material de clase","Comunicación con docentes"],"enlace":"{aulaVirtual}","enlaceTexto":"Ir al aula virtual"}}]'::jsonb),
  ('cursos', '[{"num":"EGB SUPERIOR","titulo":"Octavo año","texto":"Inicio de la Educación General Básica Superior: hábitos de estudio, disciplina y bases científicas.","items":["Matemáticas","Lengua","Ciencias Naturales","Estudios Sociales","Inglés"]},{"num":"EGB SUPERIOR","titulo":"Noveno año","texto":"Consolidamos el razonamiento lógico, la lectura crítica y el trabajo por proyectos.","items":["Matemáticas","Lengua","Ciencias Naturales","Estudios Sociales","Inglés"]},{"num":"EGB SUPERIOR","titulo":"Décimo año","texto":"Preparación para el bachillerato con énfasis en ciencias y tecnología.","items":["Matemáticas","Ciencias Naturales","Inglés","Robótica"]},{"num":"BACHILLERATO","titulo":"Primero de BGU","texto":"Bachillerato General Unificado con una malla fortalecida en ciencias.","items":["Precálculo","Química","Física","Biología","Inglés"]},{"num":"BACHILLERATO","titulo":"Segundo de BGU","texto":"Profundizamos en cálculo, física y electrónica aplicada.","items":["Cálculo diferencial","Química","Física","Electrónica","Inglés"]},{"num":"BACHILLERATO","titulo":"Tercero de BGU","texto":"Cierre del bachillerato y preparación para el ingreso a la universidad.","items":["Cálculo integral","Física","Química","Robótica","Ingreso universitario"]}]'::jsonb),
  ('steam', '[{"n":"S","t":"Ciencia","d":"Observamos, preguntamos y experimentamos para comprender el mundo."},{"n":"T","t":"Tecnología","d":"Usamos y creamos herramientas digitales para resolver problemas."},{"n":"E","t":"Ingeniería","d":"Diseñamos, construimos y probamos soluciones reales."},{"n":"A","t":"Arte","d":"La creatividad y la expresión forman parte de cada proyecto."},{"n":"M","t":"Matemáticas","d":"El lenguaje que une todo: razonamiento, medición y lógica."}]'::jsonb),
  ('reconocimientos', '[{"yr":"2016","ev":"Condecoración al mérito «Rita Lecumberri»","pl":"Concejo Municipal · mejor puntaje 2015-2016"},{"yr":"Ranking","ev":"Puesto 29 entre los mejores colegios de Quito y Pichincha","pl":"Pruebas de ingreso a la universidad"},{"yr":"2020","ev":"Casa Abierta: proyectos de nuestros estudiantes","pl":"Sangolquí"},{"yr":"2021","ev":"Reconocimiento a los abanderados 2020-2021","pl":"Sangolquí"}]'::jsonb),
  ('noticias', '[{"titulo":"Casa Abierta","media":"https://img.youtube.com/vi/d-Ugb66FJKc/hqdefault.jpg","texto":"Nuestros estudiantes presentaron sus proyectos de ciencia, tecnología y robótica a toda la comunidad.","stack":["Proyectos","STEAM","Comunidad"],"enlace":"https://www.youtube.com/watch?v=d-Ugb66FJKc"},{"titulo":"Abanderados 2020-2021","media":"/img/noticias/abanderados.jpg","texto":"Reconocimiento a nuestros cadetes por su esfuerzo, disciplina y excelencia académica.","stack":["Civismo","Excelencia","Cadetes"],"enlace":"https://www.facebook.com/informativoidentidadtv/videos/1078566789000253/"},{"titulo":"Conoce el colegio","media":"https://img.youtube.com/vi/EHIVtZcyYSI/hqdefault.jpg","texto":"Un recorrido por nuestra vida institucional, nuestras aulas y nuestra gente.","stack":["Video","Institucional"],"enlace":"https://www.youtube.com/watch?v=EHIVtZcyYSI"},{"titulo":"Matrículas abiertas","media":"/img/noticias/matriculas.jpg","texto":"El proceso de matrícula es 100 % en línea. Revisa los requisitos y asegura tu cupo.","stack":["Admisiones","En línea"],"enlace":"{matriculas}"}]'::jsonb),
  ('admisiones', '[{"t":"1. Inscríbete","d":"Llena el formulario de inscripción en línea.","enlace":"{inscripciones}"},{"t":"2. Habla con un asesor","d":"Resolvemos tus dudas y coordinamos una visita.","enlace":"{asesor}"},{"t":"3. Revisa requisitos","d":"Descarga la hoja de matrícula y prepara los documentos.","enlace":"{hojaMatricula}"},{"t":"4. Matricúlate","d":"Completa la matrícula 100 % en línea desde agosto.","enlace":"{matriculas}"}]'::jsonb),
  ('faq', '[{"q":"¿Qué niveles ofrece el colegio?","a":"Educación General Básica Superior (octavo, noveno y décimo) y Bachillerato General Unificado (primero, segundo y tercero de BGU)."},{"q":"¿El bachillerato está aprobado por el Ministerio de Educación?","a":"Sí. Ofrecemos el Bachillerato General Unificado aprobado por el Ministerio de Educación del Ecuador, con una malla fortalecida en robótica, química, física, matemáticas, cálculo, inglés, biología y electrónica."},{"q":"¿Cuándo y cómo son las matrículas?","a":"El proceso inicia en agosto y es completamente virtual. Revisa los requisitos, descarga la hoja de matrícula y completa el formulario en línea."},{"q":"¿Cómo consulto las calificaciones?","a":"En el Sistema Académico. Usa el botón «Sistema Académico» de la parte superior e ingresa con tu usuario y contraseña."},{"q":"¿Qué es la metodología STEAM?","a":"Es un enfoque que integra ciencia, tecnología, ingeniería, arte y matemáticas. Como dice nuestro lema: para saber lo que queremos hacer, tenemos que hacer lo que queremos saber."},{"q":"¿Cuentan con apoyo psicológico?","a":"Sí. El Departamento de Consejería Estudiantil (DECE) brinda consejería a estudiantes, orientación a las familias y asesoría a docentes."},{"q":"¿Dónde están ubicados?","a":"En la calle Enrique Tello, Sangolquí, provincia de Pichincha. Puedes ver el mapa al final de esta página."}]'::jsonb),
  ('cinta', '["Metodología STEAM","Valores cívicos y humanos","Disciplina","Robótica","Bachillerato General Unificado","Excelencia académica","Condecoración Rita Lecumberri","Sangolquí · Ecuador"]'::jsonb),
  ('etiquetas', '["Ciencia","Tecnología","Ingeniería","Arte","Matemáticas","Valores","Disciplina"]'::jsonb)
on conflict (seccion) do nothing;

commit;

-- Verificación: debe mostrar 17 secciones
select count(*) as secciones_web from public.web_contenido;
