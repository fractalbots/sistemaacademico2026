# Sistema Académico Charles Babbage — Mejoras diciembre 2026

## Cómo instalar (2 pasos, en este orden)

### Paso 1. Actualizar la base de datos (una sola vez)
> ✅ **Ya aplicado el 2 de diciembre de 2026.** Salta este paso.

1. Entra a https://supabase.com/dashboard y abre el proyecto del colegio.
2. Menú izquierdo → **SQL Editor** → **New query**.
3. Abre el archivo `supabase/01_mejoras_2026.sql`, copia TODO su contenido, pégalo y pulsa **Run**.
4. Al final debe aparecer una tablita con `periodo_actual = 2025-2026`.
   Si sale un error en rojo, copia el mensaje y envíalo; no se habrá cambiado nada (el script se deshace solo si falla).

El script **no borra datos**. Se puede ejecutar dos veces sin problema.

### Paso 2. Publicar la página
Los archivos son HTML simples (no hay que compilar nada). Opciones:

- **Vercel (cuando reactives la cuenta):** sube estos archivos al repositorio de GitHub (reemplazando los anteriores, incluida la carpeta nueva `supabase/` y el archivo nuevo `comun.js`). Vercel publica solo.
- **Gratis mientras tanto (Netlify Drop):** entra a https://app.netlify.com/drop y arrastra la carpeta descomprimida. Te da un enlace al instante.
- **GitHub Pages:** en el repositorio → Settings → Pages → Branch `main` → Save.

> Importante: publica los archivos nuevos **después** del Paso 1. Los archivos nuevos y la base actualizada van juntos.

---

## Qué se arregló / qué hay nuevo

### 1. Noticias del login
- **Causa:** la base no dejaba leer las noticias sin iniciar sesión (y/o no dejaba guardar al admin), así que el login mostraba unas noticias fijas escritas en el código.
- **Arreglo:** permisos corregidos en la base y se quitaron las noticias fijas. Ahora lo que el admin publica o edita aparece en el login al recargar.
- Si algún día la base rechaza un cambio, el panel ahora lo avisa en vez de decir "guardado".

### 2. Excel
- **Todas las exportaciones tienen el mismo diseño institucional:** nombre del colegio y título en azul, sello arriba a la derecha (si está subido), encabezados azules, bordes, filas alternadas, notas menores a 7 en rojo, estados con color (Aprobado verde, Supletorio/Incompleto naranja, No aprobado rojo), encabezado fijo al desplazarse y listo para imprimir en una hoja de ancho.
- **Calificaciones → 📗 Excel:** notas del curso y trimestre elegidos.
- **Sábana anual → 📗 Excel del curso:** T1, T2, T3, promedio, supletorio y resultado por materia.
- **Sábana anual → 📚 Excel GENERAL:** todo el colegio, una hoja por curso más una hoja "Resumen" con la situación de cada estudiante.
- **Estudiantes → 📗 / 📄 en cada fila:** libreta anual del estudiante en Excel o PDF (el PDF lleva el sello y espacio para firmas).
- **Docentes:** botón 📗 Excel junto al PDF.
- **Estudiantes:** botón "Descargar mis notas (Excel)".

### 3. Notas incompletas
- Si falta un insumo o la prueba, el trimestre **no muestra total** (sale "Inc."/"Incompleto"). Antes las notas vacías se contaban como 0 y salía una nota falsa.
- El **promedio anual** solo aparece cuando los 3 trimestres están completos.
- También se arregló que una nota de **0** se mostraba como casilla vacía al docente.

### 4. Sello y fotos
- **Admin → Firmas y sello:** escribir los nombres del rector y de la secretaria y subir el PNG del sello. Salen en los PDF; el sello también en el login.
- **Estudiante:** clic en su círculo de perfil o en "📷 Cambiar foto". La foto se ve también en la lista de estudiantes del admin.

### 5. Dar de baja
- **Estudiantes → ⛔** pide fecha y motivo. El estudiante deja de salir en las listas de los docentes y ya no puede entrar, pero **sus notas se conservan**. Con **↩️** se reincorpora.
- Filtro arriba: Activos / Dados de baja / Graduados / Todos. Botón 📗 para sacar la lista en Excel.

