/* =====================================================================
   fase2.js — Asistencia, horarios, calendario, representantes,
   cursos/materias y certificados.  Colegio Charles Babbage
   Se carga en admin.html, docente.html y estudiante.html después de
   comun.js. Cada página llama:  F2.iniciar('admin'|'docente'|'estudiante', sb)
   ===================================================================== */
(function (global) {
  'use strict';
  var CB = global.CB, esc = CB.esc;
  var F2 = { rol: null, sb: null, est: null, asig: [], cargado: {} };
  var DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  var EST_TXT = { P: 'Presente', A: 'Atraso', F: 'Falta', J: 'Justificada' };
  var TIPOS = { feriado: ['🏖️', 'Feriado', '#16a34a'], examen: ['📝', 'Exámenes', '#dc2626'], reunion: ['👥', 'Reunión', '#2563eb'],
                actividad: ['🎉', 'Actividad', '#9333ea'], entrega: ['📌', 'Entrega', '#d97706'] };

  function hoy() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fechaTxt(iso, largo) {
    if (!iso) return '';
    var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString('es-EC', largo ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function hhmm(t) { return t ? String(t).slice(0, 5) : ''; }
  function nombre(p) { p = p || {}; return ((p.apellidos || '') + ' ' + (p.nombres || '')).trim(); }
  function $(id) { return document.getElementById(id); }
  function aviso(id, txt, ok) { var el = $(id); if (!el) { if (!ok) alert(txt); return; } el.style.display = txt ? 'block' : 'none'; el.className = 'f2-aviso ' + (ok ? 'ok' : 'err'); el.textContent = txt || ''; }
  function faltaTabla(err) {
    var m = (err && (err.message || err.code)) || '';
    return /relation .* does not exist|could not find the table|PGRST205|42P01/i.test(m)
      ? 'Falta ejecutar el script supabase/02_fase2.sql en Supabase (SQL Editor).' : m;
  }
  F2.hoy = hoy;

  /* ---------------- Estilos ---------------- */
  var CSS = '' +
    '.f2-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:16px}' +
    '.f2-head h2{font-size:1.25rem;margin:0 0 3px}.f2-head p{font-size:.8rem;color:var(--text3,#777);margin:0}' +
    '.f2-card{background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:16px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,.04)}' +
    '.f2-card h3{font-size:.95rem;margin:0 0 10px}' +
    '.f2-row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}.f2-row>div{display:flex;flex-direction:column;gap:3px}' +
    '.f2-row label{font-size:.7rem;color:var(--text3,#777);text-transform:uppercase;letter-spacing:.04em}' +
    '.f2-in{padding:7px 9px;border:1px solid var(--border,#d1d5db);border-radius:8px;font:inherit;font-size:.83rem;background:#fff;color:#111;min-width:0}' +
    '.f2-btn{padding:7px 13px;border-radius:8px;border:1px solid transparent;cursor:pointer;font:inherit;font-size:.8rem;font-weight:600;background:#1f3864;color:#fff;white-space:nowrap}' +
    '.f2-btn:disabled{opacity:.55;cursor:wait}.f2-btn.sec{background:#fff;color:#1f3864;border-color:#c7d2e4}.f2-btn.ok{background:#16a34a}.f2-btn.del{background:#fff;color:#b91c1c;border-color:#f3c4c4}' +
    '.f2-btn.sm{padding:4px 9px;font-size:.74rem}' +
    '.f2-tw{overflow:auto;border:1px solid var(--border,#e5e7eb);border-radius:10px;background:#fff}' +
    '.f2-t{width:100%;border-collapse:collapse;font-size:.8rem;color:#1f2937}.f2-t th{background:#1f3864;color:#fff;padding:8px;text-align:left;font-weight:600;position:sticky;top:0;z-index:1}' +
    '.f2-t td{padding:7px 8px;border-top:1px solid #eef0f4;vertical-align:middle}.f2-t tr:nth-child(even) td{background:#f7f9fc}.f2-t .c{text-align:center}' +
    '.f2-pill{display:inline-block;padding:2px 8px;border-radius:20px;font-size:.7rem;font-weight:700}' +
    '.f2-P{background:#dcfce7;color:#166534}.f2-A{background:#fef3c7;color:#92400e}.f2-F{background:#fee2e2;color:#991b1b}.f2-J{background:#e0e7ff;color:#3730a3}' +
    '.f2-seg{display:inline-flex;border:1px solid #d1d5db;border-radius:8px;overflow:hidden}.f2-seg button{border:0;background:#fff;padding:5px 10px;font:inherit;font-size:.75rem;font-weight:700;cursor:pointer;color:#6b7280;border-left:1px solid #e5e7eb}' +
    '.f2-seg button:first-child{border-left:0}.f2-seg button.on.P{background:#16a34a;color:#fff}.f2-seg button.on.A{background:#d97706;color:#fff}.f2-seg button.on.F{background:#dc2626;color:#fff}.f2-seg button.on.J{background:#4f46e5;color:#fff}' +
    '.f2-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:14px}' +
    '.f2-stat{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:12px}.f2-stat b{display:block;font-size:1.45rem;color:#1f3864}.f2-stat span{font-size:.72rem;color:#6b7280}' +
    '.f2-hor{width:100%;border-collapse:separate;border-spacing:4px;font-size:.76rem;table-layout:fixed}.f2-hor th{background:#1f3864;color:#fff;padding:7px;border-radius:6px;font-weight:600}' +
    '.f2-hor td{background:#f3f5f9;border-radius:6px;padding:6px;height:46px;vertical-align:top;color:#1f2937}.f2-hor td.h{background:#e8edf6;font-weight:700;text-align:center;color:#1f3864;width:92px}' +
    '.f2-hor .blk{background:#fff;border-left:4px solid #1f3864;border-radius:5px;padding:4px 6px;box-shadow:0 1px 2px rgba(0,0,0,.06)}.f2-hor .blk b{display:block;font-size:.76rem}.f2-hor .blk small{color:#6b7280;font-size:.68rem}' +
    '.f2-hor .blk .x{float:right;cursor:pointer;color:#b91c1c;font-weight:700;border:0;background:none;padding:0 2px}' +
    '.f2-ev{display:flex;gap:12px;padding:10px 0;border-top:1px solid #eef0f4}.f2-ev:first-child{border-top:0}.f2-ev .d{min-width:58px;text-align:center;border-radius:8px;padding:5px;color:#fff;font-weight:700;font-size:.72rem;line-height:1.2}' +
    '.f2-ev .d b{display:block;font-size:1.25rem}.f2-ev h4{margin:0 0 2px;font-size:.86rem}.f2-ev p{margin:0;font-size:.76rem;color:#6b7280}' +
    '.f2-mes{font-size:.75rem;font-weight:800;color:#1f3864;text-transform:uppercase;letter-spacing:.06em;margin:14px 0 4px}' +
    '.f2-aviso{display:none;margin-top:10px;padding:8px 11px;border-radius:8px;font-size:.8rem}.f2-aviso.ok{background:#dcfce7;color:#166534}.f2-aviso.err{background:#fee2e2;color:#991b1b}' +
    '.f2-vacio{text-align:center;padding:26px;color:#9ca3af;font-size:.83rem}' +
    '.f2-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}' +
    '.f2-modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}' +
    '.f2-modal>div{background:#fff;border-radius:14px;max-width:520px;width:100%;padding:20px;max-height:90vh;overflow:auto;color:#111}' +
    '.f2-doc{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:8px;cursor:pointer}.f2-doc:hover{background:#f7f9fc;border-color:#1f3864}' +
    '.f2-doc .i{font-size:1.6rem}.f2-doc b{display:block;font-size:.87rem}.f2-doc span{font-size:.74rem;color:#6b7280}' +
    '@media print{.sidebar,.topbar,.f2-noprint{display:none!important}.main{margin:0!important;padding:0!important}}';

  /* ---------------- Navegación ---------------- */
  var ACCION = {};
  function agregarGrupo(titulo, items) {
    var primero = document.querySelector('.sidebar .nav-item');
    if (!primero) return;
    var grupo = primero.parentNode, etiqueta = grupo.firstElementChild;
    var g = document.createElement('div'); g.className = grupo.className;
    var l = document.createElement('div'); l.className = etiqueta.className; l.textContent = titulo; g.appendChild(l);
    items.forEach(function (it) {
      var n = document.createElement('div'); n.className = 'nav-item';
      var ic = primero.querySelector('span') ? primero.querySelector('span').className : '';
      n.innerHTML = '<span' + (ic ? ' class="' + ic + '"' : '') + '>' + it[1] + '</span> ' + esc(it[2]);
      n.addEventListener('click', function () { F2.ir(it[0], n, it[2]); });
      g.appendChild(n);
    });
    var ultimo = document.querySelectorAll('.sidebar .' + grupo.className.split(' ')[0]);
    ultimo = ultimo[ultimo.length - 1];
    ultimo.parentNode.insertBefore(g, ultimo.nextSibling);
  }
  function agregarSeccion(id, html) {
    var s = document.createElement('div'); s.className = 'section'; s.id = 'sec-' + id; s.innerHTML = html;
    document.querySelector('.main').appendChild(s);
  }
  F2.ir = function (id, el, titulo) {
    if (typeof global.nav === 'function' && F2.rol === 'admin') global.nav(id, el);
    else if (typeof global.showSection === 'function') {
      document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
      document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.remove('active'); });
      $('sec-' + id).classList.add('active'); if (el) el.classList.add('active');
      if (global.innerWidth < 768 && typeof global.closeSidebar === 'function') global.closeSidebar();
    }
    ['page-title'].forEach(function (k) { if ($(k)) $(k).textContent = titulo; });
    ['bc-sub', 'bc-current'].forEach(function (k) { if ($(k)) $(k).textContent = titulo; });
    if (ACCION[id]) ACCION[id]();
    global.scrollTo(0, 0);
  };

  /* ---------------- Horario: cuadrícula ---------------- */
  function cuadricula(bloques, contenido) {
    if (!bloques.length) return '<div class="f2-vacio">Todavía no hay horario registrado para este año lectivo.</div>';
    var franjas = {}, maxDia = 5;
    bloques.forEach(function (b) { franjas[hhmm(b.hora_inicio) + '-' + hhmm(b.hora_fin)] = 1; if (b.dia > maxDia) maxDia = b.dia; });
    var filas = Object.keys(franjas).sort();
    var h = '<div style="overflow:auto"><table class="f2-hor"><thead><tr><th style="width:92px">Hora</th>';
    for (var d = 1; d <= maxDia; d++) h += '<th>' + DIAS[d] + '</th>';
    h += '</tr></thead><tbody>';
    filas.forEach(function (f) {
      h += '<tr><td class="h">' + f.replace('-', '<br>') + '</td>';
      for (var d = 1; d <= maxDia; d++) {
        var bs = bloques.filter(function (b) { return b.dia === d && hhmm(b.hora_inicio) + '-' + hhmm(b.hora_fin) === f; });
        h += '<td>' + bs.map(contenido).join('') + '</td>';
      }
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function filasHorarioExcel(bloques, texto) {
    var franjas = {}, maxDia = 5;
    bloques.forEach(function (b) { franjas[hhmm(b.hora_inicio) + ' - ' + hhmm(b.hora_fin)] = 1; if (b.dia > maxDia) maxDia = b.dia; });
    var cab = ['Hora']; for (var d = 1; d <= maxDia; d++) cab.push(DIAS[d]);
    var filas = [cab];
    Object.keys(franjas).sort().forEach(function (f) {
      var r = [f];
      for (var d = 1; d <= maxDia; d++) {
        r.push(bloques.filter(function (b) { return b.dia === d && hhmm(b.hora_inicio) + ' - ' + hhmm(b.hora_fin) === f; }).map(texto).join(' / '));
      }
      filas.push(r);
    });
    return filas;
  }
  async function pdfHorario(titulo, filas) {
    if (!global.jspdf) { alert('No se pudo cargar el generador de PDF'); return; }
    var cfg = await CB.cargarConfig(F2.sb), sello = await CB.selloDataURL(cfg.sello_url);
    var doc = new global.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    var y = CB.pdfEncabezado(doc, cfg, titulo + ' — Año lectivo ' + CB.periodo(), sello);
    doc.autoTable({ head: [filas[0]], body: filas.slice(1), startY: y + 2, theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2, valign: 'middle', halign: 'center' },
      headStyles: { fillColor: [31, 56, 100], textColor: 255 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 26 } } });
    doc.save(archivoSeguro(titulo) + '.pdf');
  }

  /* ---------------- Calendario (lectura) ---------------- */
  function htmlEventos(evs, borrar) {
    if (!evs.length) return '<div class="f2-vacio">No hay eventos registrados.</div>';
    var mes = '', h = '';
    evs.forEach(function (e) {
      var p = e.fecha_inicio.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
      var m = d.toLocaleDateString('es-EC', { month: 'long', year: 'numeric' });
      if (m !== mes) { mes = m; h += '<div class="f2-mes">' + esc(m) + '</div>'; }
      var t = TIPOS[e.tipo] || TIPOS.actividad;
      h += '<div class="f2-ev"><div class="d" style="background:' + t[2] + '"><b>' + (+p[2]) + '</b>' +
        d.toLocaleDateString('es-EC', { weekday: 'short' }) + '</div><div style="flex:1"><h4>' + t[0] + ' ' + esc(e.titulo) + '</h4><p>' +
        esc(t[1]) + (e.fecha_fin && e.fecha_fin !== e.fecha_inicio ? ' · hasta ' + esc(fechaTxt(e.fecha_fin)) : '') +
        (e.cursos ? ' · ' + esc(e.cursos.nombre) : '') + (e.dirigido !== 'todos' ? ' · solo ' + esc(e.dirigido) : '') +
        (e.descripcion ? '<br>' + esc(e.descripcion) : '') + '</p></div>' +
        (borrar ? '<div class="f2-noprint" style="display:flex;gap:4px;align-items:flex-start"><button class="f2-btn sec sm" onclick="F2.editarEvento(' + e.id + ')">✏️</button><button class="f2-btn del sm" onclick="F2.borrarEvento(' + e.id + ')">🗑️</button></div>' : '') +
        '</div>';
    });
    return h;
  }
  async function cargarEventos(cursoId, soloProximos) {
    var q = F2.sb.from('calendario').select('id,titulo,descripcion,fecha_inicio,fecha_fin,tipo,dirigido,curso_id,cursos(nombre)').order('fecha_inicio');
    if (soloProximos) q = q.gte('fecha_inicio', hoy());
    var r = await q;
    if (r.error) throw r.error;
    return (r.data || []).filter(function (e) { return !cursoId || !e.curso_id || e.curso_id === cursoId; });
  }
  async function verCalendario(contId, cursoId) {
    var c = $(contId); c.innerHTML = '<div class="f2-vacio">⏳ Cargando...</div>';
    try {
      var todos = $(contId + '-todos') && $(contId + '-todos').checked;
      var evs = await cargarEventos(cursoId, !todos);
      c.innerHTML = htmlEventos(evs, false);
    } catch (e) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(e)) + '</div>'; }
  }
  function seccionCalendario(id, cursoIdFn) {
    agregarSeccion(id, '<div class="f2-head"><div><h2>📅 Calendario escolar</h2><p>Feriados, exámenes, reuniones y actividades del año lectivo</p></div>' +
      '<label style="font-size:.8rem"><input type="checkbox" id="f2-cal-' + id + '-todos" onchange="F2._cal_' + id + '()"/> Ver también eventos pasados</label></div>' +
      '<div class="f2-card"><div id="f2-cal-' + id + '"></div></div>');
    F2['_cal_' + id] = function () { verCalendario('f2-cal-' + id, cursoIdFn ? cursoIdFn() : null); };
    ACCION[id] = F2['_cal_' + id];
  }

  /* =================================================================
     DOCENTE
     ================================================================= */
  async function iniciarDocente() {
    var u = (await F2.sb.auth.getUser()).data.user; F2.uid = u.id;
    var r = await F2.sb.from('docente_materia_curso').select('id,materia_id,curso_id,materias(id,nombre),cursos(id,nombre,orden)')
      .eq('docente_id', u.id).eq('activo', true);
    F2.asig = (r.data || []).sort(function (a, b) { return (a.cursos.orden - b.cursos.orden) || a.materias.nombre.localeCompare(b.materias.nombre); });
    agregarGrupo('Aula', [['f2-asis', '✅', 'Tomar asistencia'], ['f2-reu', '👪', 'Reuniones con padres'], ['f2-mihor', '🗓️', 'Mi horario'], ['f2-cal', '📅', 'Calendario']]);
    agregarSeccion('f2-asis',
      '<div class="f2-head"><div><h2>✅ Asistencia</h2><p>Marca a cada estudiante: P presente · A atraso · F falta · J falta justificada</p></div></div>' +
      '<div class="f2-card f2-row">' +
      '<div style="flex:1;min-width:220px"><label>Materia y curso</label><select class="f2-in" id="f2-a-asig" onchange="F2.cargarAsistencia()">' +
      F2.asig.map(function (a) { return '<option value="' + a.id + '">' + esc(a.materias.nombre + ' — ' + a.cursos.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Fecha</label><input type="date" class="f2-in" id="f2-a-fecha" value="' + hoy() + '" max="' + hoy() + '" onchange="F2.cargarAsistencia()"/></div>' +
      '<button class="f2-btn sec" onclick="F2.todosPresentes()">Todos presentes</button>' +
      '<button class="f2-btn ok" id="f2-a-guardar" onclick="F2.guardarAsistencia(this)">💾 Guardar asistencia</button></div>' +
      '<div id="f2-a-resumen" class="f2-stats"></div><div id="f2-a-lista"></div><div id="f2-a-msg" class="f2-aviso"></div>');
    agregarSeccion('f2-mihor', '<div class="f2-head"><div><h2>🗓️ Mi horario</h2><p>Año lectivo ' + esc(CB.periodo()) + '</p></div>' +
      '<div class="f2-row"><button class="f2-btn sec" onclick="F2.horarioDocentePDF()">📄 PDF</button></div></div><div class="f2-card" id="f2-mihor-c"></div>');
    seccionCalendario('f2-cal');
    ACCION['f2-asis'] = function () { if (!F2.cargado.asis) { F2.cargado.asis = 1; F2.cargarAsistencia(); } };
    ACCION['f2-mihor'] = horarioDocente;
    seccionReuniones();
  }

  /* ---------- Reuniones con los padres (docente) ---------- */
  var REU_EST = { pendiente: ['Esperando respuesta', '#b54708', '#fffaeb'], confirmada: ['Confirmó asistencia', '#15803d', '#ecfdf3'],
    otra_fecha: ['Pide otra fecha', '#b42318', '#fef3f2'], realizada: ['Realizada', '#475467', '#f2f4f7'], cancelada: ['Cancelada', '#98a2b3', '#f9fafb'] };
  F2.REU_EST = REU_EST;
  function fechaReu(f, h) {
    var d = new Date(f + 'T' + (h || '00:00'));
    return d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' }) + (h ? ', ' + String(h).slice(0, 5) : '');
  }
  F2.fechaReu = fechaReu;
  function seccionReuniones() {
    var cursos = {}; F2.asig.forEach(function (a) { cursos[a.curso_id] = a.cursos.nombre; });
    agregarSeccion('f2-reu',
      '<div class="f2-head"><div><h2>👪 Reuniones con padres</h2><p>Cite al representante. Le aparece al entrar al portal del estudiante y puede confirmar o pedir otra fecha.</p></div></div>' +
      '<div class="f2-card"><h3>Nueva citación</h3>' +
      '<div class="f2-row" style="margin-top:8px">' +
      '<div style="min-width:150px"><label>Curso</label><select class="f2-in" id="f2-r-curso" onchange="F2.reuEstudiantes()">' +
      Object.keys(cursos).map(function (id) { return '<option value="' + id + '">' + esc(cursos[id]) + '</option>'; }).join('') + '</select></div>' +
      '<div style="flex:1;min-width:220px"><label>Estudiante</label><select class="f2-in" id="f2-r-est"><option value="">Cargando…</option></select></div>' +
      '<div><label>Fecha</label><input type="date" class="f2-in" id="f2-r-fecha" min="' + hoy() + '" value="' + hoy() + '"/></div>' +
      '<div><label>Hora</label><input type="time" class="f2-in" id="f2-r-hora" value="07:30"/></div></div>' +
      '<div class="f2-row" style="margin-top:10px">' +
      '<div><label>Modalidad</label><select class="f2-in" id="f2-r-mod" onchange="F2.reuLugar()"><option>Presencial</option><option>Virtual</option></select></div>' +
      '<div style="flex:1;min-width:220px"><label id="f2-r-lugar-l">Lugar</label><input class="f2-in" id="f2-r-lugar" value="Colegio — sala de profesores" maxlength="200"/></div>' +
      '<div style="flex:2;min-width:260px"><label>Motivo</label><input class="f2-in" id="f2-r-motivo" maxlength="400" placeholder="Ej.: bajo rendimiento en Matemáticas, comportamiento, faltas"/></div></div>' +
      '<div class="f2-row" style="margin-top:12px;align-items:center;justify-content:space-between">' +
      '<label style="display:flex;gap:8px;align-items:center;font-size:.86rem;cursor:pointer"><input type="checkbox" id="f2-r-urg" checked style="width:17px;height:17px"/> <b style="color:#b42318">Urgente</b> (sale en rojo al representante)</label>' +
      '<button class="f2-btn" id="f2-r-btn" onclick="F2.crearReunion(this)">📨 Enviar citación</button></div>' +
      '<div id="f2-r-msg" class="f2-aviso"></div></div>' +
      '<div class="f2-card"><h3>Mis reuniones</h3><div id="f2-r-lista" style="margin-top:8px"><div class="f2-vacio">⏳ Cargando…</div></div></div>');
    ACCION['f2-reu'] = function () { if (!F2.cargado.reu) { F2.cargado.reu = 1; F2.reuEstudiantes(); } F2.listarReuniones(); };
  }
  F2.reuLugar = function () {
    var v = $('f2-r-mod').value === 'Virtual';
    $('f2-r-lugar-l').textContent = v ? 'Enlace (Zoom, Meet, Teams)' : 'Lugar';
    $('f2-r-lugar').value = v ? '' : 'Colegio — sala de profesores';
    $('f2-r-lugar').placeholder = v ? 'https://meet.google.com/...' : '';
  };
  F2.reuEstudiantes = async function () {
    var sel = $('f2-r-est'), cid = $('f2-r-curso').value;
    if (!cid) { sel.innerHTML = '<option value="">No tiene cursos asignados</option>'; return; }
    sel.innerHTML = '<option value="">Cargando…</option>';
    var re = await F2.sb.from('estudiantes').select('id,estado,activo,profiles(nombres,apellidos)').eq('curso_id', cid);
    var l = (re.data || []).filter(function (e) { return e.activo !== false && (e.estado || 'activo') === 'activo'; })
      .sort(function (x, y) { return nombre(x.profiles).localeCompare(nombre(y.profiles), 'es'); });
    sel.innerHTML = '<option value="">— Elija el estudiante —</option>' + l.map(function (e) { return '<option value="' + e.id + '">' + esc(nombre(e.profiles)) + '</option>'; }).join('');
  };
  F2.crearReunion = async function (btn) {
    var est = $('f2-r-est').value, fecha = $('f2-r-fecha').value, hora = $('f2-r-hora').value, motivo = $('f2-r-motivo').value.trim();
    if (!est) return aviso('f2-r-msg', 'Elija el estudiante.');
    if (!fecha || fecha < hoy()) return aviso('f2-r-msg', 'Elija una fecha de hoy en adelante.');
    if (!hora) return aviso('f2-r-msg', 'Elija la hora.');
    if (motivo.length < 3) return aviso('f2-r-msg', 'Escriba el motivo de la reunión.');
    var cid = Number($('f2-r-curso').value);
    var mats = F2.asig.filter(function (a) { return a.curso_id === cid; }).map(function (a) { return a.materias.nombre; });
    if (!F2.miNombre) { var rp = await F2.sb.from('profiles').select('nombres,apellidos').eq('id', F2.uid).maybeSingle(); F2.miNombre = rp.data ? ((rp.data.nombres || '') + ' ' + (rp.data.apellidos || '')).trim() : ''; }
    btn.disabled = true;
    var r = await F2.sb.from('reuniones').insert({
      estudiante_id: Number(est), periodo: CB.periodo(), fecha: fecha, hora: hora, modalidad: $('f2-r-mod').value,
      lugar: $('f2-r-lugar').value.trim() || null, motivo: motivo, urgente: $('f2-r-urg').checked,
      docente_nombre: F2.miNombre, materia: mats.join(', ')
    });
    btn.disabled = false;
    if (r.error) return aviso('f2-r-msg', faltaTabla(r.error));
    aviso('f2-r-msg', '✔ Citación enviada. El representante la verá al entrar al portal del estudiante.', true);
    $('f2-r-motivo').value = ''; $('f2-r-est').value = '';
    F2.listarReuniones();
  };
  F2.listarReuniones = async function () {
    var c = $('f2-r-lista'); if (!c) return;
    var r = await F2.sb.from('reuniones').select('id,fecha,hora,modalidad,lugar,motivo,urgente,estado,respuesta,estudiante_id,estudiantes(profiles(nombres,apellidos),cursos(nombre))')
      .eq('docente_id', F2.uid).order('fecha', { ascending: false }).order('hora', { ascending: false }).limit(200);
    if (r.error) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(r.error)) + '</div>'; return; }
    if (!r.data.length) { c.innerHTML = '<div class="f2-vacio">Todavía no ha citado a ningún representante.</div>'; return; }
    c.innerHTML = '<div class="f2-tw"><table class="f2-t"><thead><tr><th>Fecha</th><th>Estudiante</th><th>Motivo</th><th>Estado</th><th></th></tr></thead><tbody>' +
      r.data.map(function (x) {
        var e = REU_EST[x.estado] || REU_EST.pendiente, est = x.estudiantes || {};
        var abierta = ['pendiente', 'confirmada', 'otra_fecha'].indexOf(x.estado) >= 0;
        return '<tr><td style="white-space:nowrap">' + esc(fechaReu(x.fecha, x.hora)) + (x.urgente ? ' <b style="color:#b42318;font-size:.72rem">URGENTE</b>' : '') +
          '<br><small style="color:#667085">' + esc(x.modalidad + (x.lugar ? ' · ' + x.lugar : '')) + '</small></td>' +
          '<td>' + esc(nombre(est.profiles)) + '<br><small style="color:#667085">' + esc((est.cursos || {}).nombre || '') + '</small></td>' +
          '<td>' + esc(x.motivo) + '</td>' +
          '<td><span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:.74rem;font-weight:700;color:' + e[1] + ';background:' + e[2] + '">' + e[0] + '</span>' +
          (x.respuesta ? '<br><small style="color:#344054">“' + esc(x.respuesta) + '”</small>' : '') + '</td>' +
          '<td style="white-space:nowrap">' + (abierta ? '<button class="f2-btn sec sm" title="Marcar como realizada" onclick="F2.estadoReunion(' + x.id + ',\'realizada\')">✔ Realizada</button> ' +
            '<button class="f2-btn del sm" title="Cancelar" onclick="F2.estadoReunion(' + x.id + ',\'cancelada\')">✖</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  };
  F2.estadoReunion = async function (id, estado) {
    if (estado === 'cancelada' && !confirm('¿Cancelar esta reunión? El representante verá que se canceló.')) return;
    var r = await F2.sb.from('reuniones').update({ estado: estado }).eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    F2.listarReuniones();
  };
  var asisEstado = {}, asisEsts = [];
  F2.cargarAsistencia = async function () {
    var lista = $('f2-a-lista');
    var a = F2.asig.find(function (x) { return String(x.id) === $('f2-a-asig').value; });
    if (!a) { lista.innerHTML = '<div class="f2-vacio">No tienes materias asignadas.</div>'; return; }
    lista.innerHTML = '<div class="f2-vacio">⏳ Cargando estudiantes...</div>'; aviso('f2-a-msg', '');
    var fecha = $('f2-a-fecha').value || hoy();
    var re = await F2.sb.from('estudiantes').select('id,estado,activo,profiles(nombres,apellidos)').eq('curso_id', a.curso_id);
    asisEsts = (re.data || []).filter(function (e) { return (e.estado || (e.activo === false ? 'retirado' : 'activo')) === 'activo'; })
      .sort(function (x, y) { return nombre(x.profiles).localeCompare(nombre(y.profiles), 'es'); });
    var ra = await F2.sb.from('asistencia').select('estudiante_id,estado,observacion').eq('materia_id', a.materia_id).eq('curso_id', a.curso_id).eq('fecha', fecha);
    if (ra.error) { lista.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(ra.error)) + '</div>'; return; }
    var prev = {}; (ra.data || []).forEach(function (x) { prev[x.estudiante_id] = x; });
    asisEstado = {};
    asisEsts.forEach(function (e) { asisEstado[e.id] = { estado: prev[e.id] ? prev[e.id].estado : 'P', obs: prev[e.id] ? prev[e.id].observacion || '' : '' }; });
    F2.yaGuardada = (ra.data || []).length > 0;
    if (!asisEsts.length) { lista.innerHTML = '<div class="f2-vacio">No hay estudiantes activos en este curso.</div>'; pintarResumen(); return; }
    lista.innerHTML = '<div class="f2-tw"><table class="f2-t"><thead><tr><th class="c" style="width:40px">#</th><th>Estudiante</th><th class="c">Asistencia</th><th>Observación</th></tr></thead><tbody>' +
      asisEsts.map(function (e, i) {
        var s = asisEstado[e.id].estado;
        return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(nombre(e.profiles)) + '</td><td class="c"><div class="f2-seg" id="f2-seg-' + e.id + '">' +
          ['P', 'A', 'F', 'J'].map(function (k) { return '<button class="' + k + (s === k ? ' on' : '') + '" title="' + EST_TXT[k] + '" onclick="F2.marcar(' + e.id + ',\'' + k + '\')">' + k + '</button>'; }).join('') +
          '</div></td><td><input class="f2-in" style="width:100%" maxlength="200" value="' + esc(asisEstado[e.id].obs) + '" oninput="F2.obs(' + e.id + ',this.value)" placeholder="Opcional"/></td></tr>';
      }).join('') + '</tbody></table></div>';
    pintarResumen();
  };
  function pintarResumen() {
    var c = { P: 0, A: 0, F: 0, J: 0 };
    Object.keys(asisEstado).forEach(function (k) { c[asisEstado[k].estado]++; });
    $('f2-a-resumen').innerHTML = ['P', 'A', 'F', 'J'].map(function (k) { return '<div class="f2-stat"><b>' + c[k] + '</b><span>' + EST_TXT[k] + (k === 'J' ? 's' : k === 'P' ? 's' : 's') + '</span></div>'; }).join('') +
      '<div class="f2-stat"><b style="font-size:.95rem;padding-top:6px">' + (F2.yaGuardada ? '✔ Registrada' : '— Sin guardar') + '</b><span>Estado del día</span></div>';
  }
  F2.marcar = function (id, k) {
    asisEstado[id].estado = k;
    document.querySelectorAll('#f2-seg-' + id + ' button').forEach(function (b) { b.classList.toggle('on', b.classList.contains(k)); });
    pintarResumen();
  };
  F2.obs = function (id, v) { asisEstado[id].obs = v; };
  F2.todosPresentes = function () { Object.keys(asisEstado).forEach(function (id) { F2.marcar(+id, 'P'); }); };
  F2.guardarAsistencia = async function (btn) {
    var a = F2.asig.find(function (x) { return String(x.id) === $('f2-a-asig').value; });
    if (!a || !asisEsts.length) return;
    var fecha = $('f2-a-fecha').value;
    if (!fecha || fecha > hoy()) { aviso('f2-a-msg', 'Elige una fecha válida (no puede ser futura).'); return; }
    btn.disabled = true; var t = btn.textContent; btn.textContent = '⏳ Guardando...';
    var filas = asisEsts.map(function (e) {
      return { estudiante_id: e.id, curso_id: a.curso_id, materia_id: a.materia_id, fecha: fecha, docente_id: F2.uid,
               estado: asisEstado[e.id].estado, observacion: (asisEstado[e.id].obs || '').trim() || null, updated_at: new Date().toISOString() };
    });
    var r = await F2.sb.from('asistencia').upsert(filas, { onConflict: 'estudiante_id,materia_id,fecha' }).select('id');
    btn.disabled = false; btn.textContent = t;
    if (r.error) { aviso('f2-a-msg', 'No se guardó: ' + faltaTabla(r.error)); return; }
    if (!r.data || r.data.length !== filas.length) { aviso('f2-a-msg', 'No se guardó: no tienes permiso para este curso.'); return; }
    F2.yaGuardada = true; pintarResumen();
    aviso('f2-a-msg', '✔ Asistencia del ' + fechaTxt(fecha, true) + ' guardada (' + filas.length + ' estudiantes).', true);
  };
  var horDoc = [];
  async function horarioDocente() {
    var c = $('f2-mihor-c'); c.innerHTML = '<div class="f2-vacio">⏳ Cargando...</div>';
    var r = await F2.sb.from('horarios').select('id,dia,hora_inicio,hora_fin,aula,curso_id,materia_id,cursos(nombre),materias(nombre)')
      .eq('docente_id', F2.uid).eq('periodo', CB.periodo());
    if (r.error) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(r.error)) + '</div>'; return; }
    horDoc = r.data || [];
    c.innerHTML = cuadricula(horDoc, function (b) {
      return '<div class="blk"><b>' + esc(b.materias ? b.materias.nombre : '') + '</b><small>' + esc(b.cursos ? b.cursos.nombre : '') + (b.aula ? ' · ' + esc(b.aula) : '') + '</small></div>';
    });
  }
  F2.horarioDocentePDF = function () {
    if (!horDoc.length) { alert('No hay horario registrado'); return; }
    pdfHorario('Horario docente', filasHorarioExcel(horDoc, function (b) { return (b.materias ? b.materias.nombre : '') + '\n' + (b.cursos ? b.cursos.nombre : ''); }));
  };

  /* =================================================================
     ESTUDIANTE (y su representante)
     ================================================================= */
  async function iniciarEstudiante() {
    var u = (await F2.sb.auth.getUser()).data.user; F2.uid = u.id;
    var r = await F2.sb.from('estudiantes').select('id,curso_id,representante,telefono_rep,cursos(nombre)').eq('user_id', u.id).maybeSingle();
    F2.est = r.data;
    if (!F2.est) return;
    agregarGrupo('Mi colegio', [['f2-miasis', '✅', 'Mi asistencia'], ['f2-hor', '🗓️', 'Horario de clases'], ['f2-cal', '📅', 'Calendario'], ['f2-rep', '👨‍👩‍👧', 'Representante']]);
    agregarSeccion('f2-miasis', '<div class="f2-head"><div><h2>✅ Mi asistencia</h2><p>Año lectivo ' + esc(CB.periodo()) + '</p></div></div><div id="f2-miasis-c"><div class="f2-vacio">⏳ Cargando...</div></div>');
    agregarSeccion('f2-hor', '<div class="f2-head"><div><h2>🗓️ Horario de clases</h2><p>' + esc(F2.est.cursos ? F2.est.cursos.nombre : '') + ' · ' + esc(CB.periodo()) + '</p></div>' +
      '<div class="f2-row"><button class="f2-btn sec" onclick="F2.horarioEstPDF()">📄 PDF</button></div></div><div class="f2-card" id="f2-hor-c"></div>');
    seccionCalendario('f2-cal', function () { return F2.est.curso_id; });
    agregarSeccion('f2-rep', '<div class="f2-head"><div><h2>👨‍👩‍👧 Portal del representante</h2><p>Resumen para padres de familia: asistencia, notas, próximos eventos y comunicados</p></div>' +
      '<div class="f2-row f2-noprint"><button class="f2-btn sec" onclick="window.print()">🖨️ Imprimir resumen</button></div></div><div id="f2-rep-c"><div class="f2-vacio">⏳ Cargando...</div></div>');
    ACCION['f2-miasis'] = miAsistencia;
    ACCION['f2-hor'] = horarioEstudiante;
    ACCION['f2-rep'] = portalRepresentante;
  }
  async function datosAsistencia() {
    var r = await F2.sb.from('asistencia').select('fecha,estado,observacion,materia_id,materias(nombre)')
      .eq('estudiante_id', F2.est.id).eq('periodo', CB.periodo()).order('fecha', { ascending: false });
    if (r.error) throw r.error;
    var d = r.data || [], c = { P: 0, A: 0, F: 0, J: 0 }, porMat = {};
    d.forEach(function (x) {
      c[x.estado]++;
      var m = x.materias ? x.materias.nombre : 'Materia';
      porMat[m] = porMat[m] || { P: 0, A: 0, F: 0, J: 0 }; porMat[m][x.estado]++;
    });
    var total = d.length, pct = total ? Math.round((c.P + c.A) / total * 1000) / 10 : null;
    return { lista: d, c: c, total: total, pct: pct, porMat: porMat };
  }
  function statsAsis(A) {
    return '<div class="f2-stats">' +
      '<div class="f2-stat"><b>' + (A.pct === null ? '—' : A.pct + '%') + '</b><span>Asistencia</span></div>' +
      '<div class="f2-stat"><b>' + A.c.F + '</b><span>Faltas injustificadas</span></div>' +
      '<div class="f2-stat"><b>' + A.c.J + '</b><span>Faltas justificadas</span></div>' +
      '<div class="f2-stat"><b>' + A.c.A + '</b><span>Atrasos</span></div>' +
      '<div class="f2-stat"><b>' + A.total + '</b><span>Clases registradas</span></div></div>';
  }
  async function miAsistencia() {
    var c = $('f2-miasis-c');
    try {
      var A = await datosAsistencia();
      if (!A.total) { c.innerHTML = '<div class="f2-card f2-vacio">Tus docentes aún no han registrado asistencia este año.</div>'; return; }
      var mats = Object.keys(A.porMat).sort();
      var inc = A.lista.filter(function (x) { return x.estado !== 'P'; });
      c.innerHTML = statsAsis(A) +
        '<div class="f2-grid2"><div class="f2-card"><h3>Por materia</h3><div class="f2-tw"><table class="f2-t"><thead><tr><th>Materia</th><th class="c">F</th><th class="c">J</th><th class="c">A</th><th class="c">%</th></tr></thead><tbody>' +
        mats.map(function (m) { var x = A.porMat[m], t = x.P + x.A + x.F + x.J; return '<tr><td>' + esc(m) + '</td><td class="c">' + x.F + '</td><td class="c">' + x.J + '</td><td class="c">' + x.A + '</td><td class="c">' + (t ? Math.round((x.P + x.A) / t * 100) : 0) + '%</td></tr>'; }).join('') +
        '</tbody></table></div></div>' +
        '<div class="f2-card"><h3>Faltas y atrasos</h3>' + (inc.length ? '<div class="f2-tw" style="max-height:360px"><table class="f2-t"><thead><tr><th>Fecha</th><th>Materia</th><th class="c">Tipo</th></tr></thead><tbody>' +
        inc.map(function (x) { return '<tr><td>' + esc(fechaTxt(x.fecha)) + '</td><td>' + esc(x.materias ? x.materias.nombre : '') + (x.observacion ? '<br><small style="color:#6b7280">' + esc(x.observacion) + '</small>' : '') + '</td><td class="c"><span class="f2-pill f2-' + x.estado + '">' + EST_TXT[x.estado] + '</span></td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="f2-vacio">¡Sin faltas ni atrasos! 🎉</div>') + '</div></div>';
    } catch (e) { c.innerHTML = '<div class="f2-card f2-vacio">' + esc(faltaTabla(e)) + '</div>'; }
  }
  var horEst = [];
  async function horarioEstudiante() {
    var c = $('f2-hor-c'); c.innerHTML = '<div class="f2-vacio">⏳ Cargando...</div>';
    var r = await F2.sb.from('horarios').select('id,dia,hora_inicio,hora_fin,aula,materias(nombre)').eq('curso_id', F2.est.curso_id).eq('periodo', CB.periodo());
    if (r.error) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(r.error)) + '</div>'; return; }
    horEst = r.data || [];
    c.innerHTML = cuadricula(horEst, function (b) { return '<div class="blk"><b>' + esc(b.materias ? b.materias.nombre : '—') + '</b>' + (b.aula ? '<small>' + esc(b.aula) + '</small>' : '') + '</div>'; });
  }
  F2.horarioEstPDF = function () {
    if (!horEst.length) { alert('No hay horario registrado'); return; }
    pdfHorario('Horario ' + (F2.est.cursos ? F2.est.cursos.nombre : ''), filasHorarioExcel(horEst, function (b) { return (b.materias ? b.materias.nombre : '') + (b.aula ? ' (' + b.aula + ')' : ''); }));
  };
  async function portalRepresentante() {
    var c = $('f2-rep-c'); c.innerHTML = '<div class="f2-vacio">⏳ Cargando...</div>';
    var est = (await F2.sb.from('estudiantes').select('representante,telefono_rep').eq('id', F2.est.id).maybeSingle()).data || {};
    var perfil = (await F2.sb.from('profiles').select('nombres,apellidos,cedula,correo,telefono').eq('id', F2.uid).maybeSingle()).data || {};
    var A = null; try { A = await datosAsistencia(); } catch (e) {}
    var rn = await F2.sb.from('calificaciones').select('materia_id,trimestre,insumo1,insumo2,insumo3,insumo4,prueba,materias(nombre)')
      .eq('estudiante_id', F2.est.id).eq('periodo', CB.periodo());
    var rsup = await F2.sb.from('supletorios').select('materia_id,nota').eq('estudiante_id', F2.est.id).eq('periodo', CB.periodo());
    var sup = {}; (rsup.data || []).forEach(function (s) { sup[s.materia_id] = CB.num ? CB.num(s.nota) : parseFloat(s.nota); });
    var mats = {};
    (rn.data || []).forEach(function (n) {
      var m = mats[n.materia_id] = mats[n.materia_id] || { nombre: n.materias ? n.materias.nombre : '', t: [null, null, null], e: ['sin', 'sin', 'sin'] };
      var et = CB.estadoTrim(n); if (n.trimestre >= 1 && n.trimestre <= 3) { m.t[n.trimestre - 1] = et.total; m.e[n.trimestre - 1] = et.estado; }
    });
    var evs = []; try { evs = (await cargarEventos(F2.est.curso_id, true)).slice(0, 5); } catch (e) {}
    var rnot = await F2.sb.from('noticias').select('titulo,descripcion,fecha,icono').eq('activa', true).order('fecha', { ascending: false }).limit(5);
    var celda = function (m, i) { return m.e[i] === 'ok' ? '<span style="color:' + (m.t[i] < 7 ? '#b91c1c' : '#166534') + ';font-weight:700">' + m.t[i].toFixed(2) + '</span>' : (m.e[i] === 'incompleto' ? '<span style="color:#c2410c">Inc.</span>' : '—'); };
    var lista = Object.keys(mats).map(function (k) { return mats[k]; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
    var alertas = [];
    if (A && A.c.F >= 3) alertas.push('⚠️ Tiene ' + A.c.F + ' faltas injustificadas este año.');
    lista.forEach(function (m) { m.t.forEach(function (v, i) { if (v !== null && v < 7) alertas.push('⚠️ ' + m.nombre + ': ' + v.toFixed(2) + ' en el trimestre ' + (i + 1) + '.'); }); });
    c.innerHTML =
      '<div class="f2-grid2"><div class="f2-card"><h3>👤 Estudiante</h3><p style="font-size:.85rem;line-height:1.7;margin:0"><b>' + esc(nombre(perfil)) + '</b><br>Cédula: ' + esc(perfil.cedula || '') +
      '<br>Curso: ' + esc(F2.est.cursos ? F2.est.cursos.nombre : '') + ' · Año lectivo ' + esc(CB.periodo()) + '</p></div>' +
      '<div class="f2-card"><h3>👨‍👩‍👧 Representante</h3><p style="font-size:.85rem;line-height:1.7;margin:0">' +
      (est.representante ? '<b>' + esc(est.representante) + '</b>' : '<span style="color:#b45309">Sin registrar</span>') +
      '<br>Teléfono: ' + esc(est.telefono_rep || '—') + '<br>Correo de contacto: ' + esc(perfil.correo || '—') + '</p>' +
      '<button class="f2-btn sec sm f2-noprint" style="margin-top:8px" onclick="CB.abrirMiCuenta(F2.sb,{esEstudiante:true})">✏️ Actualizar datos del representante</button></div></div>' +
      (alertas.length ? '<div class="f2-card" style="border-color:#fca5a5;background:#fff7f7"><h3>Requiere atención</h3><p style="font-size:.82rem;line-height:1.7;margin:0">' + alertas.map(esc).join('<br>') + '</p></div>' : '') +
      '<h3 style="font-size:.95rem;margin:6px 0 8px">✅ Asistencia</h3>' + (A ? statsAsis(A) : '<div class="f2-card f2-vacio">Sin datos de asistencia</div>') +
      '<div class="f2-card"><h3>📊 Calificaciones ' + esc(CB.periodo()) + '</h3>' + (lista.length ?
        '<div class="f2-tw"><table class="f2-t"><thead><tr><th>Materia</th><th class="c">T1</th><th class="c">T2</th><th class="c">T3</th><th class="c">Promedio anual</th></tr></thead><tbody>' +
        lista.map(function (m) {
          var pa = CB.promAnual(m.t); var r = pa.prom === null ? '—' : '<b>' + pa.prom.toFixed(2) + '</b> · ' + esc(CB.resultado(pa.prom, sup[Object.keys(mats).find(function (k) { return mats[k] === m; })]));
          return '<tr><td>' + esc(m.nombre) + '</td><td class="c">' + celda(m, 0) + '</td><td class="c">' + celda(m, 1) + '</td><td class="c">' + celda(m, 2) + '</td><td class="c">' + r + '</td></tr>';
        }).join('') + '</tbody></table></div><p style="font-size:.72rem;color:#6b7280;margin:6px 0 0">“Inc.” = el docente aún no completa las notas de ese trimestre. El promedio anual aparece cuando los 3 trimestres están completos.</p>'
        : '<div class="f2-vacio">Aún no hay calificaciones registradas.</div>') + '</div>' +
      '<div class="f2-grid2"><div class="f2-card"><h3>📅 Próximos eventos</h3>' + htmlEventos(evs, false) + '</div>' +
      '<div class="f2-card"><h3>📢 Comunicados del colegio</h3>' + ((rnot.data || []).length ? (rnot.data || []).map(function (n) {
        return '<div class="f2-ev"><div style="font-size:1.4rem">' + esc(n.icono || '📢') + '</div><div><h4>' + esc(n.titulo) + '</h4><p>' + esc(n.fecha ? fechaTxt(n.fecha) : '') + (n.descripcion ? '<br>' + esc(n.descripcion) : '') + '</p></div></div>';
      }).join('') : '<div class="f2-vacio">Sin comunicados</div>') + '</div></div>';
  }

  /* =================================================================
     ADMIN
     ================================================================= */
  var A_cursos = [], A_mats = [], A_asig = [], A_docs = {};
  async function cargarBaseAdmin() {
    var rc = await F2.sb.from('cursos').select('id,nombre,nivel,orden,activo').order('orden');
    var rm = await F2.sb.from('materias').select('id,nombre,icono,activa').order('nombre');
    var ra = await F2.sb.from('docente_materia_curso').select('id,docente_id,materia_id,curso_id,activo');
    A_cursos = rc.data || []; A_mats = rm.data || []; A_asig = ra.data || [];
    var ids = {}; A_asig.forEach(function (a) { ids[a.docente_id] = 1; });
    var ru = await F2.sb.from('user_roles').select('user_id').eq('rol', 'docente');
    (ru.data || []).forEach(function (x) { ids[x.user_id] = 1; });
    var k = Object.keys(ids);
    if (k.length) {
      var rp = await F2.sb.from('profiles').select('id,nombres,apellidos').in('id', k);
      A_docs = {}; (rp.data || []).forEach(function (p) { A_docs[p.id] = p; });
      F2.docentesIds = (ru.data || []).map(function (x) { return x.user_id; });
    }
  }
  function nomCurso(id) { var c = A_cursos.find(function (x) { return x.id === id; }); return c ? c.nombre : ''; }
  function nomMat(id) { var m = A_mats.find(function (x) { return x.id === id; }); return m ? m.nombre : ''; }
  function optsCursos(sel, todos) {
    return (todos ? '<option value="">' + todos + '</option>' : '') + A_cursos.filter(function (c) { return c.activo !== false; }).map(function (c) {
      return '<option value="' + c.id + '"' + (String(sel) === String(c.id) ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('');
  }

  async function iniciarAdmin() {
    await cargarBaseAdmin();
    agregarGrupo('Organización escolar', [['f2-org', '🏫', 'Cursos y materias'], ['f2-horadm', '🗓️', 'Horarios'], ['f2-caladm', '📅', 'Calendario'],
      ['f2-asisadm', '✅', 'Asistencia'], ['f2-docs', '📜', 'Documentos y certificados']]);

    /* --- Cursos y materias --- */
    agregarSeccion('f2-org', '<div class="f2-head"><div><h2>🏫 Cursos, materias y asignaciones</h2><p>Al empezar cada año: revisa los cursos, crea o desactiva materias y asigna los docentes a cada curso.</p></div></div>' +
      '<div class="f2-grid2"><div class="f2-card"><h3>Cursos</h3><div class="f2-row" style="margin-bottom:10px">' +
      '<div style="flex:1"><label>Nombre</label><input class="f2-in" id="f2-c-nom" placeholder="Ej. Octavo A"/></div>' +
      '<div><label>Nivel</label><select class="f2-in" id="f2-c-niv"><option>EGB Superior</option><option>BGU</option><option>EGB Media</option><option>EGB Elemental</option><option>Inicial</option></select></div>' +
      '<div style="width:70px"><label>Orden</label><input class="f2-in" type="number" id="f2-c-ord" min="1"/></div>' +
      '<button class="f2-btn" onclick="F2.guardarCurso(this)">➕</button></div><input type="hidden" id="f2-c-id"/>' +
      '<p style="font-size:.72rem;color:#6b7280;margin:0 0 8px">El <b>orden</b> define a qué curso pasan al cerrar el año (1 → 2 → 3…). El último curso activo gradúa.</p><div id="f2-c-lista"></div><div id="f2-c-msg" class="f2-aviso"></div></div>' +
      '<div class="f2-card"><h3>Materias</h3><div class="f2-row" style="margin-bottom:10px">' +
      '<div style="flex:1"><label>Nombre</label><input class="f2-in" id="f2-m-nom" placeholder="Ej. Física"/></div>' +
      '<div style="width:70px"><label>Icono</label><input class="f2-in" id="f2-m-ico" placeholder="📘" maxlength="4"/></div>' +
      '<button class="f2-btn" onclick="F2.guardarMateria(this)">➕</button></div><input type="hidden" id="f2-m-id"/><div id="f2-m-lista"></div><div id="f2-m-msg" class="f2-aviso"></div></div></div>' +
      '<div class="f2-card"><h3>Asignaciones por curso (qué docente da cada materia)</h3><div class="f2-row" style="margin-bottom:10px">' +
      '<div><label>Curso</label><select class="f2-in" id="f2-as-curso" onchange="F2.verAsignaciones()"></select></div>' +
      '<div><label>Materia</label><select class="f2-in" id="f2-as-mat"></select></div>' +
      '<div><label>Docente</label><select class="f2-in" id="f2-as-doc"></select></div>' +
      '<button class="f2-btn" onclick="F2.asignar(this)">➕ Asignar</button></div><div id="f2-as-lista"></div><div id="f2-as-msg" class="f2-aviso"></div></div>');
    ACCION['f2-org'] = async function () { await cargarBaseAdmin(); pintarOrg(); };

    /* --- Horarios --- */
    agregarSeccion('f2-horadm', '<div class="f2-head"><div><h2>🗓️ Horarios de clase</h2><p>Año lectivo ' + esc(CB.periodo()) + ' · el sistema avisa si un docente o curso queda con dos clases a la misma hora</p></div>' +
      '<div class="f2-row"><button class="f2-btn sec" onclick="F2.horarioExcel()">📗 Excel</button><button class="f2-btn sec" onclick="F2.horarioPDF()">📄 PDF</button></div></div>' +
      '<div class="f2-card"><div class="f2-row">' +
      '<div><label>Curso</label><select class="f2-in" id="f2-h-curso" onchange="F2.verHorario()"></select></div>' +
      '<div><label>Día</label><select class="f2-in" id="f2-h-dia">' + [1, 2, 3, 4, 5, 6].map(function (d) { return '<option value="' + d + '">' + DIAS[d] + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Inicio</label><input type="time" class="f2-in" id="f2-h-ini" value="07:00"/></div>' +
      '<div><label>Fin</label><input type="time" class="f2-in" id="f2-h-fin" value="07:40"/></div>' +
      '<div style="min-width:220px"><label>Materia (docente)</label><select class="f2-in" id="f2-h-mat"></select></div>' +
      '<div style="width:110px"><label>Aula</label><input class="f2-in" id="f2-h-aula" placeholder="Opcional"/></div>' +
      '<button class="f2-btn" onclick="F2.agregarBloque(this)">➕ Agregar</button></div><div id="f2-h-msg" class="f2-aviso"></div></div>' +
      '<div class="f2-card" id="f2-h-grid"></div>');
    ACCION['f2-horadm'] = async function () { await cargarBaseAdmin(); if (!$('f2-h-curso').innerHTML) $('f2-h-curso').innerHTML = optsCursos(); F2.verHorario(); };

    /* --- Calendario --- */
    agregarSeccion('f2-caladm', '<div class="f2-head"><div><h2>📅 Calendario escolar</h2><p>Lo ven docentes y estudiantes (y representantes) en su panel</p></div></div>' +
      '<div class="f2-grid2"><div class="f2-card"><h3 id="f2-e-tit">Nuevo evento</h3><input type="hidden" id="f2-e-id"/>' +
      '<div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Título *</label><input class="f2-in" id="f2-e-titulo" placeholder="Ej. Exámenes del primer trimestre"/></div></div>' +
      '<div class="f2-row" style="margin-bottom:8px"><div><label>Desde *</label><input type="date" class="f2-in" id="f2-e-ini"/></div><div><label>Hasta</label><input type="date" class="f2-in" id="f2-e-fin"/></div>' +
      '<div><label>Tipo</label><select class="f2-in" id="f2-e-tipo">' + Object.keys(TIPOS).map(function (k) { return '<option value="' + k + '">' + TIPOS[k][0] + ' ' + TIPOS[k][1] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="f2-row" style="margin-bottom:8px"><div><label>Para</label><select class="f2-in" id="f2-e-dir"><option value="todos">Todos</option><option value="estudiantes">Estudiantes y docentes</option><option value="docentes">Solo docentes</option></select></div>' +
      '<div><label>Curso</label><select class="f2-in" id="f2-e-curso"></select></div></div>' +
      '<div class="f2-row" style="margin-bottom:10px"><div style="flex:1"><label>Descripción</label><textarea class="f2-in" id="f2-e-desc" rows="2"></textarea></div></div>' +
      '<div class="f2-row"><button class="f2-btn" onclick="F2.guardarEvento(this)">💾 Guardar</button><button class="f2-btn sec" onclick="F2.limpiarEvento()">Limpiar</button></div><div id="f2-e-msg" class="f2-aviso"></div></div>' +
      '<div class="f2-card"><h3>Eventos del año <label style="font-size:.74rem;font-weight:400;float:right"><input type="checkbox" id="f2-e-pasados" onchange="F2.listarEventos()"/> incluir pasados</label></h3><div id="f2-e-lista"></div></div></div>');
    ACCION['f2-caladm'] = function () { $('f2-e-curso').innerHTML = optsCursos('', 'Todo el colegio'); F2.listarEventos(); };

    /* --- Asistencia (reporte) --- */
    var d = new Date(), ini = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
    agregarSeccion('f2-asisadm', '<div class="f2-head"><div><h2>✅ Reporte de asistencia</h2><p>Resumen por estudiante en un rango de fechas. Pulsa un estudiante para ver el detalle y justificar faltas.</p></div>' +
      '<div class="f2-row"><button class="f2-btn sec" onclick="F2.asisExcel()">📗 Excel</button></div></div>' +
      '<div class="f2-card f2-row"><div><label>Curso</label><select class="f2-in" id="f2-r-curso"></select></div>' +
      '<div><label>Desde</label><input type="date" class="f2-in" id="f2-r-ini" value="' + ini + '"/></div><div><label>Hasta</label><input type="date" class="f2-in" id="f2-r-fin" value="' + hoy() + '"/></div>' +
      '<button class="f2-btn" onclick="F2.reporteAsistencia(this)">🔍 Ver reporte</button></div><div id="f2-r-res"></div><div id="f2-r-det"></div>');
    ACCION['f2-asisadm'] = function () { if (!$('f2-r-curso').innerHTML) $('f2-r-curso').innerHTML = optsCursos(); };

    /* --- Documentos --- */
    agregarSeccion('f2-docs', '<div class="f2-head"><div><h2>📜 Documentos y certificados</h2><p>Certificados de matrícula y promoción en PDF con el sello, firmas y un número de registro.</p></div></div>' +
      '<div class="f2-grid2"><div class="f2-card"><h3>Emitir un documento</h3><div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Buscar estudiante (apellido o cédula)</label>' +
      '<input class="f2-in" id="f2-d-buscar" oninput="F2.buscarEst()" placeholder="Escribe al menos 3 letras"/></div></div><div id="f2-d-res"></div></div>' +
      '<div class="f2-card"><h3>Datos para las firmas</h3><div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Rector(a)</label><input class="f2-in" id="f2-cfg-rector"/></div></div>' +
      '<div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Secretario(a)</label><input class="f2-in" id="f2-cfg-secretaria"/></div></div>' +
      '<div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Ciudad</label><input class="f2-in" id="f2-cfg-ciudad"/></div><div style="flex:1"><label>Código AMIE</label><input class="f2-in" id="f2-cfg-amie"/></div></div>' +
      '<div class="f2-row" style="margin-bottom:8px"><div style="flex:1"><label>Jornada (sale en el Cuadro final)</label><input class="f2-in" id="f2-cfg-jornada" placeholder="VESPERTINA"/></div></div>' +
      '<button class="f2-btn" onclick="F2.guardarFirmas(this)">💾 Guardar</button><div id="f2-cfg-msg" class="f2-aviso"></div></div></div>' +
      '<div class="f2-card"><h3>Últimos documentos emitidos</h3><div id="f2-d-hist"></div></div>');
    ACCION['f2-docs'] = async function () {
      var cfg = await CB.cargarConfig(F2.sb, true);
      ['rector', 'secretaria', 'ciudad', 'amie', 'jornada'].forEach(function (k) { $('f2-cfg-' + k).value = cfg[k] || ''; });
      historialDocs();
    };
  }

  /* --- Admin: cursos/materias/asignaciones --- */
  function pintarOrg() {
    $('f2-c-lista').innerHTML = '<div class="f2-tw"><table class="f2-t"><thead><tr><th class="c">Orden</th><th>Curso</th><th>Nivel</th><th class="c">Estado</th><th></th></tr></thead><tbody>' +
      A_cursos.map(function (c) {
        return '<tr' + (c.activo === false ? ' style="opacity:.5"' : '') + '><td class="c">' + c.orden + '</td><td>' + esc(c.nombre) + '</td><td>' + esc(c.nivel || '') + '</td><td class="c">' + (c.activo === false ? 'Inactivo' : 'Activo') + '</td>' +
          '<td style="white-space:nowrap"><button class="f2-btn sec sm" onclick="F2.editarCurso(' + c.id + ')">✏️</button> <button class="f2-btn sec sm" onclick="F2.activarCurso(' + c.id + ',' + (c.activo === false) + ')">' + (c.activo === false ? 'Activar' : 'Desactivar') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    $('f2-m-lista').innerHTML = '<div class="f2-tw" style="max-height:340px"><table class="f2-t"><thead><tr><th>Materia</th><th class="c">Estado</th><th></th></tr></thead><tbody>' +
      A_mats.map(function (m) {
        return '<tr' + (m.activa === false ? ' style="opacity:.5"' : '') + '><td>' + esc((m.icono || '📘') + ' ' + m.nombre) + '</td><td class="c">' + (m.activa === false ? 'Inactiva' : 'Activa') + '</td>' +
          '<td style="white-space:nowrap"><button class="f2-btn sec sm" onclick="F2.editarMateria(' + m.id + ')">✏️</button> <button class="f2-btn sec sm" onclick="F2.activarMateria(' + m.id + ',' + (m.activa === false) + ')">' + (m.activa === false ? 'Activar' : 'Desactivar') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    var sel = $('f2-as-curso').value; $('f2-as-curso').innerHTML = optsCursos(sel);
    $('f2-as-mat').innerHTML = A_mats.filter(function (m) { return m.activa !== false; }).map(function (m) { return '<option value="' + m.id + '">' + esc(m.nombre) + '</option>'; }).join('');
    $('f2-as-doc').innerHTML = (F2.docentesIds || []).filter(function (id) { return A_docs[id]; }).sort(function (a, b) { return nombre(A_docs[a]).localeCompare(nombre(A_docs[b]), 'es'); })
      .map(function (id) { return '<option value="' + id + '">' + esc(nombre(A_docs[id])) + '</option>'; }).join('');
    F2.verAsignaciones();
  }
  async function refrescarAdmin() { await cargarBaseAdmin(); pintarOrg(); if (typeof global.loadCursos === 'function') global.loadCursos(); if (typeof global.loadMaterias === 'function') global.loadMaterias(); }
  F2.guardarCurso = async function (btn) {
    var id = $('f2-c-id').value, nom = $('f2-c-nom').value.trim(), ord = parseInt($('f2-c-ord').value, 10);
    if (!nom) { aviso('f2-c-msg', 'Escribe el nombre del curso.'); return; }
    if (!ord) ord = (A_cursos.reduce(function (m, c) { return Math.max(m, c.orden || 0); }, 0)) + 1;
    var dato = { nombre: nom, nivel: $('f2-c-niv').value, orden: ord };
    btn.disabled = true;
    var r = id ? await F2.sb.from('cursos').update(dato).eq('id', id).select('id') : await F2.sb.from('cursos').insert(Object.assign({ activo: true }, dato)).select('id');
    btn.disabled = false;
    if (r.error || !r.data || !r.data.length) { aviso('f2-c-msg', 'No se guardó: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    $('f2-c-id').value = ''; $('f2-c-nom').value = ''; $('f2-c-ord').value = ''; btn.textContent = '➕';
    aviso('f2-c-msg', '✔ Curso guardado', true); refrescarAdmin();
  };
  F2.editarCurso = function (id) {
    var c = A_cursos.find(function (x) { return x.id === id; }); if (!c) return;
    $('f2-c-id').value = c.id; $('f2-c-nom').value = c.nombre; $('f2-c-ord').value = c.orden; $('f2-c-niv').value = c.nivel || 'EGB Superior';
    $('f2-c-nom').focus(); $('f2-c-nom').nextSibling; aviso('f2-c-msg', 'Editando "' + c.nombre + '". Cambia los datos y pulsa ➕ para guardar.', true);
  };
  F2.activarCurso = async function (id, activar) {
    if (!activar) {
      var r0 = await F2.sb.from('estudiantes').select('id', { count: 'exact', head: true }).eq('curso_id', id).eq('estado', 'activo');
      if (r0.count) { alert('Este curso tiene ' + r0.count + ' estudiante(s) activos. Cámbialos de curso antes de desactivarlo.'); return; }
    }
    var r = await F2.sb.from('cursos').update({ activo: activar }).eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    refrescarAdmin();
  };
  F2.guardarMateria = async function (btn) {
    var id = $('f2-m-id').value, nom = $('f2-m-nom').value.trim();
    if (!nom) { aviso('f2-m-msg', 'Escribe el nombre de la materia.'); return; }
    if (!id && A_mats.some(function (m) { return m.nombre.toLowerCase() === nom.toLowerCase(); })) { aviso('f2-m-msg', 'Esa materia ya existe.'); return; }
    var dato = { nombre: nom, icono: $('f2-m-ico').value.trim() || '📘' };
    btn.disabled = true;
    var r = id ? await F2.sb.from('materias').update(dato).eq('id', id).select('id') : await F2.sb.from('materias').insert(Object.assign({ activa: true }, dato)).select('id');
    btn.disabled = false;
    if (r.error || !r.data || !r.data.length) { aviso('f2-m-msg', 'No se guardó: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    $('f2-m-id').value = ''; $('f2-m-nom').value = ''; $('f2-m-ico').value = '';
    aviso('f2-m-msg', '✔ Materia guardada', true); refrescarAdmin();
  };
  F2.editarMateria = function (id) {
    var m = A_mats.find(function (x) { return x.id === id; }); if (!m) return;
    $('f2-m-id').value = m.id; $('f2-m-nom').value = m.nombre; $('f2-m-ico').value = m.icono || '';
    aviso('f2-m-msg', 'Editando "' + m.nombre + '". Pulsa ➕ para guardar.', true);
  };
  F2.activarMateria = async function (id, activar) {
    var r = await F2.sb.from('materias').update({ activa: activar }).eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    refrescarAdmin();
  };
  F2.verAsignaciones = function () {
    var cid = parseInt($('f2-as-curso').value, 10);
    var lista = A_asig.filter(function (a) { return a.curso_id === cid; }).sort(function (a, b) { return nomMat(a.materia_id).localeCompare(nomMat(b.materia_id), 'es'); });
    $('f2-as-lista').innerHTML = lista.length ? '<div class="f2-tw"><table class="f2-t"><thead><tr><th>Materia</th><th>Docente</th><th class="c">Estado</th><th></th></tr></thead><tbody>' +
      lista.map(function (a) {
        return '<tr' + (a.activo === false ? ' style="opacity:.5"' : '') + '><td>' + esc(nomMat(a.materia_id)) + '</td><td>' + esc(nombre(A_docs[a.docente_id])) + '</td><td class="c">' + (a.activo === false ? 'Inactiva' : 'Activa') + '</td>' +
          '<td><button class="f2-btn ' + (a.activo === false ? 'sec' : 'del') + ' sm" onclick="F2.toggleAsig(' + a.id + ',' + (a.activo === false) + ')">' + (a.activo === false ? 'Reactivar' : 'Quitar') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="f2-vacio">Este curso no tiene materias asignadas.</div>';
  };
  F2.asignar = async function (btn) {
    var cid = parseInt($('f2-as-curso').value, 10), mid = parseInt($('f2-as-mat').value, 10), did = $('f2-as-doc').value;
    if (!cid || !mid || !did) { aviso('f2-as-msg', 'Elige curso, materia y docente.'); return; }
    var ya = A_asig.find(function (a) { return a.curso_id === cid && a.materia_id === mid && a.activo !== false; });
    if (ya && ya.docente_id === did) { aviso('f2-as-msg', 'Esa asignación ya existe.'); return; }
    if (ya && !confirm(nomMat(mid) + ' en ' + nomCurso(cid) + ' ya la da ' + nombre(A_docs[ya.docente_id]) + '. ¿Reemplazar por ' + nombre(A_docs[did]) + '?')) return;
    btn.disabled = true;
    if (ya) await F2.sb.from('docente_materia_curso').update({ activo: false }).eq('id', ya.id);
    var ex = A_asig.find(function (a) { return a.curso_id === cid && a.materia_id === mid && a.docente_id === did; });
    var r = ex ? await F2.sb.from('docente_materia_curso').update({ activo: true }).eq('id', ex.id).select('id')
               : await F2.sb.from('docente_materia_curso').insert({ docente_id: did, materia_id: mid, curso_id: cid, activo: true }).select('id');
    btn.disabled = false;
    if (r.error || !r.data || !r.data.length) { aviso('f2-as-msg', 'No se guardó: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    aviso('f2-as-msg', '✔ Asignado', true); await cargarBaseAdmin(); F2.verAsignaciones();
    if (typeof global.loadDocentes === 'function') global.loadDocentes();
  };
  F2.toggleAsig = async function (id, activar) {
    var r = await F2.sb.from('docente_materia_curso').update({ activo: activar }).eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    await cargarBaseAdmin(); F2.verAsignaciones();
    if (typeof global.loadDocentes === 'function') global.loadDocentes();
  };

  /* --- Admin: horarios --- */
  var horAdm = [];
  F2.verHorario = async function () {
    var cid = parseInt($('f2-h-curso').value, 10), g = $('f2-h-grid');
    if (!cid) { g.innerHTML = '<div class="f2-vacio">Crea un curso primero.</div>'; return; }
    $('f2-h-mat').innerHTML = A_asig.filter(function (a) { return a.curso_id === cid && a.activo !== false; })
      .sort(function (a, b) { return nomMat(a.materia_id).localeCompare(nomMat(b.materia_id), 'es'); })
      .map(function (a) { return '<option value="' + a.materia_id + '|' + a.docente_id + '">' + esc(nomMat(a.materia_id) + ' (' + nombre(A_docs[a.docente_id]) + ')') + '</option>'; }).join('') +
      '<option value="0|">— Otra actividad (recreo, tutoría…) —</option>';
    g.innerHTML = '<div class="f2-vacio">⏳ Cargando...</div>';
    var r = await F2.sb.from('horarios').select('id,dia,hora_inicio,hora_fin,aula,materia_id,docente_id').eq('curso_id', cid).eq('periodo', CB.periodo());
    if (r.error) { g.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(r.error)) + '</div>'; return; }
    horAdm = r.data || [];
    g.innerHTML = cuadricula(horAdm, function (b) {
      return '<div class="blk"><button class="x" title="Quitar" onclick="F2.quitarBloque(' + b.id + ')">×</button><b>' + esc(b.materia_id ? nomMat(b.materia_id) : (b.aula || 'Actividad')) + '</b><small>' +
        esc(b.docente_id ? nombre(A_docs[b.docente_id]) : '') + (b.aula && b.materia_id ? ' · ' + esc(b.aula) : '') + '</small></div>';
    });
  };
  F2.agregarBloque = async function (btn) {
    var cid = parseInt($('f2-h-curso').value, 10), v = ($('f2-h-mat').value || '0|').split('|');
    var ini = $('f2-h-ini').value, fin = $('f2-h-fin').value;
    if (!cid || !ini || !fin) { aviso('f2-h-msg', 'Completa curso, hora de inicio y fin.'); return; }
    if (fin <= ini) { aviso('f2-h-msg', 'La hora de fin debe ser mayor que la de inicio.'); return; }
    if (v[0] === '0' && !$('f2-h-aula').value.trim()) { aviso('f2-h-msg', 'Para “otra actividad” escribe el nombre en el campo Aula (ej. Recreo).'); return; }
    btn.disabled = true;
    var r = await F2.sb.from('horarios').insert({ curso_id: cid, dia: parseInt($('f2-h-dia').value, 10), hora_inicio: ini, hora_fin: fin,
      materia_id: v[0] === '0' ? null : parseInt(v[0], 10), docente_id: v[1] || null, aula: $('f2-h-aula').value.trim() || null, periodo: CB.periodo() }).select('id');
    btn.disabled = false;
    if (r.error) { aviso('f2-h-msg', /duplicate|unique/i.test(r.error.message) ? 'Ya hay una clase que empieza a esa hora ese día.' : r.error.message); return; }
    aviso('f2-h-msg', '✔ Agregado', true);
    // siguiente franja: empieza donde terminó esta, misma duración
    var dur = (parseInt(fin.slice(0, 2), 10) * 60 + parseInt(fin.slice(3), 10)) - (parseInt(ini.slice(0, 2), 10) * 60 + parseInt(ini.slice(3), 10));
    var nf = parseInt(fin.slice(0, 2), 10) * 60 + parseInt(fin.slice(3), 10) + dur;
    $('f2-h-ini').value = fin; $('f2-h-fin').value = String(Math.floor(nf / 60) % 24).padStart(2, '0') + ':' + String(nf % 60).padStart(2, '0');
    F2.verHorario();
  };
  F2.quitarBloque = async function (id) {
    if (!confirm('¿Quitar esta clase del horario?')) return;
    var r = await F2.sb.from('horarios').delete().eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo quitar'); return; }
    F2.verHorario();
  };
  function textoBloqueAdm(b) { return (b.materia_id ? nomMat(b.materia_id) : (b.aula || 'Actividad')) + (b.docente_id ? ' — ' + nombre(A_docs[b.docente_id]) : ''); }
  F2.horarioExcel = async function () {
    var r = await F2.sb.from('horarios').select('curso_id,dia,hora_inicio,hora_fin,aula,materia_id,docente_id').eq('periodo', CB.periodo());
    if (r.error) { alert(faltaTabla(r.error)); return; }
    var cfg = await CB.cargarConfig(F2.sb);
    var hojas = A_cursos.filter(function (c) { return c.activo !== false; }).map(function (c) {
      var bs = (r.data || []).filter(function (b) { return b.curso_id === c.id; });
      if (!bs.length) return null;
      var f = filasHorarioExcel(bs, textoBloqueAdm);
      return { nombre: c.nombre, filas: [[cfg.nombre_colegio], ['Horario de clases — ' + c.nombre + ' — Año lectivo ' + CB.periodo()], []].concat(f), anchos: [14, 30, 30, 30, 30, 30, 30].slice(0, f[0].length) };
    }).filter(Boolean);
    if (!hojas.length) { alert('No hay horarios registrados'); return; }
    CB.excel('horarios_' + CB.periodo() + '.xlsx', hojas);
  };
  F2.horarioPDF = function () {
    if (!horAdm.length) { alert('Este curso no tiene horario'); return; }
    pdfHorario('Horario ' + nomCurso(parseInt($('f2-h-curso').value, 10)), filasHorarioExcel(horAdm, function (b) { return textoBloqueAdm(b).replace(' — ', '\n'); }));
  };

  /* --- Admin: calendario --- */
  var evAdm = [];
  F2.listarEventos = async function () {
    var c = $('f2-e-lista'); c.innerHTML = '<div class="f2-vacio">⏳</div>';
    try { evAdm = await cargarEventos(null, !$('f2-e-pasados').checked); c.innerHTML = htmlEventos(evAdm, true); }
    catch (e) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(e)) + '</div>'; }
  };
  F2.limpiarEvento = function () {
    ['id', 'titulo', 'ini', 'fin', 'desc'].forEach(function (k) { $('f2-e-' + k).value = ''; });
    $('f2-e-tipo').value = 'actividad'; $('f2-e-dir').value = 'todos'; $('f2-e-curso').value = ''; $('f2-e-tit').textContent = 'Nuevo evento';
  };
  F2.editarEvento = function (id) {
    var e = evAdm.find(function (x) { return x.id === id; }); if (!e) return;
    $('f2-e-id').value = e.id; $('f2-e-titulo').value = e.titulo; $('f2-e-ini').value = e.fecha_inicio; $('f2-e-fin').value = e.fecha_fin || '';
    $('f2-e-tipo').value = e.tipo; $('f2-e-dir').value = e.dirigido; $('f2-e-curso').value = e.curso_id || ''; $('f2-e-desc').value = e.descripcion || '';
    $('f2-e-tit').textContent = 'Editar evento';
  };
  F2.guardarEvento = async function (btn) {
    var dato = { titulo: $('f2-e-titulo').value.trim(), fecha_inicio: $('f2-e-ini').value, fecha_fin: $('f2-e-fin').value || null,
      tipo: $('f2-e-tipo').value, dirigido: $('f2-e-dir').value, curso_id: $('f2-e-curso').value ? parseInt($('f2-e-curso').value, 10) : null,
      descripcion: $('f2-e-desc').value.trim() || null };
    if (!dato.titulo || !dato.fecha_inicio) { aviso('f2-e-msg', 'Escribe el título y la fecha.'); return; }
    if (dato.fecha_fin && dato.fecha_fin < dato.fecha_inicio) { aviso('f2-e-msg', 'La fecha final no puede ser antes de la inicial.'); return; }
    var id = $('f2-e-id').value; btn.disabled = true;
    var r = id ? await F2.sb.from('calendario').update(dato).eq('id', id).select('id') : await F2.sb.from('calendario').insert(dato).select('id');
    btn.disabled = false;
    if (r.error || !r.data || !r.data.length) { aviso('f2-e-msg', 'No se guardó: ' + (r.error ? faltaTabla(r.error) : 'sin permiso')); return; }
    aviso('f2-e-msg', '✔ Evento guardado', true); F2.limpiarEvento(); F2.listarEventos();
  };
  F2.borrarEvento = async function (id) {
    if (!confirm('¿Eliminar este evento del calendario?')) return;
    var r = await F2.sb.from('calendario').delete().eq('id', id).select('id');
    if (r.error || !r.data.length) { alert('No se pudo eliminar'); return; }
    F2.listarEventos();
  };

  /* --- Admin: reporte de asistencia --- */
  var repAsis = null;
  F2.reporteAsistencia = async function (btn) {
    var cid = parseInt($('f2-r-curso').value, 10), ini = $('f2-r-ini').value, fin = $('f2-r-fin').value, c = $('f2-r-res');
    if (!cid || !ini || !fin) return;
    btn.disabled = true; c.innerHTML = '<div class="f2-card f2-vacio">⏳ Cargando...</div>'; $('f2-r-det').innerHTML = '';
    try {
      var re = await F2.sb.from('estudiantes').select('id,estado,activo,profiles(nombres,apellidos,cedula)').eq('curso_id', cid);
      var ests = (re.data || []).filter(function (e) { return (e.estado || 'activo') === 'activo'; }).sort(function (a, b) { return nombre(a.profiles).localeCompare(nombre(b.profiles), 'es'); });
      var rt = await CB.traerTodo(function () { return F2.sb.from('asistencia').select('id,estudiante_id,materia_id,fecha,estado,observacion').eq('curso_id', cid).gte('fecha', ini).lte('fecha', fin).order('fecha').order('id'); });
      if (rt.error) throw rt.error;
      var datos = rt.data || [];
      var por = {}; ests.forEach(function (e) { por[e.id] = { P: 0, A: 0, F: 0, J: 0, t: 0 }; });
      datos.forEach(function (x) { if (por[x.estudiante_id]) { por[x.estudiante_id][x.estado]++; por[x.estudiante_id].t++; } });
      repAsis = { cid: cid, ini: ini, fin: fin, ests: ests, por: por, datos: datos };
      var dias = {}; datos.forEach(function (x) { dias[x.fecha] = 1; });
      c.innerHTML = '<div class="f2-card"><h3>' + esc(nomCurso(cid)) + ' · ' + esc(fechaTxt(ini)) + ' al ' + esc(fechaTxt(fin)) + ' · ' + Object.keys(dias).length + ' día(s) con registro</h3>' +
        (ests.length ? '<div class="f2-tw"><table class="f2-t"><thead><tr><th class="c">#</th><th>Estudiante</th><th class="c">Clases</th><th class="c">Faltas</th><th class="c">Justif.</th><th class="c">Atrasos</th><th class="c">% Asist.</th></tr></thead><tbody>' +
        ests.map(function (e, i) {
          var p = por[e.id], pct = p.t ? Math.round((p.P + p.A) / p.t * 1000) / 10 : null;
          return '<tr style="cursor:pointer" onclick="F2.detalleAsis(' + e.id + ')"><td class="c">' + (i + 1) + '</td><td>' + esc(nombre(e.profiles)) + '</td><td class="c">' + p.t + '</td>' +
            '<td class="c">' + (p.F ? '<span class="f2-pill f2-F">' + p.F + '</span>' : 0) + '</td><td class="c">' + p.J + '</td><td class="c">' + p.A + '</td>' +
            '<td class="c" style="font-weight:700;color:' + (pct !== null && pct < 85 ? '#b91c1c' : '#166534') + '">' + (pct === null ? '—' : pct + '%') + '</td></tr>';
        }).join('') + '</tbody></table></div><p style="font-size:.72rem;color:#6b7280;margin:6px 0 0">En rojo: asistencia menor al 85%.</p>' : '<div class="f2-vacio">Sin estudiantes activos</div>') + '</div>';
    } catch (e) { c.innerHTML = '<div class="f2-card f2-vacio">' + esc(faltaTabla(e)) + '</div>'; }
    btn.disabled = false;
  };
  F2.detalleAsis = function (estId) {
    var e = repAsis.ests.find(function (x) { return x.id === estId; });
    var lista = repAsis.datos.filter(function (x) { return x.estudiante_id === estId && x.estado !== 'P'; });
    $('f2-r-det').innerHTML = '<div class="f2-card"><h3>Detalle: ' + esc(nombre(e.profiles)) + '</h3>' + (lista.length ?
      '<div class="f2-tw"><table class="f2-t"><thead><tr><th>Fecha</th><th>Materia</th><th class="c">Tipo</th><th>Observación</th><th></th></tr></thead><tbody>' +
      lista.map(function (x) {
        return '<tr><td>' + esc(fechaTxt(x.fecha)) + '</td><td>' + esc(nomMat(x.materia_id)) + '</td><td class="c"><span class="f2-pill f2-' + x.estado + '">' + EST_TXT[x.estado] + '</span></td><td>' + esc(x.observacion || '') + '</td>' +
          '<td>' + (x.estado === 'F' ? '<button class="f2-btn sec sm" onclick="F2.justificar(' + x.id + ',' + estId + ')">Justificar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="f2-vacio">Sin faltas ni atrasos en este rango.</div>') + '</div>';
    $('f2-r-det').scrollIntoView({ behavior: 'smooth' });
  };
  F2.justificar = async function (id, estId) {
    var motivo = prompt('Motivo de la justificación (certificado médico, calamidad, etc.):');
    if (motivo === null) return;
    var r = await F2.sb.from('asistencia').update({ estado: 'J', observacion: ('Justificada: ' + motivo).trim(), updated_at: new Date().toISOString() }).eq('id', id).select('id,estado,observacion');
    if (r.error || !r.data.length) { alert('No se pudo justificar'); return; }
    var x = repAsis.datos.find(function (d) { return d.id === id; }); x.estado = 'J'; x.observacion = r.data[0].observacion;
    var p = repAsis.por[estId]; p.F--; p.J++;
    F2.detalleAsis(estId);
  };
  F2.asisExcel = async function () {
    if (!repAsis) { alert('Primero pulsa “Ver reporte”'); return; }
    var cfg = await CB.cargarConfig(F2.sb);
    var resumen = [[cfg.nombre_colegio], ['Reporte de asistencia — ' + nomCurso(repAsis.cid) + ' — del ' + fechaTxt(repAsis.ini) + ' al ' + fechaTxt(repAsis.fin)], [],
      ['#', 'Estudiante', 'Cédula', 'Clases registradas', 'Faltas', 'Justificadas', 'Atrasos', '% Asistencia']];
    repAsis.ests.forEach(function (e, i) { var p = repAsis.por[e.id]; resumen.push([i + 1, nombre(e.profiles), (e.profiles || {}).cedula || '', p.t, p.F, p.J, p.A, p.t ? Math.round((p.P + p.A) / p.t * 1000) / 10 : '']); });
    var nomE = {}; repAsis.ests.forEach(function (e) { nomE[e.id] = nombre(e.profiles); });
    var det = [[cfg.nombre_colegio], ['Faltas y atrasos — ' + nomCurso(repAsis.cid)], [], ['Fecha', 'Estudiante', 'Materia', 'Tipo', 'Observación']];
    repAsis.datos.filter(function (x) { return x.estado !== 'P' && nomE[x.estudiante_id]; }).forEach(function (x) { det.push([x.fecha, nomE[x.estudiante_id], nomMat(x.materia_id), EST_TXT[x.estado], x.observacion || '']); });
    CB.excel('asistencia_' + nomCurso(repAsis.cid) + '_' + repAsis.ini + '_' + repAsis.fin + '.xlsx',
      [{ nombre: 'Resumen', filas: resumen, anchos: [5, 34, 13, 11, 9, 11, 9, 12] }, { nombre: 'Detalle', filas: det, anchos: [12, 34, 24, 13, 36] }]);
  };

  /* --- Admin: documentos y certificados --- */
  F2.guardarFirmas = async function (btn) {
    var filas = ['rector', 'secretaria', 'ciudad', 'amie', 'jornada'].map(function (k) { return { clave: k, valor: $('f2-cfg-' + k).value.trim() || null, updated_at: new Date().toISOString() }; });
    btn.disabled = true;
    var r = await F2.sb.from('configuracion').upsert(filas, { onConflict: 'clave' }).select('clave');
    btn.disabled = false;
    if (r.error || !r.data || !r.data.length) { aviso('f2-cfg-msg', 'No se guardó: ' + (r.error ? r.error.message : 'sin permiso')); return; }
    await CB.cargarConfig(F2.sb, true);
    aviso('f2-cfg-msg', '✔ Guardado', true);
  };
  F2.buscarEst = function () {
    var q = $('f2-d-buscar').value.trim().toLowerCase(), c = $('f2-d-res');
    if (q.length < 3) { c.innerHTML = ''; return; }
    var lista = (global.estudiantes || []).filter(function (e) {
      var p = e.profiles || {}; return nombre(p).toLowerCase().indexOf(q) >= 0 || (p.cedula || '').indexOf(q) >= 0;
    }).slice(0, 8);
    c.innerHTML = lista.length ? lista.map(function (e) {
      return '<div class="f2-doc" onclick="F2.documentos(' + e.id + ')"><div class="i">🎓</div><div><b>' + esc(nombre(e.profiles)) + '</b><span>' + esc((e.profiles || {}).cedula || '') + ' · ' + esc(e.cursos ? e.cursos.nombre : '') + '</span></div></div>';
    }).join('') : '<div class="f2-vacio">Sin resultados</div>';
  };
  F2.documentos = function (estId) {
    var e = (global.estudiantes || []).find(function (x) { return x.id === estId; }); if (!e) return;
    var per = global.periodoVista || CB.periodo();
    var m = document.createElement('div'); m.className = 'f2-modal'; m.id = 'f2-modal-doc';
    m.innerHTML = '<div><h3 style="margin:0 0 4px">📜 Documentos</h3><p style="font-size:.8rem;color:#6b7280;margin:0 0 12px">' + esc(nombre(e.profiles)) + ' · Año lectivo <b>' + esc(per) + '</b> (cámbialo arriba a la derecha)</p>' +
      '<div class="f2-doc" onclick="F2.certificado(' + estId + ',\'matricula\')"><div class="i">🏫</div><div><b>Certificado de matrícula</b><span>Certifica que está matriculado en su curso en ' + esc(per) + '</span></div></div>' +
      '<div class="f2-doc" onclick="F2.certificado(' + estId + ',\'promocion\')"><div class="i">🎓</div><div><b>Certificado de promoción</b><span>Solo si aprobó todas las materias de ' + esc(per) + '</span></div></div>' +
      '<div class="f2-doc" onclick="libretaEstudiante(' + estId + ',\'pdf\')"><div class="i">📄</div><div><b>Libreta de calificaciones (PDF)</b><span>Notas por trimestre, promedio y supletorio</span></div></div>' +
      '<div style="text-align:right;margin-top:10px"><button class="f2-btn sec" onclick="document.getElementById(\'f2-modal-doc\').remove()">Cerrar</button></div></div>';
    m.addEventListener('click', function (ev) { if (ev.target === m) m.remove(); });
    document.body.appendChild(m);
  };
  function cualitativa(p) {
    if (p >= 9) return 'Domina los aprendizajes requeridos';
    if (p >= 7) return 'Alcanza los aprendizajes requeridos';
    if (p > 4) return 'Está próximo a alcanzar los aprendizajes requeridos';
    return 'No alcanza los aprendizajes requeridos';
  }
  function numLetras(n) {
    var U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
             'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco',
             'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
    var D = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta', 6: 'sesenta', 7: 'setenta', 8: 'ochenta', 9: 'noventa' };
    function w(x) { if (x < 30) return U[x]; var d = Math.floor(x / 10), u = x % 10; return D[d] + (u ? ' y ' + U[u] : ''); }
    var c = Math.round(n * 100), e = Math.floor(c / 100), d = c % 100;
    return w(e) + ' coma ' + (d < 10 && d > 0 ? 'cero ' + U[d] : w(d));
  }
  function archivoSeguro(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\-\. ]/g, '_'); }
  F2.certificado = async function (estId, tipo) {
    var e = (global.estudiantes || []).find(function (x) { return x.id === estId; }); if (!e) return;
    if (!global.jspdf) { alert('No se pudo cargar el generador de PDF'); return; }
    var per = global.periodoVista || CB.periodo(), p = e.profiles || {};
    var cfg = await CB.cargarConfig(F2.sb, true), sello = await CB.selloDataURL(cfg.sello_url);
    var cursoId = null, d = null, R = null;
    try { d = await global.datosEstudiante(estId, per); cursoId = d.cursoId; } catch (err) {}
    if (!cursoId && per === CB.periodo()) cursoId = e.curso_id;
    var cursoNom = cursoId ? (global.cursoNombre ? global.cursoNombre(cursoId) : nomCurso(cursoId)) : null;
    if (!cursoNom) { alert('No se encontró el curso de ' + nombre(p) + ' en ' + per + '.'); return; }
    var siguiente = null;
    if (tipo === 'promocion') {
      if (!d || !d.mats.length) { alert('No hay calificaciones de ' + per + ' para este estudiante.'); return; }
      R = global.resumenEstudiante(d, estId);
      if (R.nInc || R.noAprob.length || R.pend.length || R.promGral === null) {
        alert('No se puede emitir el certificado de promoción:\n' +
          (R.nInc ? '• Notas incompletas en: ' + R.incMats.join(', ') + '\n' : '') +
          (R.pend.length ? '• Pendiente de supletorio: ' + R.pend.join(', ') + '\n' : '') +
          (R.noAprob.length ? '• No aprobó: ' + R.noAprob.join(', ') + '\n' : ''));
        return;
      }
      var cs = (global.cursos && global.cursos.length ? global.cursos : A_cursos).slice().sort(function (a, b) { return a.orden - b.orden; });
      var actual = cs.find(function (c) { return c.id === cursoId; });
      siguiente = actual ? cs.find(function (c) { return c.orden > actual.orden && c.activo !== false; }) : null;
    }
    // número de registro
    var codigo = 'CB-' + (tipo === 'matricula' ? 'MAT' : 'PRO') + '-' + per + '-';
    var rd = await F2.sb.from('documentos_emitidos').insert({ tipo: tipo, estudiante_id: estId, periodo: per, codigo: codigo + Date.now(),
      detalle: { curso: cursoNom, promedio: R ? R.promGral : null } }).select('id').single();
    if (!rd.error && rd.data) {
      codigo += String(rd.data.id).padStart(5, '0');
      await F2.sb.from('documentos_emitidos').update({ codigo: codigo }).eq('id', rd.data.id);
    } else codigo += String(Date.now()).slice(-6);

    var doc = new global.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = doc.internal.pageSize.getWidth();
    var y = CB.pdfEncabezado(doc, cfg, (cfg.amie ? 'Código AMIE ' + cfg.amie + ' · ' : '') + 'Año lectivo ' + per, sello) + 14;
    doc.setTextColor(31, 56, 100); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
    doc.text(tipo === 'matricula' ? 'CERTIFICADO DE MATRÍCULA' : 'CERTIFICADO DE PROMOCIÓN', W / 2, y, { align: 'center' });
    doc.setFontSize(8); doc.setTextColor(120); doc.setFont('helvetica', 'normal');
    doc.text('N.º ' + codigo, W / 2, y + 6, { align: 'center' });
    y += 20;
    doc.setTextColor(30); doc.setFontSize(11.5);
    var firmante = cfg.secretaria ? 'El/La suscrito(a), ' + cfg.secretaria + ', Secretario(a) del ' : 'La Secretaría del ';
    var col = (cfg.nombre_colegio || 'Colegio Charles Babbage');
    var txt1 = firmante + col + ', en legal y debida forma,';
    var nom = nombre(p).toUpperCase();
    var cuerpo;
    if (tipo === 'matricula') {
      cuerpo = 'que el/la estudiante ' + nom + ', con cédula de identidad N.º ' + (p.cedula || '—') + ', se encuentra legalmente matriculado(a) en ' +
        cursoNom.toUpperCase() + ' de este plantel, para el año lectivo ' + per + '.';
    } else {
      cuerpo = 'que el/la estudiante ' + nom + ', con cédula de identidad N.º ' + (p.cedula || '—') + ', cursó y APROBÓ ' + cursoNom.toUpperCase() +
        ' en el año lectivo ' + per + ', con un promedio general de ' + R.promGral.toFixed(2) + ' (' + numLetras(R.promGral) + ') sobre diez, equivalente a "' +
        cualitativa(R.promGral) + '"' + (siguiente ? ', por lo que es PROMOVIDO(A) a ' + siguiente.nombre.toUpperCase() + '.' : ', culminando así este nivel de estudios.');
    }
    var mx = 25, ancho = W - 2 * mx;
    doc.splitTextToSize(txt1, ancho).forEach(function (l) { doc.text(l, mx, y); y += 6.5; });
    y += 4; doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('CERTIFICA:', W / 2, y, { align: 'center' }); y += 10;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11.5);
    doc.splitTextToSize(cuerpo, ancho).forEach(function (l) { doc.text(l, mx, y, { maxWidth: ancho, align: 'justify' }); y += 6.5; });
    if (tipo === 'promocion') {
      y += 4;
      doc.autoTable({ startY: y, margin: { left: mx, right: mx }, theme: 'grid', styles: { fontSize: 8.5, cellPadding: 1.6 },
        headStyles: { fillColor: [31, 56, 100], textColor: 255 }, head: [['Asignatura', 'Promedio', 'Resultado']],
        body: d.mats.map(function (m, i) { var r = R.mats[i]; var nota = (r.supl !== null && r.supl !== undefined && !isNaN(r.supl) && r.prom < 7) ? r.supl : r.prom; return [m.nombre, (nota !== null && nota !== undefined) ? Number(nota).toFixed(2) : '', r.resultado]; }),
        columnStyles: { 1: { halign: 'center', cellWidth: 28 }, 2: { halign: 'center', cellWidth: 40 } } });
      y = doc.lastAutoTable.finalY + 8;
    } else y += 6;
    doc.splitTextToSize('Es todo cuanto puedo certificar en honor a la verdad, facultando al interesado(a) hacer uso del presente documento en lo que estime conveniente.', ancho)
      .forEach(function (l) { doc.text(l, mx, y); y += 6.5; });
    y += 6;
    var f = new Date();
    doc.text((cfg.ciudad ? cfg.ciudad + ', ' : '') + f.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' }), W - mx, y, { align: 'right' });
    // firmas
    y = Math.max(y + 34, 228);
    if (y > 262) { doc.addPage(); y = 60; }
    doc.setDrawColor(90); doc.setLineWidth(0.3);
    doc.line(mx + 5, y, mx + 70, y); doc.line(W - mx - 70, y, W - mx - 5, y);
    if (sello) { try { doc.addImage(sello, 'PNG', W / 2 - 16, y - 26, 32, 32); } catch (er) {} }
    doc.setFontSize(9.5); doc.setFont('helvetica', 'bold');
    doc.text(cfg.rector || ' ', mx + 37.5, y + 5, { align: 'center' }); doc.text(cfg.secretaria || ' ', W - mx - 37.5, y + 5, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text('RECTOR(A)', mx + 37.5, y + 10, { align: 'center' }); doc.text('SECRETARIO(A)', W - mx - 37.5, y + 10, { align: 'center' });
    doc.setFontSize(7); doc.setTextColor(140);
    doc.text('Documento N.º ' + codigo + ' · generado el ' + f.toLocaleString('es-EC'), W / 2, 290, { align: 'center' });
    doc.save(archivoSeguro((tipo === 'matricula' ? 'certificado_matricula_' : 'certificado_promocion_') + (p.apellidos || '') + '_' + per + '.pdf'));
    var md = $('f2-modal-doc'); if (md) md.remove();
    if ($('f2-d-hist')) historialDocs();
  };
  async function historialDocs() {
    var c = $('f2-d-hist'); if (!c) return;
    var r = await F2.sb.from('documentos_emitidos').select('codigo,tipo,periodo,created_at,estudiante_id,detalle').order('created_at', { ascending: false }).limit(15);
    if (r.error) { c.innerHTML = '<div class="f2-vacio">' + esc(faltaTabla(r.error)) + '</div>'; return; }
    var nomE = {}; (global.estudiantes || []).forEach(function (e) { nomE[e.id] = nombre(e.profiles); });
    c.innerHTML = (r.data || []).length ? '<div class="f2-tw"><table class="f2-t"><thead><tr><th>N.º</th><th>Tipo</th><th>Estudiante</th><th>Curso</th><th>Fecha</th></tr></thead><tbody>' +
      r.data.map(function (x) { return '<tr><td>' + esc(x.codigo) + '</td><td>' + (x.tipo === 'matricula' ? 'Matrícula' : 'Promoción') + '</td><td>' + esc(nomE[x.estudiante_id] || '') + '</td><td>' + esc((x.detalle || {}).curso || '') + '</td><td>' + esc(new Date(x.created_at).toLocaleDateString('es-EC')) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : '<div class="f2-vacio">Aún no se han emitido documentos.</div>';
  }

  /* ---------------- Inicio ---------------- */
  F2.iniciar = async function (rol, sb) {
    if (F2.rol) return;
    F2.rol = rol; F2.sb = sb;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    try {
      if (rol === 'docente') await iniciarDocente();
      else if (rol === 'estudiante') await iniciarEstudiante();
      else if (rol === 'admin') await iniciarAdmin();
    } catch (e) { console.error('fase2', e); }
  };
  global.F2 = F2;
})(window);
