/* =====================================================================
   actividades.js — Actividades dentro de cada insumo (docente)
   El docente abre un insumo, crea las actividades que quiera (título y
   fecha se ponen solos y se pueden cambiar) y escribe las notas. Se
   guardan solas y la base pasa el promedio al insumo.
   Necesita: comun.js y supabase/09_actividades_insumos.sql
   ===================================================================== */
(function (global) {
  'use strict';

  var ACT = {};
  var esc = CB.esc;
  var cfg = null;          // { sb, contexto(), antesDeAbrir(), alCerrar() }
  var cuenta = {};         // insumo -> cuántas actividades tiene
  var ctx = null;          // materia, curso y trimestre del cuadro abierto
  var insumo = null;
  var acts = [];           // actividades del cuadro abierto
  var notas = {};          // 'actividad-estudiante' -> nota
  var pendientes = {};     // 'actividad-estudiante' -> nota escrita que falta guardar
  var datosPend = {};      // actividad -> true si cambió su título o fecha
  var reloj = null, enCurso = null, falla = '';
  var dlg = null;

  var css =
    '.ins-btn{margin-top:4px;padding:3px 8px;border:1px solid #d0d5dd;border-radius:6px;background:#fff;color:#8f1820;font:600 .7rem inherit;font-family:inherit;letter-spacing:0;text-transform:none;cursor:pointer;white-space:nowrap}' +
    '.ins-btn:hover{border-color:#b3202a;background:#fdf0ef}' +
    '.ins-ayuda{font-size:.8rem;color:#667085;margin:0 0 12px}' +
    '.grade-input[readonly]{background:#f0f1f3;border-style:dashed;cursor:default}' +
    '.act-dlg{margin:auto;width:min(1080px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:14px;background:#fff;color:#1d2330;box-shadow:0 20px 48px -12px rgba(16,24,40,.35);overflow:hidden}' +
    '.act-dlg[open]{display:flex;flex-direction:column}' +
    '.act-dlg::backdrop{background:rgba(16,24,40,.45)}' +
    '.act-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:18px 20px 12px}' +
    '.act-cab h3{margin:0;font-size:1.15rem;font-weight:800;letter-spacing:-.01em}.act-cab p{margin:2px 0 0;font-size:.8rem;color:#667085}' +
    '.act-cuerpo{overflow:auto;border-top:1px solid #e4e7ec;border-bottom:1px solid #e4e7ec;flex:1 1 auto;min-height:0}' +
    '.act-cuerpo table{width:auto;min-width:100%;border-collapse:separate;border-spacing:0}' +
    '.act-dlg .act-cuerpo th,.act-dlg .act-cuerpo td{text-align:center}' +
    '.act-cuerpo th,.act-cuerpo td{border-bottom:1px solid #e4e7ec;background:#fff;padding:7px 10px;vertical-align:middle}' +
    '.act-cuerpo thead th{position:sticky;top:0;z-index:2;background:#f9fafb;vertical-align:bottom;text-transform:none;letter-spacing:0}' +
    '.act-dlg .act-cuerpo tr .act-est{text-align:left}' +
    '.act-cuerpo .act-est{position:sticky;left:0;z-index:1;min-width:180px;max-width:240px;font-size:.84rem;border-right:1px solid #e4e7ec;white-space:normal}' +
    '.act-cuerpo thead .act-est{z-index:3}' +
    '.act-cuerpo .act-prom{font-weight:700;min-width:84px}' +
    '.act-col{display:flex;flex-direction:column;gap:5px;width:158px;margin:0 auto}' +
    '.act-col input{width:100%;padding:6px 8px;border:1px solid #d0d5dd;border-radius:7px;background:#fff;color:#1d2330;font:600 .8rem inherit;font-family:inherit}' +
    '.act-col input[type=date]{font-weight:400;font-size:.76rem;color:#667085}' +
    '.act-borrar{align-self:center;border:0;background:none;color:#667085;font:inherit;font-size:.72rem;text-decoration:underline;cursor:pointer;padding:2px 6px}.act-borrar:hover{color:#b42318}' +
    '.act-conf{font-size:.74rem;font-weight:500;color:#b42318;white-space:normal}' +
    '.act-conf button{margin:4px 3px 0;padding:4px 9px;border-radius:6px;border:1px solid #d0d5dd;background:#fff;font:600 .72rem inherit;font-family:inherit;cursor:pointer}.act-conf button.si{background:#b42318;border-color:#b42318;color:#fff}' +
    '.act-dlg .grade-input{width:72px}' +
    '.act-vacio{padding:44px 24px;text-align:center;color:#667085;font-size:.88rem;line-height:1.6}' +
    '.act-pie{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 20px;flex-wrap:wrap}' +
    '.act-msg{font-size:.8rem;color:#667085}.act-msg.err{color:#b42318;font-weight:600}.act-msg.ok{color:#15803d}' +
    '@media(max-width:640px){.act-cab,.act-pie{padding-left:14px;padding-right:14px}.act-cuerpo .act-est{min-width:118px;max-width:118px;font-size:.78rem}.act-cuerpo th,.act-cuerpo td{padding:6px 7px}.act-col{width:132px}.act-col input,.act-dlg .grade-input{font-size:16px}}';

  function $(id) { return document.getElementById(id); }
  function clave(a, e) { return a + '-' + e; }

  ACT.iniciar = function (opciones) {
    cfg = opciones;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    global.addEventListener('beforeunload', function (ev) { if (hayPendientes()) ev.preventDefault(); });
  };

  /* ---------- Cuántas actividades tiene cada insumo ---------- */
  ACT.cargar = async function () {
    var c = cfg.contexto();
    cuenta = {};
    var r = await cfg.sb.from('actividades').select('insumo')
      .eq('materia_id', c.materiaId).eq('curso_id', c.cursoId).eq('trimestre', c.trimestre).eq('periodo', c.periodo);
    (r.data || []).forEach(function (a) { cuenta[a.insumo] = (cuenta[a.insumo] || 0) + 1; });
    for (var k = 1; k <= 4; k++) {
      $('ins-btn-' + k).textContent = cuenta[k] ? 'Actividades (' + cuenta[k] + ')' : 'Actividades';
    }
  };
  ACT.tiene = function (k) { return !!cuenta[k]; };

  /* ---------- Abrir y cerrar el cuadro ---------- */
  ACT.abrir = async function (k) {
    if (!cfg.contexto().estudiantes.length) return;
    if (!(await cfg.antesDeAbrir())) return;   // hay notas de la tabla por corregir
    ctx = cfg.contexto(); insumo = k;
    pendientes = {}; datosPend = {}; falla = '';
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'act-dlg';
      dlg.setAttribute('aria-labelledby', 'act-titulo');
      dlg.addEventListener('cancel', function (ev) { ev.preventDefault(); ACT.cerrar(); });
      // Cierre directo del navegador (p. ej. gesto atrás): guardar igual y refrescar la tabla
      dlg.addEventListener('close', async function () { if (dlg.innerHTML) { await guardar(); dlg.innerHTML = ''; cfg.alCerrar(); } });
      dlg.addEventListener('input', alEscribir);
      dlg.addEventListener('keydown', alTeclear);
      document.body.appendChild(dlg);
    }
    dlg.innerHTML =
      '<div class="act-cab"><div><h3 id="act-titulo">Actividades del Insumo ' + k + '</h3><p>' + esc(ctx.titulo) + '</p></div>' +
      (ctx.abierto ? '<button type="button" class="btn btn-primary btn-sm" id="act-nueva" onclick="ACT.nueva()">+ Nueva actividad</button>' : '') + '</div>' +
      '<div class="act-cuerpo" id="act-cuerpo"><div class="act-vacio">Cargando...</div></div>' +
      '<div class="act-pie"><span class="act-msg" id="act-msg" role="status"></span><span id="act-botones"><button type="button" class="btn btn-outline btn-sm" onclick="ACT.cerrar()">Cerrar</button></span></div>';
    dlg.showModal();
    await traer();
  };

  ACT.cerrar = async function () {
    await guardar();
    if (hayPendientes() || dlg.querySelector('.grade-input.error')) {
      mensaje(falla || 'Hay notas que no se guardaron: revisa las marcadas en rojo (deben estar entre 0 y 10).', 'err');
      $('act-botones').innerHTML = '<button type="button" class="btn btn-outline btn-sm" onclick="ACT.descartar()">Cerrar sin guardar</button> ' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="ACT.cerrar()">Reintentar</button>';
      return;
    }
    ACT.descartar();
  };
  ACT.descartar = function () {
    clearTimeout(reloj); pendientes = {}; datosPend = {};
    dlg.innerHTML = ''; dlg.close();
    cfg.alCerrar();
  };

  /* ---------- Leer y dibujar ---------- */
  async function traer() {
    var r = await cfg.sb.from('actividades').select('id,titulo,fecha,actividad_notas(estudiante_id,nota)')
      .eq('materia_id', ctx.materiaId).eq('curso_id', ctx.cursoId).eq('trimestre', ctx.trimestre)
      .eq('periodo', ctx.periodo).eq('insumo', insumo).order('id');
    if (r.error) {
      $('act-cuerpo').innerHTML = '<div class="act-vacio">No se pudieron cargar las actividades. Cierra e inténtalo otra vez.</div>';
      return false;
    }
    acts = r.data; notas = {};
    acts.forEach(function (a) { a.actividad_notas.forEach(function (n) { notas[clave(a.id, n.estudiante_id)] = CB.num(n.nota); }); });
    pintar();
    return true;
  }

  function pintar() {
    if (!acts.length) {
      $('act-cuerpo').innerHTML = '<div class="act-vacio">' + (ctx.abierto
        ? 'Este insumo todavía no tiene actividades.<br>Pulsa <b>+ Nueva actividad</b>: el título y la fecha de hoy se ponen solos y puedes cambiarlos.<br>Si ya pusiste notas en este insumo, se conservan como la primera actividad.'
        : 'Este insumo no tiene actividades y el período está cerrado.') + '</div>';
      mensaje('');
      return;
    }
    var ro = ctx.abierto ? '' : ' disabled';
    $('act-cuerpo').innerHTML = '<table><thead><tr><th class="act-est">Estudiante</th>' + acts.map(function (a) {
      return '<th><div class="act-col" id="act-col-' + a.id + '">' +
        '<input type="text" maxlength="120" aria-label="Título de la actividad" data-tit="' + a.id + '" value="' + esc(a.titulo) + '"' + ro + '/>' +
        '<input type="date" aria-label="Fecha de la actividad" data-fec="' + a.id + '" value="' + esc(a.fecha) + '"' + ro + '/>' +
        (ctx.abierto ? '<button type="button" class="act-borrar" onclick="ACT.pedirBorrar(' + a.id + ')">Eliminar</button>' : '') + '</div></th>';
    }).join('') + '<th class="act-prom">Nota del insumo</th></tr></thead><tbody>' + ctx.estudiantes.map(function (e, i) {
      return '<tr><td class="act-est">' + esc(e.nombre) + '</td>' + acts.map(function (a) {
        var v = notas[clave(a.id, e.id)];
        return '<td><input class="grade-input" type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(e.nombre) + '" data-act="' + a.id + '" data-est="' + e.id + '" data-fila="' + i + '" value="' + (v === undefined ? '' : v) + '"' + ro + '/></td>';
      }).join('') + '<td class="act-prom" id="act-prom-' + e.id + '"></td></tr>';
    }).join('') + '</tbody></table>';
    ctx.estudiantes.forEach(function (e) { promedio(e.id); });
    mensaje(ctx.abierto ? 'Las notas se guardan solas. Si no entregó, pon 0: al representante le sale el aviso. Casilla vacía = aún sin calificar, no cuenta ni avisa.' : 'Período cerrado: solo lectura.');
  }

  function promedio(est) {
    var v = acts.map(function (a) { return notas[clave(a.id, est)]; }).filter(function (n) { return n !== undefined && n !== null; });
    var p = v.length ? Math.round(v.reduce(function (s, n) { return s + n; }, 0) / v.length * 100 + 1e-9) / 100 : null;
    var el = $('act-prom-' + est);
    el.textContent = p === null ? '—' : p.toFixed(2);
    el.style.color = p === null ? '#98a2b3' : (p < 7 ? '#b42318' : '');
  }

  /* ---------- Escribir: se guarda solo ---------- */
  function alEscribir(ev) {
    var d = ev.target.dataset;
    if (d.act) {
      var t = ev.target.value.trim().replace(',', '.');
      var n = t === '' ? null : Number(t);
      var mal = n !== null && !(n >= 0 && n <= 10);
      var k = clave(d.act, d.est);
      ev.target.classList.toggle('error', mal);
      if (mal) { delete pendientes[k]; mensaje('La nota debe ser un número entre 0 y 10.', 'err'); return; }
      if (n !== null) n = Math.round(n * 100) / 100;
      notas[k] = n; pendientes[k] = n;
      promedio(d.est);
    } else if (d.tit || d.fec) {
      if (!ev.target.value.trim()) return;      // vacío: se conserva el anterior
      datosPend[d.tit || d.fec] = true;
    } else return;
    falla = '';
    mensaje('Guardando...');
    clearTimeout(reloj);
    reloj = setTimeout(guardar, 700);
  }

  // Enter y flechas: pasar al estudiante de abajo o de arriba
  function alTeclear(ev) {
    if (ev.key === 'Escape') { ev.preventDefault(); ACT.cerrar(); return; }
    var d = ev.target.dataset;
    if (!d.act) return;
    var paso = ev.key === 'Enter' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
    if (!paso) return;
    ev.preventDefault();
    var sig = dlg.querySelector('[data-act="' + d.act + '"][data-fila="' + (Number(d.fila) + paso) + '"]');
    if (sig) { sig.focus(); sig.select(); }
  }

  function hayPendientes() { return Object.keys(pendientes).length > 0 || Object.keys(datosPend).length > 0; }

  // Un guardado a la vez; si se escribe mientras tanto, se vuelve a guardar al terminar.
  async function guardar() {
    clearTimeout(reloj);
    while (enCurso) await enCurso;
    if (!hayPendientes()) return !falla;
    enCurso = enviar();
    try { await enCurso; } finally { enCurso = null; }
    if (falla) { mensaje(falla, 'err'); return false; }
    if (hayPendientes()) return guardar();
    mensaje('Guardado', 'ok');
    return true;
  }

  async function enviar() {
    var lote = pendientes, datos = datosPend;
    pendientes = {}; datosPend = {}; falla = '';
    var porAct = {};
    Object.keys(lote).forEach(function (k) {
      var p = k.split('-');
      (porAct[p[0]] = porAct[p[0]] || []).push({ e: Number(p[1]), n: lote[k] });
    });
    for (var id in porAct) {
      var r = await rpc('cb_guardar_notas_actividad', { p_id: Number(id), p_notas: porAct[id] });
      if (r.error) {
        falla = 'No se pudieron guardar las notas: ' + r.error.message;
        porAct[id].forEach(function (x) { var k = clave(id, x.e); if (!(k in pendientes)) pendientes[k] = x.n; });
      }
    }
    for (var a in datos) {
      var tit = dlg.querySelector('[data-tit="' + a + '"]'), fec = dlg.querySelector('[data-fec="' + a + '"]');
      if (!tit) continue;
      var q = await rpc('cb_editar_actividad', { p_id: Number(a), p_titulo: tit.value, p_fecha: fec.value || null });
      if (q.error) { falla = 'No se pudo guardar el título o la fecha: ' + q.error.message; datosPend[a] = true; }
    }
  }

  async function rpc(nombre, datos) {
    try { return await cfg.sb.rpc(nombre, datos); }
    catch (e) { return { error: { message: e.message || String(e) } }; }
  }

  /* ---------- Crear y eliminar ---------- */
  // Antes de redibujar el cuadro todo lo escrito debe estar guardado
  async function listoParaRedibujar() {
    if (dlg.querySelector('.grade-input.error')) { mensaje('Corrige primero las notas marcadas en rojo.', 'err'); return false; }
    return guardar();
  }

  ACT.nueva = async function () {
    var b = $('act-nueva'); b.disabled = true;
    try {
      if (!(await listoParaRedibujar())) return;
      var r = await rpc('cb_crear_actividad', { p_materia: ctx.materiaId, p_curso: ctx.cursoId, p_trimestre: ctx.trimestre, p_insumo: insumo });
      if (r.error) { mensaje('No se pudo crear la actividad: ' + r.error.message, 'err'); return; }
      if (!(await traer())) return;
      var t = dlg.querySelector('[data-tit="' + r.data + '"]');
      if (t) { t.scrollIntoView({ inline: 'center', block: 'nearest' }); t.focus(); t.select(); }
    } finally { b.disabled = false; }
  };

  ACT.pedirBorrar = function (id) {
    var n = ctx.estudiantes.filter(function (e) { var v = notas[clave(id, e.id)]; return v !== undefined && v !== null; }).length;
    if (!n) { ACT.borrar(id); return; }
    var c = $('act-col-' + id), previo = c.querySelector('.act-borrar');
    previo.outerHTML = '<div class="act-conf">Se borran ' + n + ' nota' + (n === 1 ? '' : 's') + '. ¿Eliminar?<br>' +
      '<button type="button" class="si" onclick="ACT.borrar(' + id + ')">Eliminar</button>' +
      '<button type="button" onclick="ACT.noBorrar(' + id + ')">No</button></div>';
  };
  ACT.noBorrar = function (id) {
    $('act-col-' + id).querySelector('.act-conf').outerHTML = '<button type="button" class="act-borrar" onclick="ACT.pedirBorrar(' + id + ')">Eliminar</button>';
  };
  ACT.borrar = async function (id) {
    if (!(await listoParaRedibujar())) return;
    var r = await rpc('cb_eliminar_actividad', { p_id: id });
    if (r.error) { mensaje('No se pudo eliminar: ' + r.error.message, 'err'); return; }
    if (await traer()) mensaje('Actividad eliminada', 'ok');
  };

  function mensaje(t, tipo) {
    var m = $('act-msg'); if (!m) return;
    m.textContent = t; m.className = 'act-msg' + (tipo ? ' ' + tipo : '');
  }

  global.ACT = ACT;
})(window);