### 6. Cambio de año lectivo (Admin → Año lectivo / Matrículas)
1. Descarga el respaldo en Excel.
2. "Calcular sugerencias": el sistema propone quién **promueve**, **repite** o se **retira** según sus notas finales (con supletorio). Puedes cambiar cualquiera.
3. Escribe el nuevo año (ej. 2026-2027) y confirma. Todos suben de curso, los de Tercero BGU quedan como **graduados**, se guarda el historial y se cierran los períodos de notas.
4. Matricula a los nuevos desde una plantilla de Excel (la contraseña inicial es la cédula) o uno por uno.

- Arriba a la derecha hay un selector **Año lectivo** para ver las calificaciones, sábanas y libretas de años anteriores.
- Las notas de 2025-2026 quedan guardadas como historial. Nada se borra.

### Otros arreglos
- Docentes pueden entrar con su cédula sola (antes tenían que escribir el correo completo).
- Fechas de noticias: ya no salen con el mes anterior por la zona horaria.
- Textos de noticias y nombres se muestran de forma segura (no ejecutan HTML).
- Estudiante dado de baja o graduado ve un mensaje claro al intentar entrar.

### 7. Contraseñas y cuentas (seguridad)
- **Primer ingreso:** el admin crea al estudiante o docente; entra con su **cédula como usuario y contraseña**. El sistema le **obliga** a crear una contraseña nueva (mínimo 8 caracteres, con letras, sin la cédula) antes de dejarle usar el sistema. Así nadie puede entrar a la cuenta de otro solo sabiendo su cédula. Los administradores no están obligados.
- **Mi cuenta / Mis datos:** cada usuario puede cambiar su contraseña, registrar su correo y actualizar teléfono (y datos del representante, en estudiantes).
- **Olvidé mi contraseña:**
  - Docentes y admin: botón en el login, llega un correo con enlace que abre el formulario de nueva contraseña.
  - Estudiantes: el admin pulsa **🔑** en su fila; la contraseña vuelve a ser la cédula y el sistema le obliga a cambiarla al entrar. (Es lo más seguro y no depende de correos.)
- **🔑 también en Docentes**, y el admin puede cambiar el correo de un docente al editarlo.
- **Funciones peligrosas desactivadas en Supabase:** `recrear-usuarios` (borraba todas las cuentas sin pedir clave), `reset-passwords` y `create-user` (cualquiera podía crear un administrador). Las reemplazan `crear-usuario`, `admin-usuarios` y `mi-cuenta`, que solo responden a quien corresponde.
- Los estudiantes ya **no pueden ver las notas de otros** (antes la base lo permitía).

### ⚠️ Para que el correo de recuperación funcione (hazlo tú, 1 minuto)
El problema de "llega el correo pero no hace nada" es porque Supabase manda el enlace a una dirección vieja.
1. Supabase → **Authentication → URL Configuration**.
2. **Site URL:** pon la dirección donde publiques el sistema (ej. `https://tu-sitio.netlify.app`).
3. **Redirect URLs:** agrega `https://tu-sitio.netlify.app/**` (y la de Vercel cuando la reactives).
4. Opcional: Authentication → **Emails → Reset Password**, cambia el texto a español.
- Supabase gratis envía muy pocos correos por hora. Si el colegio crece, configura un SMTP propio (Authentication → SMTP, por ejemplo con Gmail o Resend).

### ¿Cambiar de tecnología?
No hace falta. El sistema es HTML estático + Supabase: es lo más rápido y estable que hay en Vercel o Netlify (no hay servidor que se caiga). Pasar a Next.js no lo haría más rápido; solo añadiría complejidad. Lo que sí conviene es tener el código en GitHub y un dominio propio.

## Pendiente / a tener en cuenta
- El interruptor "Acceso" de la lista de **docentes** solo cambia el texto en pantalla, no bloquea de verdad (venía así). Para bloquear a un docente hay que quitarle el rol o desactivarlo en Supabase → Authentication.
- La matrícula masiva y el botón "Nuevo estudiante" usan la función `crear-usuario` (nueva, ya publicada en tu Supabase). El código está en `supabase/functions/`.
- Fase 2 sugerida (nivel Classe365): asistencia diaria, portal de representantes, horarios, comunicados y reportes de rendimiento.

---

## FASE 2 (diciembre 2026): asistencia, representantes, horarios, calendario y certificados

### Instalar (una sola vez)
1. Supabase → **SQL Editor** → **New query**.
2. Copia TODO el archivo `supabase/02_fase2.sql`, pégalo y pulsa **Run**.
3. Al final sale una tablita con 4 filas (asistencia, horarios, calendario, documentos_emitidos). Si sale error en rojo, no se cambia nada; envía el mensaje.
4. Publica los archivos del zip (incluye el archivo nuevo `fase2.js`).

