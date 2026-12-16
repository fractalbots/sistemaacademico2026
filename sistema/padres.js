/* =====================================================================
   padres.js — avisos para el representante (portal del estudiante)
     1. Aviso de pagos pendientes (si el admin lo activó en Tesorería).
     2. Aviso de nota menor a 7 en un trimestre + ACTA DE COMPROMISO
        que se llena sola: el representante solo escribe su nombre y
        cédula, firma con el dedo o el mouse y pulsa "Enviar".
        El acta llega al administrador (Admin → Actas de compromiso).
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
      '.ap-card{display:flex;gap:14px;align-items:flex-start;border-radius:14px;padding:16px 18px;border:1px solid}' +
      '.ap-card .ap-ic{font-size:1.6rem;line-height:1}' +
      '.ap-card h3{font-size:1rem;margin-bottom:4px}.ap-card p{font-size:.88rem;line-height:1.5}' +
      '.ap-rojo{background:#fdecea;border-color:#f3b8b3;color:#7a1712}' +
      '.ap-ambar{background:#fff6e5;border-color:#f1d08f;color:#6b4300}' +
      '.ap-verde{background:#e8f6ee;border-color:#a9d9bd;color:#165c35}' +
      '.ap-btn{margin-top:10px;border:0;border-radius:10px;padding:11px 18px;font-weight:700;font-size:.9rem;cursor:pointer;background:#8f1a2e;color:#fff}' +
      '.ap-btn.sec{background:#fff;color:#1f1a1d;border:1px solid #c9ccca}' +
      '.ap-velo{position:fixed;inset:0;background:rgba(15,12,13,.6);z-index:400;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 12px}' +
      '.ap-modal{background:#fff;color:#1f1a1d;border-radius:16px;max-width:760px;width:100%;padding:24px 26px;font-size:.92rem;line-height:1.55}' +
      '.ap-modal h2{font-size:1.15rem;text-align:center;margin:6px 0 14px}' +
      '.ap-cab{display:flex;align-items:center;gap:12px;justify-content:space-between;text-align:center;border-bottom:1px solid #ddd;padding-bottom:10px}' +
      '.ap-cab img{width:56px;height:56px;object-fit:contain}.ap-cab b{display:block;font-size:1rem}.ap-cab small{display:block;font-size:.72rem}' +
      '.ap-modal ol{padding-left:22px;margin:8px 0 12px}.ap-modal li{margin-bottom:4px}' +
      '.ap-auto{background:#eef4fb;border-bottom:2px solid #2f5d8a;padding:0 4px;font-weight:700}' +
      '.ap-in{border:2px solid #c49a3a;border-radius:8px;padding:6px 8px;font-size:.95rem;font-family:inherit;min-width:0}' +
      '.ap-grid{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:12px 0}' +
      '.ap-grid label{display:block;font-size:.78rem;font-weight:700;margin-bottom:3px}' +
      '.ap-grid .ap-in{width:100%}' +
      '.ap-firma{border:2px dashed #c49a3a;border-radius:10px;background:#fffdf7;touch-action:none;width:100%;height:150px;display:block}' +
      '.ap-acc{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;margin-top:16px}' +
      '.ap-err{color:#b3261e;font-weight:700;margin-top:8px}' +
      '@media(max-width:620px){.ap-grid{grid-template-columns:1fr}.ap-modal{padding:18px 14px}}';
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

  /* ctx = { estudianteId, periodo, curso, nombre, cedula, representante, materias:[{nombre, t:[t1,t2,t3]}] } */
  P.iniciar = async function (cliente, datos) {
    sb = cliente; ctx = datos; estilos();
    var cfg0 = await CB.cargarConfig(sb); ctx.amie = cfg0.amie;
    if (!ctx.periodo) ctx.periodo = CB.periodo();
    var c = contenedor(); c.innerHTML = '';
    await Promise.all([avisoActa(c), avisoPagos(c)]);
  };

  /* ---------- 1. Pagos ---------- */
  async function avisoPagos(c) {
    var cfg = await CB.cargarConfig(sb);
    if (String(cfg.avisos_pago || '').toLowerCase() !== 'si') return;
    var r = await sb.from('pagos').select('mes').eq('estudiante_id', ctx.estudianteId).eq('periodo', ctx.periodo);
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

  /* ---------- 2. Nota menor a 7 + acta ---------- */
  function trimestresBajos() {
    // { trimestre: [materias] } con totales completos menores a 7
    var res = {};
    (ctx.materias || []).forEach(function (m) {
      (m.t || []).forEach(function (v, i) {
        if (v !== null && v !== undefined && v < 7) (res[i + 1] = res[i + 1] || []).push(m.nombre);
      });
    });
    return res;
  }

  async function avisoActa(c) {
    var bajos = trimestresBajos(), trims = Object.keys(bajos).map(Number).sort();
    if (!trims.length) return;
    var trim = trims[trims.length - 1];                  // el trimestre más reciente con nota baja
    var r = await sb.from('actas_compromiso').select('id,trimestre,created_at,estado,representante,cedula_rep,parentesco,materias,lugar_fecha,firma,estudiante_nombre,estudiante_cedula,curso,periodo')
      .eq('estudiante_id', ctx.estudianteId).eq('periodo', ctx.periodo);
    if (r.error) return;                                 // base aún sin actualizar
    var enviada = (r.data || []).filter(function (a) { return a.trimestre === trim; })[0];
    var div = document.createElement('div');
    var lista = esc(bajos[trim].join(', '));
    if (enviada) {
      div.className = 'ap-card ap-verde';
      div.innerHTML = '<div class="ap-ic">📝</div><div><h3>Acta de compromiso enviada</h3>' +
        '<p>Se envió el ' + esc(CB.fechaLarga(enviada.created_at)) + ' por el trimestre ' + trim + ' (' + lista + '). ' +
        (enviada.estado === 'revisada' ? 'La institución ya la revisó.' : 'La institución la recibió.') + '</p>' +
        '<button class="ap-btn sec" id="ap-pdf">📄 Descargar mi acta (PDF)</button></div>';
      c.appendChild(div);
      $('ap-pdf').onclick = function () { CB.actaPDF(enviada); };
      return;
    }
    div.className = 'ap-card ap-rojo';
    div.innerHTML = '<div class="ap-ic">⚠️</div><div><h3>Aviso para el representante: nota menor a 7</h3>' +
      '<p>En el <b>trimestre ' + trim + '</b> hay nota menor a 7 en: <b>' + lista + '</b>. ' +
      'El colegio pide que el padre, madre o representante llene y firme el <b>Acta de compromiso</b> para el refuerzo académico. ' +
      'Ya está casi lista: solo escriba su nombre y cédula, firme y pulse Enviar.</p>' +
      '<button class="ap-btn" id="ap-llenar">📝 Llenar el acta de compromiso</button></div>';
    c.appendChild(div);
    $('ap-llenar').onclick = function () { abrirActa(trim, bajos[trim]); };
  }

  function abrirActa(trim, materias) {
    var lugar = 'Sangolquí, ' + CB.fechaLarga();
    var velo = document.createElement('div'); velo.className = 'ap-velo'; velo.id = 'ap-velo';
    var auto = function (t) { return '<span class="ap-auto">' + esc(t || '—') + '</span>'; };
    velo.innerHTML =
      '<div class="ap-modal" role="dialog" aria-modal="true" aria-labelledby="ap-tit">' +
      '<div class="ap-cab"><img src="img/escudo-ecuador.png" alt=""/><div><b>COLEGIO PARTICULAR “CHARLES BABBAGE”</b>' +
      '<small style="color:#c00">Con Disciplina Militar</small><small>Código AMIE ' + esc(ctx.amie || '17H03232') + '</small></div>' +
      '<img src="img/logo-acta.png" alt=""/></div>' +
      '<h2 id="ap-tit">ACTA DE COMPROMISO PARA PADRES DE FAMILIA</h2>' +
      '<p style="font-size:.8rem;background:#eef4fb;border-radius:8px;padding:8px 10px;margin-bottom:10px">Los datos en <span class="ap-auto">azul</span> los llenó el sistema. Usted solo completa los recuadros amarillos y firma.</p>' +
      '<div class="ap-grid">' +
      '<div><label for="ap-rep">Nombres y apellidos del padre/madre o representante</label><input class="ap-in" id="ap-rep" autocomplete="name"/></div>' +
      '<div><label for="ap-ced">Cédula del representante</label><input class="ap-in" id="ap-ced" inputmode="numeric" maxlength="10"/></div>' +
      '<div><label for="ap-par">Es</label><select class="ap-in" id="ap-par"><option>Padre de familia</option><option>Madre de familia</option><option>Representante legal</option></select></div>' +
      '</div>' +
      '<p>Por medio de la presente yo <span class="ap-auto" id="ap-v-rep">________________</span>, <span id="ap-v-par">padre de familia</span> de ' +
      auto(ctx.nombre) + ' con cédula de identidad ' + auto(ctx.cedula) + ' estudiante del ' + auto(ctx.curso) +
      ' grado/curso, matriculado en esta institución el año escolar ' + auto(ctx.periodo) + '.</p>' +
      '<p style="color:#555;margin-top:8px">' + esc(CB.ACTA_CONSCIENTE) + '</p>' +
      '<ol>' + CB.ACTA_COMPROMISOS.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
      '<p>' + esc(CB.ACTA_CIERRE) + '</p>' +
      '<p style="margin-top:8px">Lugar y fecha: ' + auto(lugar) + '</p>' +
      '<p style="margin-top:14px;font-weight:700">Firma del padre/madre o representante legal <span style="font-weight:400;font-size:.8rem">(firme con el dedo o el mouse)</span></p>' +
      '<canvas class="ap-firma" id="ap-canvas" aria-label="Recuadro para firmar"></canvas>' +
      '<button class="ap-btn sec" style="margin-top:6px;padding:6px 12px" id="ap-borrar">Borrar firma</button>' +
      '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="ap-acepto" style="margin-top:4px;width:18px;height:18px"/> <span>Leí el acta y me comprometo a cumplir todos los puntos.</span></label>' +
      '<p style="font-size:.78rem;color:#555;margin-top:8px">Recuerde entregar en secretaría la copia de cédula del representante y del estudiante.</p>' +
      '<div class="ap-err" id="ap-err" role="alert"></div>' +
      '<div class="ap-acc"><button class="ap-btn sec" id="ap-cancelar">Cancelar</button><button class="ap-btn" id="ap-enviar">📨 Enviar al colegio</button></div>' +
      '</div>';
    document.body.appendChild(velo);
    $('ap-rep').value = ctx.representante || '';
    function sync() {
      $('ap-v-rep').textContent = $('ap-rep').value.trim().toUpperCase() || '________________';
      $('ap-v-par').textContent = $('ap-par').value.toLowerCase();
    }
    $('ap-rep').oninput = sync; $('ap-par').onchange = sync; sync();
    var firma = padFirma($('ap-canvas'));
    $('ap-borrar').onclick = firma.borrar;
    $('ap-cancelar').onclick = function () { velo.remove(); };
    $('ap-rep').focus();

    $('ap-enviar').onclick = async function () {
      var err = $('ap-err'); err.textContent = '';
      var rep = $('ap-rep').value.trim().toUpperCase(), ced = $('ap-ced').value.trim();
      if (rep.split(/\s+/).length < 2) { err.textContent = 'Escriba sus nombres y apellidos completos.'; $('ap-rep').focus(); return; }
      if (!/^\d{10}$/.test(ced)) { err.textContent = 'La cédula debe tener 10 números.'; $('ap-ced').focus(); return; }
      if (firma.vacia()) { err.textContent = 'Falta su firma en el recuadro.'; return; }
      if (!$('ap-acepto').checked) { err.textContent = 'Marque la casilla "Leí el acta y me comprometo".'; return; }
      var b = this; b.disabled = true; b.textContent = '⏳ Enviando...';
      var fila = {
        estudiante_id: ctx.estudianteId, periodo: ctx.periodo, trimestre: trim, materias: materias.join(', '),
        representante: rep, cedula_rep: ced, parentesco: $('ap-par').value,
        estudiante_nombre: ctx.nombre, estudiante_cedula: ctx.cedula, curso: ctx.curso,
        lugar_fecha: lugar, firma: firma.png()
      };
      var r = await sb.from('actas_compromiso').insert(fila).select('id,created_at').single();
      if (r.error) { b.disabled = false; b.textContent = '📨 Enviar al colegio'; err.textContent = 'No se pudo enviar: ' + r.error.message; return; }
      Object.assign(fila, r.data);
      velo.querySelector('.ap-modal').innerHTML =
        '<div style="text-align:center;padding:20px 6px"><div style="font-size:3rem">✅</div><h2>¡Acta enviada!</h2>' +
        '<p>El colegio ya la recibió. Gracias por acompañar a ' + esc((ctx.nombre || '').split(' ').slice(-2).join(' ')) + '.</p>' +
        '<div class="ap-acc" style="justify-content:center"><button class="ap-btn sec" id="ap-dl">📄 Descargar copia (PDF)</button><button class="ap-btn" id="ap-ok">Listo</button></div></div>';
      $('ap-dl').onclick = function () { CB.actaPDF(fila); };
      $('ap-ok').onclick = function () { velo.remove(); P.iniciar(sb, ctx); };
    };
  }

  /* Recuadro de firma (dedo o mouse) */
  function padFirma(cv) {
    var g, dibujando = false, trazos = 0;
    function ajustar() {
      var r = cv.getBoundingClientRect(), k = window.devicePixelRatio || 1;
      cv.width = r.width * k; cv.height = r.height * k;
      g = cv.getContext('2d'); g.scale(k, k);
      g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0b2a6b';
    }
    ajustar();
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) { dibujando = true; cv.setPointerCapture(e.pointerId); var p = pos(e); g.beginPath(); g.moveTo(p.x, p.y); });
    cv.addEventListener('pointermove', function (e) { if (!dibujando) return; var p = pos(e); g.lineTo(p.x, p.y); g.stroke(); trazos++; });
    cv.addEventListener('pointerup', function () { dibujando = false; });
    cv.addEventListener('pointercancel', function () { dibujando = false; });
    return {
      borrar: function () { g.clearRect(0, 0, cv.width, cv.height); trazos = 0; },
      vacia: function () { return trazos < 8; },
      png: function () {   // recorta y reduce para guardar liviano
        var o = document.createElement('canvas'); o.width = 600; o.height = 210;
        var og = o.getContext('2d'); og.drawImage(cv, 0, 0, o.width, o.height);
        return o.toDataURL('image/png');
      }
    };
  }

  global.PADRES = P;
})(window);
