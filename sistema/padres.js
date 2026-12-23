/* =====================================================================
   padres.js — avisos para el representante (portal del estudiante)
     1. Aviso de pagos pendientes (si el admin lo activó en Tesorería).
     2. Aviso de nota menor a 7 en un trimestre + ACTA DE COMPROMISO:
        una por materia. El representante la imprime, la firma con
        esfero y la entrega en el colegio (no se firma en pantalla).
     3. Aviso de cada nota que pone el docente (actividades, insumos y
        prueba). Nota 0 = no entregó o sacó 0; casilla vacía = el docente
        todavía no califica, y no genera aviso.
   ===================================================================== */
(function (global) {
  'use strict';
  var P = {}, sb = null, ctx = null;
  var MESES = [
    { n: 0, t: 'Matrícula' }, { n: 9, t: 'Septiembre' }, { n: 10, t: 'Octubre' }, { n: 11, t: 'Noviembre' }, { n: 12, t: 'Diciembre' },
    { n: 1, t: 'Enero' }, { n: 2, t: 'Febrero' }, { n: 3, t: 'Marzo' }, { n: 4, t: 'Abril' }, { n: 5, t: 'Mayo' }, { n: 6, t: 'Junio' }
  ];
  function $(id) { return document.getElementById(id); }
  var esc = function (s) { return CB.esc(s); };

  /* Meses que ya debieron pagarse hasta hoy (año lectivo Sierra: septiembre a junio) */
  function mesesVencidos() {
    var m = new Date().getMonth() + 1, orden = [0, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
    if (m === 7 || m === 8) return orden;                    // vacaciones: todo el año
    return orden.slice(0, orden.indexOf(m) + 1);
  }

  function estilos() {
    if ($('padres-css')) return;
    var st = document.createElement('style'); st.id = 'padres-css';
    st.textContent =
      '#avisos-padres{display:flex;flex-direction:column;gap:12px;margin-bottom:18px}' +
      '.ap-card{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:14px 16px;border:1px solid}' +
      '.ap-card .ap-ic{font-size:1.25rem;line-height:1.3}' +
      '.ap-card h3{font-size:.95rem;font-weight:800;margin-bottom:3px}.ap-card p{font-size:.86rem;line-height:1.5}' +
      '.ap-rojo{background:#fef3f2;border-color:#fecdca;color:#7a271a}' +
      '.ap-ambar{background:#fffaeb;border-color:#fedf89;color:#7a2e0e}' +
      '.ap-verde{background:#f6fef9;border-color:#abefc6;color:#05603a}' +
      '.ap-btn{margin-top:10px;border:0;border-radius:8px;padding:9px 14px;font-weight:700;font-size:.86rem;cursor:pointer;background:#b3202a;color:#fff}' +
      '.ap-btn.sec{background:#fff;color:#344054;border:1px solid #d0d5dd}' +
      '.ap-acta{display:flex;gap:6px 12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 0;border-top:1px solid #fecdca}' +
      '.ap-acta .ap-btn{margin-top:0}.ap-acta .ap-bts{display:flex;gap:8px;flex-wrap:wrap}' +
      '.ap-azul{background:#f5f8ff;border-color:#c7d7fe;color:#1d2330}' +
      '.ap-notas{list-style:none;margin:8px 0 0;padding:0}' +
      '.ap-notas li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:9px 0;border-top:1px solid rgba(16,24,40,.1);font-size:.88rem;line-height:1.4}' +
      '.ap-notas li>span:first-child{min-width:0;overflow-wrap:anywhere}.ap-notas small{display:block;color:#667085;font-size:.78rem}' +
      '.ap-nota{flex:none;max-width:45%;text-align:center;font-weight:700;font-size:.84rem;border-radius:8px;padding:4px 10px;background:#dcfce7;color:#166534}' +
      '.ap-nota.baja{background:#fef0c7;color:#7a2e0e}.ap-nota.cero{background:#fee4e2;color:#912018}' +
      '.ap-card details{margin-top:8px}.ap-card summary{cursor:pointer;font-weight:600;font-size:.86rem;padding:6px 0}' +
      '@media(max-width:620px){.ap-acta .ap-bts{width:100%}.ap-acta .ap-btn{flex:1}}';
    document.head.appendChild(st);
  }

  function contenedor() {
    var c = $('avisos-padres');
    if (!c) {
      c = document.createElement('div'); c.id = 'avisos-padres';
      var dash = $('sec-dashboard'); if (dash) dash.insertBefore(c, dash.firstChild);
    }
    return c;
  }

  /* ctx = { estudianteId, periodo, curso, nombre, cedula, representante, materias:[{id, nombre, docente, t:[t1,t2,t3], notas:{1:fila,2:fila,3:fila}, acts:{1:[],2:[],3:[]}}] } */
  P.iniciar = async function (cliente, datos) {
    sb = cliente; ctx = datos; estilos();
    var cfg0 = await CB.cargarConfig(sb); ctx.amie = cfg0.amie;
    if (!ctx.periodo) ctx.periodo = CB.periodo();
    var c = contenedor(); c.innerHTML = '';
    var cR = document.createElement('div'), cN = document.createElement('div'), cA = document.createElement('div'), cP = document.createElement('div');
    [cR, cN, cA, cP].forEach(function (x) { x.style.display = 'contents'; c.appendChild(x); });
    avisoNotas(cN);
    await Promise.all([avisoReuniones(cR), avisoActa(cA), avisoPagos(cP)]);
  };

  /* ---------- 0. Reuniones citadas por los docentes ---------- */
  function hoyISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fechaReu(f, h) {
    var d = new Date(f + 'T' + (h || '00:00'));
    var t = d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1) + (h ? ', a las ' + String(h).slice(0, 5) : '');
  }
  async function avisoReuniones(c) {
    var r = await sb.from('reuniones').select('id,docente_nombre,materia,fecha,hora,modalidad,lugar,motivo,urgente,estado,respuesta')
      .eq('estudiante_id', ctx.estudianteId).gte('fecha', hoyISO()).in('estado', ['pendiente', 'confirmada', 'otra_fecha', 'cancelada'])
      .order('fecha').order('hora');
    if (r.error) return;
    c.innerHTML = '';
    r.data.forEach(function (x) {
      var div = document.createElement('div');
      var cls = x.estado === 'cancelada' ? 'ap-verde' : x.estado === 'confirmada' ? 'ap-verde' : (x.urgente ? 'ap-rojo' : 'ap-ambar');
      if (x.estado === 'cancelada') div.style.opacity = '.75';
      div.className = 'ap-card ' + cls;
      var lugar = x.modalidad === 'Virtual'
        ? 'Virtual' + (x.lugar ? ': <a href="' + esc(/^https?:\/\//i.test(x.lugar) ? x.lugar : '#') + '" target="_blank" rel="noopener">' + esc(x.lugar) + '</a>' : '')
        : esc(x.lugar || 'En el colegio');
      var cab = x.estado === 'cancelada' ? 'Reunión cancelada' :
        (x.urgente ? 'Reunión URGENTE con el docente' : 'Reunión con el docente');
      var pie = '';
      if (x.estado === 'pendiente') pie =
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="ap-btn" data-a="si">✔ Confirmo que asistiré</button>' +
        '<button class="ap-btn sec" data-a="no">📆 No puedo, pedir otra fecha</button></div>';
      else if (x.estado === 'confirmada') pie = '<p style="margin-top:6px"><b>✔ Usted confirmó su asistencia.</b> <a href="#" data-a="no">¿Ya no puede asistir?</a></p>';
      else if (x.estado === 'otra_fecha') pie = '<p style="margin-top:6px"><b>Usted pidió otra fecha.</b> El docente le enviará una nueva citación.</p>';
      div.innerHTML = '<div class="ap-ic">' + (x.estado === 'cancelada' ? '🗓️' : '👪') + '</div><div style="flex:1"><h3>' + cab + '</h3>' +
        '<p><b>' + esc(fechaReu(x.fecha, x.hora)) + '</b> · ' + lugar + '</p>' +
        '<p>Docente: ' + esc(x.docente_nombre || '') + (x.materia ? ' (' + esc(x.materia) + ')' : '') + '</p>' +
        '<p>Motivo: ' + esc(x.motivo) + '</p>' + (x.estado === 'cancelada' ? '' : pie) + '</div>';
      c.appendChild(div);
      div.querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = async function (ev) {
          ev.preventDefault();
          var estado = b.getAttribute('data-a') === 'si' ? 'confirmada' : 'otra_fecha', msg = null;
          if (estado === 'otra_fecha') {
            msg = prompt('Escriba qué días u horas puede asistir (opcional):', '');
            if (msg === null) return;
          }
          b.disabled = true;
          var rr = await sb.rpc('cb_responder_reunion', { p_id: x.id, p_estado: estado, p_respuesta: msg });
          if (rr.error) { b.disabled = false; alert('No se pudo enviar: ' + rr.error.message); return; }
          avisoReuniones(c);
        };
      });
    });
  }

  /* ---------- Notas que va poniendo el docente ---------- */
  function notasPuestas() {
    var res = [];
    (ctx.materias || []).forEach(function (m) {
      [1, 2, 3].forEach(function (t) {
        var acts = (m.acts || {})[t] || [], fila = (m.notas || {})[t] || {}, conActs = {};
        acts.forEach(function (a) {
          conActs[a.insumo] = 1;
          var x = (a.actividad_notas || [])[0], n = x ? CB.num(x.nota) : null;
          if (n === null) return;
          var f = a.fecha.split('-');
          res.push({ k: 'a' + a.id, titulo: a.titulo, pie: m.nombre + ' · ' + f[2] + '/' + f[1] + '/' + f[0], nota: n, cuando: x.updated_at });
        });
        // Notas escritas directo en la tabla del docente (insumo sin actividades y prueba)
        [1, 2, 3, 4, 'p'].forEach(function (i) {
          var n = CB.num(i === 'p' ? fila.prueba : fila['insumo' + i]);
          if (n === null || conActs[i]) return;
          res.push({ k: ['c', m.id, t, i].join('-'), titulo: i === 'p' ? 'Prueba trimestral' : 'Insumo ' + i, pie: m.nombre + ' · Trimestre ' + t, nota: n, cuando: fila.updated_at });
        });
      });
    });
    return res.sort(function (a, b) { return String(b.cuando || '').localeCompare(String(a.cuando || '')); });
  }

  // Lo ya visto se recuerda en cada teléfono: si el estudiante lo revisa en
  // el suyo, al representante le sigue saliendo como nuevo en el de él.
  function claveVistas() { return 'cb_notas_vistas_' + ctx.estudianteId + '_' + ctx.periodo; }
  function leerVistas() { try { return JSON.parse(localStorage.getItem(claveVistas())) || {}; } catch (e) { return {}; } }

  function listaNotas(l) {
    return '<ul class="ap-notas">' + l.map(function (x) {
      return '<li><span><b>' + esc(x.titulo) + '</b><small>' + esc(x.pie) + '</small></span>' +
        '<span class="ap-nota' + (x.nota === 0 ? ' cero' : x.nota < 7 ? ' baja' : '') + '">' +
        (x.nota === 0 ? 'No entregó o sacó 0' : x.nota.toFixed(2)) + '</span></li>';
    }).join('') + '</ul>';
  }

  function avisoNotas(c) {
    var todas = notasPuestas(), vistas = leerVistas();
    c.innerHTML = '';
    if (!todas.length) return;
    var nuevas = todas.filter(function (x) { return vistas[x.k] !== x.nota; });   // nota corregida = nueva otra vez
    var ceros = nuevas.filter(function (x) { return x.nota === 0; });
    var otras = nuevas.filter(function (x) { return x.nota !== 0; });
    var orden = ceros.concat(otras), MAX = 6;
    var div = document.createElement('div');
    div.className = 'ap-card ' + (ceros.length ? 'ap-rojo' : 'ap-azul');
    div.innerHTML = '<div class="ap-ic">🔔</div><div style="flex:1;min-width:0">' + (nuevas.length
      ? '<h3>' + (nuevas.length === 1 ? 'Hay 1 nota nueva' : 'Hay ' + nuevas.length + ' notas nuevas') + '</h3>' +
        (ceros.length ? '<p>' + (ceros.length === 1 ? 'En 1 no entregó o sacó 0.' : 'En ' + ceros.length + ' no entregó o sacó 0.') + ' Converse con su representado y con el docente.</p>' : '') +
        listaNotas(orden.slice(0, MAX)) +
        (orden.length > MAX ? '<details><summary>Ver ' + (orden.length - MAX) + ' más</summary>' + listaNotas(orden.slice(MAX)) + '</details>' : '') +
        '<button type="button" class="ap-btn">✔ Ya las revisé</button>'
      : '<h3>No hay notas nuevas</h3><details><summary>Ver las últimas notas</summary>' + listaNotas(todas.slice(0, 10)) + '</details>') + '</div>';
    c.appendChild(div);
    var b = div.querySelector('.ap-btn');
    if (b) b.onclick = function () {
      var v = {}; todas.forEach(function (x) { v[x.k] = x.nota; });
      try { localStorage.setItem(claveVistas(), JSON.stringify(v)); } catch (e) { /* sin almacenamiento: volverán a salir */ }
      avisoNotas(c);
    };
  }

  /* ---------- 1. Pagos ---------- */
  async function avisoPagos(c) {
    var cfg = await CB.cargarConfig(sb);
    if (String(cfg.avisos_pago || '').toLowerCase() !== 'si') return;
    var r = await sb.from('pagos').select('mes').eq('estudiante_id', ctx.estudianteId).eq('periodo', ctx.periodo).eq('concepto', 'pension');
    if (r.error) return;
    var pagados = (r.data || []).map(function (x) { return x.mes; });
    var deben = mesesVencidos().filter(function (m) { return pagados.indexOf(m) < 0; });
    var div = document.createElement('div');
    if (!deben.length) {
      div.className = 'ap-card ap-verde';
      div.innerHTML = '<div class="ap-ic">✅</div><div><h3>Pagos al día</h3><p>Gracias. No hay valores pendientes en tesorería.</p></div>';
    } else {
      var nombres = deben.map(function (m) { return MESES.filter(function (x) { return x.n === m; })[0].t; });
      div.className = 'ap-card ap-ambar';
      div.innerHTML = '<div class="ap-ic">💰</div><div><h3>Aviso de tesorería: pago pendiente</h3>' +
        '<p>Según tesorería falta pagar: <b>' + esc(nombres.join(', ')) + '</b>. Por favor acérquese a tesorería del colegio. ' +
        'Si ya pagó, no se preocupe: el tesorero lo marcará en los próximos días.</p></div>';
    }
    c.appendChild(div);
  }

  /* ---------- 2. Nota menor a 7: un acta por materia, para imprimir ---------- */
  function notasBajas() {
    // una fila por materia y trimestre con total completo menor a 7 (lo más reciente primero)
    var res = [];
    (ctx.materias || []).forEach(function (m) {
      (m.t || []).forEach(function (v, i) {
        if (v !== null && v !== undefined && v < 7) res.push({ id: m.id, materia: m.nombre, docente: m.docente, trimestre: i + 1, nota: v });
      });
    });
    return res.sort(function (a, b) { return b.trimestre - a.trimestre || a.materia.localeCompare(b.materia, 'es'); });
  }

  async function avisoActa(c) {
    var bajas = notasBajas();
    if (!bajas.length) return;
    var r = await sb.from('actas_compromiso').select('materia_id,trimestre').eq('estudiante_id', ctx.estudianteId).eq('periodo', ctx.periodo);
    var recibidas = {};
    (r.data || []).forEach(function (a) { recibidas[a.materia_id + '-' + a.trimestre] = 1; });
    var faltan = bajas.filter(function (b) { return !recibidas[b.id + '-' + b.trimestre]; }).length;
    var div = document.createElement('div');
    div.className = 'ap-card ' + (faltan ? 'ap-rojo' : 'ap-verde');
    div.innerHTML = '<div class="ap-ic">' + (faltan ? '⚠️' : '📝') + '</div><div style="flex:1;min-width:0">' +
      (faltan
        ? '<h3>Aviso para el representante: nota menor a 7</h3><p style="margin-bottom:10px">Imprima el <b>Acta de compromiso</b> de cada materia, ' +
          'fírmela con esfero y entréguela en secretaría con la copia de cédula del representante y del estudiante.</p>'
        : '<h3>Actas de compromiso entregadas</h3><p style="margin-bottom:10px">El colegio ya recibió todas las actas firmadas. Gracias.</p>') +
      bajas.map(function (b, i) {
        return '<div class="ap-acta"><span><b>' + esc(b.materia) + '</b><br><small>Trimestre ' + b.trimestre + ' · Nota ' + b.nota.toFixed(2) + '</small></span>' +
          (recibidas[b.id + '-' + b.trimestre] ? '<b>✔ Acta firmada entregada</b>'
            : '<span class="ap-bts"><button class="ap-btn" data-i="' + i + '" data-a="imprimir">🖨️ Imprimir acta</button>' +
              '<button class="ap-btn sec" data-i="' + i + '" data-a="descargar">Descargar PDF</button></span>') + '</div>';
      }).join('') + '</div>';
    c.appendChild(div);
    div.querySelectorAll('[data-a]').forEach(function (bt) {
      bt.onclick = function () {
        var b = bajas[+bt.getAttribute('data-i')];
        CB.actaPDF({
          estudiante_nombre: ctx.nombre, estudiante_cedula: ctx.cedula, curso: ctx.curso, periodo: ctx.periodo,
          representante: ctx.representante, materia: b.materia, docente: b.docente, trimestre: b.trimestre, nota: b.nota
        }, bt.getAttribute('data-a'));
      };
    });
  }

  global.PADRES = P;
})(window);