### Qué hay nuevo
**Administrador** (menú "Organización escolar"):
- **Cursos y materias:** crear, editar y desactivar cursos y materias; asignar qué docente da cada materia en cada curso. El *orden* de los cursos define a cuál pasan al cerrar el año.
- **Horarios:** se arma el horario de cada curso con las materias asignadas. El sistema **no deja** poner a un docente en dos cursos a la misma hora ni dos clases cruzadas en un curso. Exporta a Excel (todos los cursos) y PDF.
- **Calendario:** feriados, exámenes, reuniones, actividades y entregas; para todos, solo docentes, o un curso.
- **Asistencia:** reporte por curso y fechas (faltas, justificadas, atrasos, % de asistencia, en rojo si es menor al 85 %). Clic en un estudiante para ver el detalle y **justificar** faltas. Excel.
- **Documentos y certificados:** certificado de **matrícula** y de **promoción** en PDF con sello, firmas del rector y secretaría y número de registro. El de promoción solo se emite si el estudiante aprobó todo. También desde el botón **📜** en la lista de estudiantes. Aquí se guardan la ciudad y el código AMIE; los nombres del rector y la secretaria van en **Firmas y sello**.

**Docente** (menú "Aula"):
- **Tomar asistencia:** elige materia, curso y fecha; marca P (presente), A (atraso), F (falta) o J (justificada). Botón "Todos presentes".
- **Mi horario** (con PDF) y **Calendario**.

**Estudiante / representante** (menú "Mi colegio"):
- **Mi asistencia:** porcentaje, faltas, atrasos por materia y lista de fechas.
- **Horario de clases** (con PDF) y **Calendario**.
- **Representante:** los padres entran con la **misma cuenta del estudiante** y ven en una sola pantalla: datos del representante, asistencia, notas del año, alertas (notas bajo 7 o 3+ faltas), próximos eventos y comunicados. Se puede imprimir.

### Para empezar un año nuevo (orden recomendado)
1. Cursos y materias → revisar cursos, materias y asignaciones de docentes.
2. Horarios → armar el horario de cada curso.
3. Calendario → cargar feriados y fechas de exámenes.
4. Control de notas → abrir el primer trimestre.

---

## Paso 3 (opcional): editar la página web del colegio desde el sistema
1. Supabase → **SQL Editor** → pega TODO `supabase/03_pagina_web.sql` → **Run** (requiere el paso 1 ya aplicado).
2. En el panel del administrador aparece **🌐 Página web** en el menú: ahí se editan textos, fotos, noticias y cifras de la página pública (`admin-web.html`).

---

## Diseño nuevo (5 de diciembre de 2026)

Solo cambia la apariencia; la lógica, la base de datos y las exportaciones no se tocaron.

- **Archivo nuevo `tema.css`**: colores, letras y estilo de los paneles de admin, docente, estudiante y del editor de la página web. Cada página lo carga con una línea `<link rel="stylesheet" href="tema.css"/>`.
- **Login rehecho**: el colegio a la izquierda en granate y el formulario a la derecha. En el celular el formulario sale primero.
- **Letras**: Bricolage Grotesque y Instrument Sans, las mismas de la web del colegio.
- **Colores**: granate del colegio, latón (dorado) y fondo gris claro. Las notas se ven en verde (aprobado), naranja (supletorio) y rojo (reprobado), igual que antes.
- **Menú lateral**: tiene una fila de perforaciones como las tarjetas que usaba Charles Babbage; la opción abierta queda marcada con un punto dorado.

**Para volver al diseño anterior:** borra la línea de `tema.css` de cada página (el login anterior está en el respaldo).

## Página web del colegio (diciembre 2026)

- La raíz del sitio (`/`) ahora es la **página web pública** del colegio (ya compilada: `index.html`, `assets/`, `imagenes/`, `config.js`).
- El **sistema académico** vive en `/sistema/` (`/sistema/login.html`). Las direcciones viejas (`/login.html`, `/admin.html`, etc.) redirigen solas a `/sistema/…` (ver `vercel.json`).
- El código fuente de la web está en `web/` (React + Vite). Para cambiar el diseño: `cd web && npm install && npm run build` y copiar el contenido de `web/dist` a la raíz. Los textos e imágenes se editan desde el panel *Página web* del sistema, sin compilar nada.
- En Supabase → Authentication → URL Configuration agrega `https://TU-DOMINIO/sistema/login.html` en *Redirect URLs*.

---

## TESORERÍA + CUADRO FINAL (15 de diciembre de 2026)

### Instalar
> ✅ **Base de datos y función `crear-usuario` ya aplicadas el 16 de diciembre de 2026.** Solo hace falta publicar.
1. Supabase → **SQL Editor** → **New query** → pega TODO `supabase/04_tesoreria_cuadro.sql` → **Run**. Al final sale una fila con todo en `true`. No borra nada.
2. Supabase → **Edge Functions** → `crear-usuario` → reemplaza el código por `supabase/functions/crear-usuario/index.ts` → **Deploy**. (Solo cambia que ahora también puede crear tesoreros.)
3. Publica los archivos del zip (hay archivos nuevos: `tesorero.html` y la carpeta `img/`).

### Cuadro final de calificaciones (formato del colegio)
- **Admin → Sábana Anual → 📋 Cuadro final del curso** o **📋 Cuadro final de TODOS los cursos** (una hoja por curso).
- Es el mismo formato del "CUADRO DE CALIFICACIONES CORTO": logo, nombre del colegio, curso, año lectivo, jornada, materias en vertical con PF, COMPORTAMIENTO, PROM., OBSERVACIONES y firmas de rectora y secretario.
- **PF** = promedio anual de la materia. Si la recuperó en el supletorio, queda en 7.00. Notas menores a 7 en rojo.
- **OBSERVACIONES**: "PIERDE EL AÑO" (no aprobó el supletorio), "SUPLETORIO" (le falta rendirlo) o "INCOMPLETO" (faltan notas; en ese caso no sale el promedio).
- **Comportamiento**: en la Sábana Anual hay una columna nueva **Comp.** para elegir A, B, C, D o E. Se guarda sola.
- La jornada se cambia en **Documentos y certificados → Datos del colegio**; rectora y secretario, en **Firmas y sello**.

### Tesorero
- **Admin → 💰 Tesorería**: crear la cuenta del tesorero (cédula, nombres, apellidos). Usuario y contraseña inicial: su cédula; al entrar la primera vez debe crear una contraseña nueva.
- El tesorero entra en el login con el botón **💰 Tesorero**, toca el **mes**, toca el **curso** y en cada alumno toca el botón rojo cuando paga (se vuelve verde "YA PAGÓ"). Para quitar un pago pide confirmación.
- Puede ver "Solo los que faltan", imprimir la lista y ver **todo el año** del curso (✔/✘ por mes y cuántos meses debe).
- El tesorero no puede ver notas ni datos personales: solo nombres, cédulas y pagos.
- El admin también puede abrir el panel de pagos.

---

## AVISOS PARA PADRES Y ACTA DE COMPROMISO (16 de diciembre de 2026)
> ✅ Base de datos ya aplicada (`supabase/05_actas_avisos.sql`).

### Avisos de falta de pago
- En el portal del estudiante (que también usa el representante) sale arriba un aviso con los meses que faltan por pagar, según lo que marcó el tesorero.
- Está **apagado** al inicio para que no les salga a todos que deben. Se enciende en **Admin → 💰 Tesorería → Avisos de pago a los padres** cuando el tesorero ya haya marcado los pagos.

### Acta de compromiso (nota menor a 7)
> Desde el 23 de diciembre de 2026 es una por materia y se firma en papel (`supabase/11_actas_por_materia.sql`).
- Si el estudiante tiene un trimestre completo con nota menor a 7, en su Inicio sale un aviso rojo con cada materia y el botón **🖨️ Imprimir acta**.
- El acta sale llena con el nombre, cédula y curso del estudiante, la materia, el trimestre, la nota y el docente. El representante la imprime, completa sus datos, la **firma con esfero** y la entrega en secretaría.
- En **Admin → 📝 Actas y reuniones** está la lista por curso. Desde ahí también se imprime el acta y se marca **Entregada** cuando llega firmada.

---

## DISEÑO CLARO Y REUNIONES CON PADRES (16 de diciembre de 2026)
> ✅ Base de datos ya aplicada (`supabase/06_reuniones.sql`).

### Diseño
- Todo el sistema (login, admin, docente, estudiante, tesorería) pasó a un diseño claro: menú blanco, letras de tamaño normal, un solo color de acento (el rojo del escudo) y sin degradados ni bandas.
- El selector de rol del login (Estudiante, Profesor, Tesorero, Admin) ya no se encima: son 4 botones iguales.
- El diseño está en `sistema/tema-web.css` y en el estilo de `sistema/login.html`.

### Reuniones con padres
- **Docente → Aula → 👪 Reuniones con padres:** elige curso, estudiante, fecha, hora, presencial o virtual (con enlace), motivo y si es **urgente**. Pulsa "Enviar citación".
- El representante la ve arriba en el Inicio del portal del estudiante (en rojo si es urgente) y pulsa **Confirmo que asistiré** o **No puedo, pedir otra fecha** (puede escribir cuándo puede).
- El docente ve la respuesta en "Mis reuniones" y la marca como realizada o la cancela.
- El admin ve todas las reuniones en **Actas y reuniones**.


## Ingreso con cédula y recuperación por correo (diciembre 2026)
- **Todos entran con su cédula y su contraseña**: estudiantes, docentes y tesorero. El admin puede usar su correo o su cédula.
- Antes, un docente que registraba su correo ya no podía entrar con la cédula. Ahora la función `ingresar` busca la cuenta por la cédula aunque tenga correo.
- **Mi cuenta → Correo**: el docente pone su correo; el estudiante pone el suyo o el del **representante** (opcional). Ese correo recibe el enlace de "¿Olvidaste tu contraseña?".
- **¿Olvidaste tu contraseña?**: se escribe la cédula y se pulsa el enlace. La función `recuperar-clave` envía el correo y muestra a qué dirección (tapada, ej. `ju******@gmail.com`). Si la cuenta no tiene correo, indica que pida a secretaría el 🔑.
- Hermanos con el mismo correo de representante: el sistema usa `correo+cedula@...`, que llega al mismo buzón.
- Base de datos: `supabase/07_ingreso_cedula.sql`. Funciones nuevas: `ingresar`, `recuperar-clave` (públicas); actualizadas: `mi-cuenta`, `admin-usuarios`.
- ⚠️ Para que los correos lleguen a cualquier dirección hay que configurar un SMTP propio en Supabase → Authentication → Emails → SMTP (por ejemplo Gmail con contraseña de aplicación, o Resend). Sin SMTP propio, Supabase solo envía a los miembros del equipo del proyecto.

## Tesorería con valores, nota de venta e ingresos (diciembre 2026)
- **Dos rubros:** Pensión y Piscina. El tesorero elige el rubro, el mes y el curso; toca al alumno, escribe **cuánto pagó** (cada uno puede pagar distinto) y guarda. Los valores que más se usan salen como botones para no escribir.
- **Nota de venta:** al guardar se imprime en A4 con original (representante) y copia (colegio), número correlativo, valor en letras y firmas. Se puede reimprimir con 🖨️. Es un comprobante interno; para que tenga validez tributaria el SRI exige notas de venta autorizadas.
- **Ver todo el año:** cuadro con el valor de cada mes; tocar un mes abre la ventana para cobrar o corregir.
- **Ingresos del colegio:** hoy, semana, mes, año lectivo o fechas libres; totales de pensión y piscina, por día, por curso, detalle, imprimir y descargar para Excel. El admin lo abre desde Tesorería → 📊 Ingresos del colegio.
- Base de datos: `supabase/08_tesoreria_valores.sql` (columnas concepto, valor, nota_numero; funciones `cb_tesoreria_lista2` y `cb_tesoreria_ingresos`).
- Los avisos de pago a los padres cuentan solo la pensión.

## Actividades dentro de los insumos (diciembre 2026)
- **Docente:** en la tabla de notas, cada insumo tiene el botón **Actividades**. Ahí abre las que quiera (tareas, lecciones, talleres). El título ("Actividad 1") y la fecha de hoy se ponen solos y se pueden cambiar. Las notas se guardan solas.
- **La nota del insumo es el promedio de sus actividades** y pasa sola a la tabla, el Excel, la sábana anual y el cuadro final. Una casilla vacía no cuenta en el promedio; si el estudiante no entregó, se pone 0.
- Un insumo sin actividades se sigue llenando a mano, como siempre. Si ya tenía notas y se le agrega una actividad, esas notas se conservan como la actividad "Nota anterior".
- **Estudiante y representante:** en Mis Calificaciones, al tocar una materia, ven cada actividad con su fecha y su nota.
- Con el período de notas cerrado, las actividades quedan en solo lectura.
- Base de datos: `supabase/09_actividades_insumos.sql` (ejecutar **antes** de publicar las páginas).
