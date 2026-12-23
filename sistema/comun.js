/* =====================================================================
   comun.js — funciones compartidas (admin, docente, estudiante, login)
   Colegio Charles Babbage
   ===================================================================== */
(function (global) {
  'use strict';

  var CB = {};

  /* ---------- Texto seguro para innerHTML ---------- */
  CB.esc = function (s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /* ---------- Configuración (año lectivo, sello) ---------- */
  var _config = null;
  CB.cargarConfig = async function (sb, forzar) {
    if (_config && !forzar) return _config;
    var cfg = { periodo_actual: '2026-2027', sello_url: null,
                nombre_colegio: 'COLEGIO PARTICULAR MIXTO "CHARLES BABBAGE"' };
    try {
      var r = await sb.from('configuracion').select('clave,valor');
      (r.data || []).forEach(function (x) { if (x.valor !== null && x.valor !== '') cfg[x.clave] = x.valor; });
    } catch (e) { /* tabla aún no creada: usar valores por defecto */ }
    _config = cfg;
    return cfg;
  };
  CB.periodo = function () { return (_config && _config.periodo_actual) || '2026-2027'; };

  /* ---------- Notas ----------
     Total trimestral = (promedio de 4 insumos × 0.8) + (prueba × 0.2)
     Si FALTA cualquier insumo o la prueba => null (incompleto). Nunca se
     cuenta una nota vacía como 0. */
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  CB.num = num;

  CB.estadoTrim = function (nota) {
    if (!nota) return { total: null, estado: 'sin' };            // sin ninguna nota
    var c = [num(nota.insumo1), num(nota.insumo2), num(nota.insumo3), num(nota.insumo4), num(nota.prueba)];
    var faltan = c.filter(function (v) { return v === null; }).length;
    if (faltan === 5) return { total: null, estado: 'sin' };
    if (faltan > 0) return { total: null, estado: 'incompleto', faltan: faltan };
    var prom = (c[0] + c[1] + c[2] + c[3]) / 4;
    return { total: Math.round((prom * 0.8 + c[4] * 0.2) * 100) / 100, estado: 'ok' };
  };
  CB.totalTrim = function (nota) { return CB.estadoTrim(nota).total; };

  /* Promedio anual: SOLO si los 3 trimestres están completos. */
  CB.promAnual = function (totales) {
    var v = totales.filter(function (x) { return x !== null && x !== undefined; });
    if (v.length < 3) return { prom: null, n: v.length, completo: false };
    var p = (v[0] + v[1] + v[2]) / 3;
    return { prom: Math.round(p * 100) / 100, n: 3, completo: true };
  };

  /* Resultado final de una materia con el supletorio */
  CB.resultado = function (prom, supl) {
    if (prom === null || prom === undefined) return 'Incompleto';
    if (prom >= 7) return 'Aprobado';
    if (supl === null || supl === undefined || isNaN(supl)) return 'Supletorio';
    return supl >= 7 ? 'Aprobado (supl.)' : 'No aprobado';
  };

  CB.fmt = function (v) { return (v === null || v === undefined) ? '' : Number(v).toFixed(2); };

  /* ---------- Paginación (Supabase devuelve máx. 1000 filas) ---------- */
  CB.traerTodo = async function (crearQuery) {
    var todo = [], desde = 0, lote = 1000;
    while (true) {
      var r = await crearQuery().range(desde, desde + lote - 1);
      if (r.error) return { error: r.error };
      var d = r.data || [];
      todo = todo.concat(d);
      if (d.length < lote) break;
      desde += lote;
      if (desde > 50000) break;
    }
    return { data: todo };
  };

  /* ---------- Sello del colegio para PDF ---------- */
  var _selloCache = {};
  CB.selloDataURL = async function (url) {
    if (!url) return null;
    if (_selloCache[url] !== undefined) return _selloCache[url];
    try {
      var resp = await fetch(url, { cache: 'no-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var blob = await resp.blob();
      var dataUrl = await new Promise(function (res, rej) {
        var fr = new FileReader();
        fr.onload = function () { res(fr.result); };
        fr.onerror = rej;
        fr.readAsDataURL(blob);
      });
      _selloCache[url] = dataUrl;
    } catch (e) { _selloCache[url] = null; }
    return _selloCache[url];
  };

  /* Encabezado estándar de PDF con sello (si hay). Devuelve la Y donde empezar. */
  CB.pdfEncabezado = function (doc, cfg, subtitulo, selloImg) {
    var W = doc.internal.pageSize.getWidth();
    doc.setFillColor(26, 26, 46); doc.rect(0, 0, W, 24, 'F');
    if (selloImg) { try { doc.addImage(selloImg, 'PNG', 6, 2, 20, 20); } catch (e) {} }
    doc.setTextColor(240, 201, 106); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    doc.text(cfg.nombre_colegio || 'COLEGIO CHARLES BABBAGE', W / 2, 11, { align: 'center' });
    doc.setFontSize(8); doc.setTextColor(200, 180, 120);
    doc.text(subtitulo, W / 2, 18, { align: 'center' });
    return 28;
  };

  /* Pie de firmas con el sello al lado (para libretas / certificados) */
  CB.pdfFirmas = function (doc, y, selloImg) {
    var W = doc.internal.pageSize.getWidth();
    if (y > doc.internal.pageSize.getHeight() - 45) { doc.addPage(); y = 30; }
    y += 22;
    doc.setDrawColor(120); doc.setLineWidth(0.3);
    doc.line(25, y, 85, y); doc.line(W - 85, y, W - 25, y);
    doc.setFontSize(8); doc.setTextColor(60); doc.setFont('helvetica', 'normal');
    var c = _config || {};
    [[c.rector, 'Rector(a)', 55], [c.secretaria, 'Secretario(a)', W - 55]].forEach(function (f) {
      if (f[0]) doc.text(f[0], f[2], y + 4, { align: 'center' });
      doc.text(f[1], f[2], y + (f[0] ? 8 : 5), { align: 'center' });
    });
    if (selloImg) { try { doc.addImage(selloImg, 'PNG', W / 2 - 15, y - 22, 30, 30); } catch (e) {} }
    return y + 10;
  };

  /* ---------- Excel con DISEÑO INSTITUCIONAL (ExcelJS) ----------
     hojas: [{ nombre, filas: [[...],[...]], anchos: [n,...], merges }]
     Todas las exportaciones usan el mismo formato:
       - títulos (nombre del colegio, título, año) centrados en azul institucional
       - sello del colegio arriba a la derecha (si está subido)
       - encabezados en azul con letras blancas, bordes, filas alternadas
       - notas con 2 decimales; menores a 7 en rojo
       - estados con color (Aprobado verde, Supletorio/Incompleto naranja, No aprobado rojo)
       - encabezado fijo al desplazarse, hoja horizontal ajustada al ancho al imprimir */
  var AZUL = 'FF1F3864', AZUL2 = 'FF2E5597', ZEBRA = 'FFF2F5FA', BORDE = 'FFB4C0D3';
  function vacia(f) { return !f || !f.length || f.every(function (c) { return c === '' || c === null || c === undefined; }); }
  function llenas(f) { return (f || []).filter(function (c) { return c !== '' && c !== null && c !== undefined; }).length; }
  function nombreHoja(n, usados) {
    n = String(n || 'Hoja').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31) || 'Hoja';
    var base = n, i = 2;
    while (usados[n.toLowerCase()]) { n = base.slice(0, 28) + ' ' + (i++); }
    usados[n.toLowerCase()] = true; return n;
  }
  function colorEstado(t) {
    if (typeof t !== 'string') return null;
    var s = t.toLowerCase();
    if (/^aprobado/.test(s)) return 'FF1E7B34';
    if (/no aprob|reprob/.test(s)) return 'FFC00000';
    if (/supl|pendiente|inc/.test(s)) return 'FFC55A11';
    if (/retirad|graduad/.test(s)) return 'FF7F7F7F';
    return null;
  }
  // columnas que NO son notas (no se pintan de rojo aunque sean < 7)
  var NO_NOTA = /^#$|c[ée]dula|materias|incompletas|curso|n[°º]|estudiante|apellidos|nombres|t\.\s?notas|t\.\s?prueba|fecha/i;

  // Analiza la matriz: títulos, bloque de datos personales, encabezado, datos y pie
  function analizar(filas) {
    var A = { titulos: [], kv: [], cab: [], datos: [], pie: [] }, i = 0, n = filas.length;
    // títulos: filas iniciales de UNA sola celda, hasta la primera fila vacía
    while (i < n && !vacia(filas[i]) && llenas(filas[i]) === 1 && typeof filas[i][0] === 'string') { A.titulos.push(i); i++; }
    if (A.titulos.length) { while (i < n && vacia(filas[i])) i++; } else { i = 0; }
    // bloque "Etiqueta | valor" (libretas)
    var j = i;
    while (j < n && !vacia(filas[j]) && filas[j].length === 2) j++;
    if (j > i && j < n && vacia(filas[j])) { for (var k = i; k < j; k++) A.kv.push(k); i = j; while (i < n && vacia(filas[i])) i++; }
    // encabezado (+ segunda fila de encabezado si empieza vacía, como en la sábana)
    if (i < n) { A.cab.push(i); i++;
      if (i < n && !vacia(filas[i]) && (filas[i][0] === '' || filas[i][0] === null) &&
          filas[i].every(function (c) { return typeof c === 'string'; })) { A.cab.push(i); i++; } }
    while (i < n && !vacia(filas[i])) { A.datos.push(i); i++; }
    for (; i < n; i++) if (!vacia(filas[i])) A.pie.push(i);
    return A;
  }

  CB.excel = async function (archivo, hojas) {
    archivo = archivo.replace(/[^\w\-\.áéíóúñÁÉÍÓÚÑ ]/g, '_');
    if (typeof ExcelJS === 'undefined') return excelSimple(archivo, hojas);
    try {
      var wb = new ExcelJS.Workbook();
      wb.creator = (_config && _config.nombre_colegio) || 'Colegio Charles Babbage';
      wb.created = new Date();
      var sello = null, idSello = null;
      try { sello = await CB.selloDataURL(_config && _config.sello_url); } catch (e) {}
      if (sello) { var ext = /image\/(png|jpe?g|gif)/.exec(sello); idSello = wb.addImage({ base64: sello, extension: ext ? ext[1].replace('jpg', 'jpeg') : 'png' }); }
      var usados = {};
      hojas.forEach(function (h) {
        var filas = h.filas || [];
        var A = analizar(filas);
        var ncol = Math.max(1, (h.anchos || []).length, Math.max.apply(null, filas.map(function (f) { return (f || []).length; })));
        var ws = wb.addWorksheet(nombreHoja(h.nombre, usados), {
          views: [{ state: 'frozen', ySplit: A.cab.length ? A.cab[A.cab.length - 1] + 1 : 0,
                    xSplit: (filas[A.cab[0]] || [])[1] === 'Estudiante' ? 2 : 0, showGridLines: false }],
          pageSetup: { orientation: ncol > 7 ? 'landscape' : 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0,
                       margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.2, footer: 0.3 } },
          headerFooter: { oddFooter: '&L&8' + (wb.creator || '').replace(/&/g, '&&') + '&R&8Página &P de &N' }
        });
        ws.columns = Array.from({ length: ncol }, function (_, c) { return { width: (h.anchos && h.anchos[c]) || 12 }; });
        var cabTxt = (filas[A.cab[0]] || []).map(function (x, c) {
          var t = String(x || ''); if (!t && A.cab[1] !== undefined) t = String((filas[A.cab[1]] || [])[c] || ''); return t; });
        var esNota = cabTxt.map(function (t, c) { return !NO_NOTA.test(t) && !(c === 0 && t === ''); });
        var finoBorde = { style: 'thin', color: { argb: BORDE } };
        var bordes = { top: finoBorde, left: finoBorde, bottom: finoBorde, right: finoBorde };

        filas.forEach(function (f, r) {
          var row = ws.getRow(r + 1);
          (f || []).forEach(function (v, c) { if (v !== '' && v !== null && v !== undefined) row.getCell(c + 1).value = v; });
          row.font = { name: 'Calibri', size: 10 };
        });
        // Títulos
        A.titulos.forEach(function (r, k) {
          var row = ws.getRow(r + 1);
          if (ncol > 1) ws.mergeCells(r + 1, 1, r + 1, ncol);
          var cel = row.getCell(1);
          cel.font = k === 0 ? { name: 'Calibri', size: 15, bold: true, color: { argb: AZUL } }
                             : { name: 'Calibri', size: 11, bold: true, color: { argb: AZUL2 } };
          cel.alignment = { horizontal: 'center', vertical: 'middle' };
          row.height = k === 0 ? 26 : 18;
        });
        if (A.titulos.length) {
          if (vacia(filas[A.titulos.length])) {
            ws.getRow(A.titulos.length + 1).getCell(1).value =
              'Generado el ' + new Date().toLocaleDateString('es-EC', { day: '2-digit', month: 'long', year: 'numeric' });
            if (ncol > 1) ws.mergeCells(A.titulos.length + 1, 1, A.titulos.length + 1, ncol);
            var g = ws.getRow(A.titulos.length + 1).getCell(1);
            g.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF7F7F7F' } };
            g.alignment = { horizontal: 'center' };
          }
          // línea azul bajo los títulos
          for (var c0 = 1; c0 <= ncol; c0++) ws.getRow(A.titulos[0] + 1).getCell(c0).border = { top: { style: 'medium', color: { argb: AZUL } } };
        }
        // Sello (a la derecha de los títulos, sin tapar texto)
        if (idSello !== null && A.titulos.length) {
          ws.addImage(idSello, { tl: { col: ncol + 0.2, row: 0 }, ext: { width: 70, height: 70 }, editAs: 'oneCell' });
        }
        // Datos personales (libreta)
        A.kv.forEach(function (r) {
          var row = ws.getRow(r + 1);
          row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: AZUL } };
          if (ncol > 2) ws.mergeCells(r + 1, 2, r + 1, Math.min(ncol, 5));
          row.getCell(2).font = { name: 'Calibri', size: 10 };
        });
        // Encabezados
        A.cab.forEach(function (r) {
          var row = ws.getRow(r + 1); row.height = 30;
          for (var c = 1; c <= ncol; c++) {
            var cel = row.getCell(c);
            cel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r === A.cab[0] ? AZUL : AZUL2 } };
            cel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            cel.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cel.border = { top: { style: 'thin', color: { argb: 'FFFFFFFF' } }, left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
                           bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } }, right: { style: 'thin', color: { argb: 'FFFFFFFF' } } };
          }
        });
        // Datos
        A.datos.forEach(function (r, k) {
          var row = ws.getRow(r + 1);
          for (var c = 1; c <= ncol; c++) {
            var cel = row.getCell(c), v = cel.value;
            cel.border = bordes;
            if (k % 2 === 1) cel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
            if (typeof v === 'number') {
              cel.alignment = { horizontal: 'center', vertical: 'middle' };
              if (esNota[c - 1] && c > 1) {
                cel.numFmt = '0.00';
                if (v < 7) cel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFC00000' } };
              }
            } else {
              var col = colorEstado(v);
              if (col && c > 2) { cel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: col } }; cel.alignment = { horizontal: 'center', vertical: 'middle' }; }
              else cel.alignment = { vertical: 'middle', horizontal: cabTxt[c - 1] === '#' ? 'center' : 'left', wrapText: false };
            }
          }
        });
        // Pie (promedio general, situación)
        A.pie.forEach(function (r) {
          var row = ws.getRow(r + 1);
          row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: AZUL } };
          var v = row.getCell(2);
          if (typeof v.value === 'number') { v.numFmt = '0.00'; v.alignment = { horizontal: 'center' }; }
          var col = colorEstado(v.value);
          v.font = { name: 'Calibri', size: 11, bold: true, color: { argb: col || (typeof v.value === 'number' && v.value < 7 ? 'FFC00000' : AZUL) } };
          v.border = bordes;
        });
        // Combinaciones propias de la hoja (p. ej. nombres de materias en la sábana)
        (h.merges || []).forEach(function (m) { try { ws.mergeCells(m.s.r + 1, m.s.c + 1, m.e.r + 1, m.e.c + 1); } catch (e) {} });
        // Encabezado de dos filas: unir verticalmente las columnas sin subtítulo (#, Estudiante, Prom. general...)
        if (A.cab.length === 2) {
          var c1 = filas[A.cab[0]] || [], c2 = filas[A.cab[1]] || [];
          for (var cc = 0; cc < ncol; cc++) {
            if ((c1[cc] || '') !== '' && (c2[cc] || '') === '') { try { ws.mergeCells(A.cab[0] + 1, cc + 1, A.cab[1] + 1, cc + 1); } catch (e) {} }
          }
        }
        // Pie: el valor ocupa varias columnas para que no se corte
        A.pie.forEach(function (r) { if (ncol > 3 && (filas[r] || []).length <= 2) { try { ws.mergeCells(r + 1, 2, r + 1, Math.min(ncol, 4)); } catch (e) {} } });
        if (A.cab.length) ws.pageSetup.printTitlesRow = (A.cab[0] + 1) + ':' + (A.cab[A.cab.length - 1] + 1);
      });
      var buf = await wb.xlsx.writeBuffer();
      var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = archivo;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    } catch (err) {
      console.error('Excel con diseño falló, uso formato simple', err);
      excelSimple(archivo, hojas);
    }
  };


  /* ---------- CUADRO FINAL DE CALIFICACIONES (formato oficial del colegio) ----------
     Copia exacta del formato "CUADRO DE CALIFICACIONES CORTO":
       logo a la izquierda, nombre del colegio, CUADRO FINAL DE CALIFICACIONES,
       curso + AÑO LECTIVO, JORNADA, materias en vertical con "PF",
       COMPORTAMIENTO, PROM. (fórmula PROMEDIO), OBSERVACIONES y firmas.
     cuadros: [{ curso, titulo, periodo, jornada, materias:[nombre],
                 filas:[{ cedula, nombre, pf:[num|null], comp, obs }] }]   */
  function imgDataURL(url) {
    return fetch(url, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { res(null); }; fr.readAsDataURL(b); }); })
      .catch(function () { return null; });
  }
  function extImg(d) { var m = /image\/(png|jpe?g|gif)/.exec(d || ''); return m ? m[1].replace('jpg', 'jpeg') : 'png'; }
  function colLetra(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  /* Texto del curso como en el formato: "DÉCIMO AÑO DE EDUCACIÓN GENERAL BÁSICA" */
  CB.tituloCurso = function (nombre, nivel) {
    var n = String(nombre || '').trim();
    var bgu = /bgu|bachiller/i.test(n) || /bachiller/i.test(nivel || '');
    var base = n.replace(/\s*(bgu|bachillerato.*)$/i, '').trim().toUpperCase();
    if (bgu) return base + ' AÑO DE BACHILLERATO GENERAL UNIFICADO';
    if (/a[ñn]o/i.test(n)) return n.toUpperCase();
    return base + ' AÑO DE EDUCACIÓN GENERAL BÁSICA';
  };

  CB.cuadroFinal = async function (archivo, cuadros) {
    archivo = archivo.replace(/[^\w\-\.áéíóúñÁÉÍÓÚÑ ]/g, '_');
    if (typeof ExcelJS === 'undefined') { alert('No se pudo cargar la librería de Excel. Revisa tu conexión y vuelve a intentar.'); return; }
    var cfg = _config || {};
    var wb = new ExcelJS.Workbook();
    wb.creator = cfg.nombre_colegio || 'Colegio Charles Babbage'; wb.created = new Date();
    var logo = null, retrato = null;
    try { logo = await CB.selloDataURL(cfg.sello_url); } catch (e) {}
    if (!logo) logo = await imgDataURL('img/logo-colegio.png');
    retrato = await imgDataURL('img/charles-babbage.jpg');
    var idLogo = logo ? wb.addImage({ base64: logo, extension: extImg(logo) }) : null;
    var idRet = retrato ? wb.addImage({ base64: retrato, extension: 'jpeg' }) : null;

    var ARIAL = 'Arial', ROJO = 'FFFF0000';
    var fino = { style: 'thin', color: { argb: 'FF000000' } };
    var caja = { top: fino, left: fino, bottom: fino, right: fino };
    var nombreColegio = String(cfg.nombre_colegio || 'COLEGIO PARTICULAR CHARLES BABBAGE')
      .replace(/\s*MIXTO\s*/i, ' ').replace(/"/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
    var usados = {};

    cuadros.forEach(function (q) {
      var nm = q.materias.length;
      var C_ORD = 2, C_CED = 3, C_NOM = 4, C_M1 = 5;
      var C_COMP = C_M1 + nm, C_PROM = C_COMP + 1, C_OBS = C_PROM + 1;
      var hoja = String(q.curso || 'Curso').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31);
      var h = hoja, k = 2; while (usados[h.toLowerCase()]) h = hoja.slice(0, 28) + ' ' + (k++); usados[h.toLowerCase()] = 1;
      var ws = wb.addWorksheet(h, {
        views: [{ showGridLines: true }],
        pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1,
                     horizontalCentered: true,
                     margins: { left: 0.04, right: 0.04, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 } }
      });
      // Anchos de columna iguales al formato
      ws.getColumn(1).width = 11.71; ws.getColumn(C_ORD).width = 6.43; ws.getColumn(C_CED).width = 19;
      ws.getColumn(C_NOM).width = 34.14;
      for (var c = C_M1; c < C_COMP; c++) ws.getColumn(c).width = 7.29;
      ws.getColumn(C_COMP).width = 6.5; ws.getColumn(C_PROM).width = 7.29; ws.getColumn(C_OBS).width = 14.43;

      function celda(r, c, v, f) {
        var x = ws.getCell(r, c); if (v !== undefined) x.value = v;
        x.font = Object.assign({ name: ARIAL, size: 10, bold: true }, f || {}); return x;
      }
      // Fila 1: nombre del colegio (B1:PROM1)
      ws.mergeCells(1, C_ORD, 1, C_PROM);
      celda(1, C_ORD, nombreColegio, { size: 18 }).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      ws.getRow(1).height = 34.5;
      // Fila 2: título
      ws.mergeCells(2, C_ORD, 2, C_PROM);
      celda(2, C_ORD, 'CUADRO FINAL DE CALIFICACIONES ').alignment = { horizontal: 'center' };
      // Fila 3: curso + año lectivo
      var finCurso = Math.max(C_NOM, C_COMP - 5);
      ws.mergeCells(3, C_ORD, 3, finCurso);
      celda(3, C_ORD, q.titulo).alignment = { horizontal: 'left' };
      celda(3, C_COMP - 1, 'AÑO LECTIVO ' + String(q.periodo || '').replace('-', ' - ')).alignment = { horizontal: 'center' };
      // Fila 5: jornada
      ws.mergeCells(5, C_ORD, 5, finCurso);
      celda(5, C_ORD, 'JORNADA: ' + String(q.jornada || cfg.jornada || 'VESPERTINA').toUpperCase()).alignment = { horizontal: 'left' };
      [2, 3, 4, 5].forEach(function (r) { ws.getRow(r).height = 14.25; });

      // Filas 6-7: encabezado
      var vert = { horizontal: 'center', vertical: 'middle', textRotation: 90, wrapText: true };
      var cab = [[C_ORD, 'ORD'], [C_CED, 'CEDULA'], [C_COMP, 'COMPORTAMIENTO'], [C_OBS, 'OBSERVACIONES']];
      cab.forEach(function (p) { ws.mergeCells(6, p[0], 7, p[0]); celda(6, p[0], p[1], { size: 9 }).alignment = vert; });
      ws.mergeCells(6, C_NOM, 7, C_NOM);
      celda(6, C_NOM, 'APELLIDOS  Y  NOMBRES', { size: 9 }).alignment = { horizontal: 'center', vertical: 'middle' };
      ws.mergeCells(6, C_PROM, 7, C_PROM);
      celda(6, C_PROM, 'PROM.', { size: 9 }).alignment = { horizontal: 'center', vertical: 'middle' };
      q.materias.forEach(function (m, i) {
        celda(6, C_M1 + i, String(m).toUpperCase(), { size: 9 }).alignment = vert;
        celda(7, C_M1 + i, 'PF', { size: 9 }).alignment = { horizontal: 'center', vertical: 'middle' };
      });
      ws.getRow(6).height = 77.25; ws.getRow(7).height = 23.25;
      for (var cc = C_ORD; cc <= C_OBS; cc++) { ws.getCell(6, cc).border = caja; ws.getCell(7, cc).border = caja; }

      // Datos
      var r0 = 8;
      q.filas.forEach(function (f, i) {
        var r = r0 + i, row = ws.getRow(r); row.height = 18.75;
        celda(r, C_ORD, i + 1, { size: 9, bold: false }).alignment = { horizontal: 'center' };
        celda(r, C_CED, f.cedula || null, { size: 9, bold: false }).alignment = { horizontal: 'center' };
        celda(r, C_NOM, String(f.nombre || '').toUpperCase(), { name: 'Calibri', size: 9, bold: false });
        var completo = true, suma = 0;
        f.pf.forEach(function (v, j) {
          var x = celda(r, C_M1 + j, (v === null || v === undefined) ? null : v, { size: 9, bold: false });
          x.numFmt = '0.00';
          if (v === null || v === undefined) completo = false; else { suma += v; if (v < 7) x.font = { name: ARIAL, size: 9, color: { argb: ROJO } }; }
        });
        celda(r, C_COMP, f.comp || null, { size: 9, bold: false }).alignment = { horizontal: 'center' };
        var pr = celda(r, C_PROM, null, { size: 9 });
        pr.numFmt = '0.00'; pr.alignment = { horizontal: 'center' };
        if (nm && completo) {
          var res = Math.round(suma / nm * 100) / 100;
          pr.value = { formula: '+AVERAGE(' + colLetra(C_M1) + r + ':' + colLetra(C_COMP - 1) + r + ')', result: res };
          if (res < 7) pr.font = { name: ARIAL, size: 9, bold: true, color: { argb: ROJO } };
        }
        celda(r, C_OBS, f.obs || null, { size: 9, color: { argb: ROJO } }).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        for (var c2 = C_ORD; c2 <= C_OBS; c2++) ws.getCell(r, c2).border = caja;
      });
      // Notas menores a 7 en rojo aunque se cambien a mano después
      if (q.filas.length && nm) {
        ws.addConditionalFormatting({
          ref: colLetra(C_M1) + r0 + ':' + colLetra(C_PROM) + (r0 + q.filas.length - 1),
          rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['7'], style: { font: { color: { argb: ROJO } } } }]
        });
      }

      // Firmas
      var rf = r0 + q.filas.length + 8;
      ws.mergeCells(rf, 1, rf, 3); ws.mergeCells(rf + 1, 1, rf + 1, 3);
      celda(rf, 1, String(cfg.rector || '').toUpperCase() || '______________________').alignment = { horizontal: 'center' };
      celda(rf + 1, 1, 'RECTORA').alignment = { horizontal: 'center' };
      var s1 = Math.max(C_NOM + 1, C_COMP - 6), s2 = Math.max(s1, C_COMP - 3);
      ws.mergeCells(rf, s1, rf, s2); ws.mergeCells(rf + 1, s1, rf + 1, s2);
      celda(rf, s1, String(cfg.secretaria || '').toUpperCase() || '______________________').alignment = { horizontal: 'center' };
      celda(rf + 1, s1, 'SECRETARIO').alignment = { horizontal: 'center' };

      // Imágenes: logo arriba a la izquierda, retrato arriba a la derecha
      if (idLogo !== null) ws.addImage(idLogo, { tl: { col: 0.08, row: 0.02 }, ext: { width: 61, height: 60 }, editAs: 'oneCell' });
      if (idRet !== null) ws.addImage(idRet, { tl: { col: C_COMP - 1 + 0.55, row: 0.02 }, ext: { width: 49, height: 63 }, editAs: 'oneCell' });

      ws.pageSetup.printArea = 'A1:' + colLetra(C_OBS) + (rf + 1);
      ws.pageSetup.printTitlesRow = '6:7';
    });

    var buf = await wb.xlsx.writeBuffer();
    var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (typeof document === 'undefined') return buf;   // (pruebas)
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = archivo;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };


  /* ---------- ACTA DE COMPROMISO PARA PADRES DE FAMILIA ----------
     Una por materia. Se imprime y el representante la firma con esfero.
     a = { estudiante_nombre, estudiante_cedula, curso, periodo, representante (opcional),
           materia, docente (opcional), trimestre, nota } */
  CB.ACTA_COMPROMISOS = [
    'Velar porque mi hijo/a cumpla con su deber fundamental de estudio y garantizar su participación responsable en todas las actividades del Refuerzo Académico.',
    'Apoyar a mi hijo/a en la organización de su tiempo de estudio en casa, brindándole las condiciones adecuadas para realizar las tareas y actividades asignadas por los docentes.',
    'Supervisar la preparación del material escolar necesario, comprendiendo que el incumplimiento de estas responsabilidades puede afectar su rendimiento académico.',
    'Asistir con puntualidad y regularidad a las reuniones convocadas por las autoridades, DECE, tutores o docentes de mi hijo/a.',
    'Fomentar en mi hijo/a una actitud positiva, responsable y perseverante frente a las tareas escolares y actividades del Refuerzo Pedagógico.',
    'Escuchar y dialogar con mi hijo/a para conocer sus inquietudes, logros y dificultades en el ámbito académico y personal.',
    'Asegurar que mi hijo/a entregue de manera oportuna todas las actividades correspondientes al Refuerzo Pedagógico.',
    'Brindar a mi hijo/a muestras de cariño y afecto, tanto verbal como físico, fortaleciendo su autoestima y motivación.',
    'Reconocer y valorar siempre el esfuerzo, la constancia y la superación de dificultades que mi hijo/a demuestre en su proceso educativo.'
  ];
  CB.actaIntro = function (a) {
    return 'Por medio de la presente yo ' + (a.representante || '______________________________________') +
      ', padre/madre de familia o representante legal de ' + (a.estudiante_nombre || '________________') +
      ' con cédula de identidad ' + (a.estudiante_cedula || '__________') + ', estudiante del ' + (a.curso || '________') +
      ' grado/curso, matriculado en esta institución el año escolar ' + (a.periodo || '') + '.';
  };
  CB.ACTA_CONSCIENTE = 'Consciente de que la educación de mi hijo/a requiere la acción conjunta entre la familia y la institución educativa, y reconociendo la necesidad de que mi representado/a mejore su desempeño en los procesos de aprendizaje, autorizo e impulso su participación en el refuerzo pedagógico, suscribiendo la presente Carta de Compromiso Educativo, mediante la cual asumo los siguientes compromisos:';
  CB.ACTA_CIERRE = 'Firmo la presente Carta de Compromiso Educativo, comprometiéndome a cumplir y hacer cumplir todos los puntos aquí establecidos mientras mi hijo/a permanezca en el proceso de Refuerzo Académico.';
  CB.fechaLarga = function (d) {
    d = d ? new Date(d) : new Date();
    return d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' });
  };

  var _imgsActa = null;
  async function imgsActa() {
    if (_imgsActa) return _imgsActa;
    var r = await Promise.all(['img/escudo-ecuador.png', 'img/logo-acta.png'].map(imgDataURL));
    _imgsActa = { escudo: r[0], logo: r[1] }; return _imgsActa;
  }

  /* Genera el PDF del acta de una materia. accion: 'imprimir' abre el cuadro de
     impresión; 'descargar' (por defecto) guarda el archivo. */
  CB.actaPDF = async function (a, accion) {
    if (!window.jspdf) { alert('No se pudo cargar el generador de PDF. Revisa tu conexión.'); return; }
    // La pestaña se abre antes de generar el PDF para que el navegador no la bloquee.
    // En Android el navegador no muestra PDF en una pestaña: ahí se descarga y se imprime desde el visor.
    var ventana = accion === 'imprimir' && !/Android/i.test(navigator.userAgent) ? window.open('', '_blank') : null;
    var cfg = _config || {};
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    var W = 210, mx = 22, ancho = W - 2 * mx, y;
    var im = await imgsActa();
    if (im.escudo) try { doc.addImage(im.escudo, 'PNG', 19, 9, 24, 27); } catch (e) {}
    if (im.logo) try { doc.addImage(im.logo, 'PNG', W - 45, 10, 26, 26); } catch (e) {}
    doc.setFont('times', 'bold'); doc.setFontSize(14); doc.setTextColor(0);
    doc.text('COLEGIO PARTICULAR', W / 2, 15, { align: 'center' });
    doc.text('“CHARLES BABBAGE”', W / 2, 21, { align: 'center' });
    doc.setFont('times', 'normal'); doc.setFontSize(9); doc.setTextColor(200, 0, 0);
    doc.text('Con Disciplina Militar', W / 2, 25.5, { align: 'center' });
    doc.setTextColor(0); doc.setFont('times', 'bold');
    doc.text('Código AMIE ' + (cfg.amie || '17H03232'), W / 2, 29.5, { align: 'center' });
    doc.text('Condecoración Excelencia Educativa “RITA LECUMBERRI”', W / 2, 33.5, { align: 'center' });

    doc.setFontSize(12); y = 45;
    doc.text('ACTA DE COMPROMISO PARA PADRES DE FAMILIA', W / 2, y, { align: 'center' });
    y += 4;
    var lineasMat = doc.splitTextToSize('Asignatura: ' + (a.materia || ''), ancho - 6);
    var altoCaja = 8 + lineasMat.length * 5;
    doc.setDrawColor(0); doc.setLineWidth(0.3); doc.rect(mx, y, ancho, altoCaja);
    doc.setFontSize(11); doc.text(lineasMat, mx + 3, y + 5);
    doc.setFont('times', 'normal'); doc.setFontSize(10);
    doc.text('Trimestre: ' + a.trimestre + '     Nota: ' + Number(a.nota).toFixed(2) + (a.docente ? '     Docente: ' + a.docente : ''),
      mx + 3, y + altoCaja - 2.5);
    y += altoCaja + 7;
    doc.setFont('times', 'normal'); doc.setFontSize(11.5);
    function parrafo(t, sangria, gris) {
      doc.setTextColor(gris ? 70 : 0);
      var lineas = doc.splitTextToSize(t, ancho - (sangria || 0));
      doc.text(lineas, mx + (sangria || 0), y, { align: 'justify', maxWidth: ancho - (sangria || 0), lineHeightFactor: 1.25 });
      y += lineas.length * 11.5 * 0.3528 * 1.25 + 3.5;
    }
    parrafo(CB.actaIntro(a));
    parrafo(CB.ACTA_CONSCIENTE, 0, true);
    CB.ACTA_COMPROMISOS.forEach(function (c, i) {
      doc.setTextColor(0); doc.text((i + 1) + '.', mx + 2, y);
      var lineas = doc.splitTextToSize(c, ancho - 9);
      doc.text(lineas, mx + 9, y, { align: 'justify', maxWidth: ancho - 9, lineHeightFactor: 1.2 });
      y += lineas.length * 11.5 * 0.3528 * 1.2 + 1.2;
    });
    y += 4;
    parrafo(CB.ACTA_CIERRE);
    // Espacios para llenar y firmar a mano
    y += 3;
    doc.text('Lugar y fecha: Sangolquí, ______ de ____________________ de ________', mx, y);
    y += 24;
    doc.line(mx, y, mx + 85, y);
    doc.setFontSize(10);
    doc.text('Firma del padre/madre o representante legal', mx, y + 5);
    doc.text('Nombre: ' + (a.representante || '____________________________________________'), mx, y + 12);
    doc.text('C.I.: ______________________________', mx, y + 19);
    var nombre = ('Acta_compromiso_' + (a.estudiante_nombre || 'estudiante') + '_' + (a.materia || '') + '_T' + a.trimestre)
      .normalize('NFD').replace(/[^\w\s-]/g, '').replace(/\s+/g, '_') + '.pdf';
    if (!ventana) { doc.save(nombre); return; }
    doc.autoPrint();
    ventana.location.href = doc.output('bloburl');
  };

  /* Respaldo: Excel sin formato (SheetJS) si ExcelJS no cargó */
  function excelSimple(archivo, hojas) {
    if (typeof XLSX === 'undefined') { alert('No se pudo cargar la librería de Excel. Revisa tu conexión.'); return; }
    var wb = XLSX.utils.book_new(), usados = {};
    hojas.forEach(function (h) {
      var ws = XLSX.utils.aoa_to_sheet(h.filas);
      if (h.anchos) ws['!cols'] = h.anchos.map(function (w) { return { wch: w }; });
      if (h.merges) ws['!merges'] = h.merges;
      XLSX.utils.book_append_sheet(wb, ws, nombreHoja(h.nombre, usados));
    });
    XLSX.writeFile(wb, archivo);
  }

  /* Celda numérica para Excel: número real (no texto) o vacío */
  CB.xn = function (v) { return (v === null || v === undefined || isNaN(v)) ? '' : Math.round(v * 100) / 100; };

  /* ---------- Imagen: validar y reducir antes de subir ---------- */
  CB.prepararImagen = function (file, maxLado, tipo) {
    return new Promise(function (res, rej) {
      if (!file) return rej(new Error('Selecciona una imagen'));
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return rej(new Error('Formato no válido. Usa PNG o JPG.'));
      if (file.size > 8 * 1024 * 1024) return rej(new Error('La imagen pesa más de 8 MB.'));
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var esc = Math.min(1, maxLado / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('No se pudo procesar la imagen')); },
                 tipo || 'image/png', 0.9);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen')); };
      img.src = url;
    });
  };

  /* ---------- Mi cuenta / cambio de contraseña (modal propio) ---------- */
  var CSS_MODAL = '#cb-cuenta{position:fixed;inset:0;background:rgba(10,10,20,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:"DM Sans",sans-serif}' +
    '#cb-cuenta .cbx{background:#fff;border-radius:14px;max-width:440px;width:100%;max-height:92vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.35)}' +
    '#cb-cuenta .cbh{padding:16px 20px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center}' +
    '#cb-cuenta .cbh h3{font-family:Cinzel,serif;font-size:1rem;margin:0;color:#1a1a2e}' +
    '#cb-cuenta .cbb{padding:16px 20px}' +
    '#cb-cuenta h4{font-size:.78rem;text-transform:uppercase;letter-spacing:.08em;color:#9b1626;margin:14px 0 8px}' +
    '#cb-cuenta label{display:block;font-size:.68rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#888;margin:8px 0 4px}' +
    '#cb-cuenta input{width:100%;padding:9px 11px;border:1px solid #ddd;border-radius:8px;font-size:.86rem;box-sizing:border-box}' +
    '#cb-cuenta button.cbp{margin-top:10px;width:100%;padding:10px;border:none;border-radius:8px;background:linear-gradient(135deg,#9b1626,#c41e36);color:#fff;font-weight:600;cursor:pointer}' +
    '#cb-cuenta button.cbp:disabled{opacity:.6}' +
    '#cb-cuenta .cbx-close{background:none;border:none;font-size:1.1rem;cursor:pointer;color:#888}' +
    '#cb-cuenta .cbm{font-size:.78rem;margin-top:8px;padding:8px 10px;border-radius:8px;display:none;line-height:1.45}' +
    '#cb-cuenta .ok{background:rgba(22,163,74,.08);color:#15803d;display:block}#cb-cuenta .err{background:rgba(155,22,38,.08);color:#9b1626;display:block}' +
    '#cb-cuenta .nota{font-size:.74rem;color:#888;line-height:1.45}';

  function msg(id, txt, ok) { var el = document.getElementById(id); el.className = 'cbm ' + (ok ? 'ok' : 'err'); el.innerHTML = txt; }

  /* opciones: { forzado: bool, esEstudiante: bool } */
  CB.abrirMiCuenta = async function (sb, op) {
    op = op || {};
    var ses = (await sb.auth.getSession()).data.session;
    if (!ses) return;
    var uid = ses.user.id;
    var p = (await sb.from('profiles').select('cedula,correo,telefono').eq('id', uid).maybeSingle()).data || {};
    var est = op.esEstudiante ? ((await sb.from('estudiantes').select('representante,telefono_rep').eq('user_id', uid).maybeSingle()).data || {}) : null;
    if (!document.getElementById('cb-cuenta-css')) {
      var st = document.createElement('style'); st.id = 'cb-cuenta-css'; st.textContent = CSS_MODAL; document.head.appendChild(st);
    }
    var old = document.getElementById('cb-cuenta'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'cb-cuenta';
    var E = CB.esc;
    d.innerHTML = '<div class="cbx"><div class="cbh"><h3>' + (op.forzado ? '🔐 Crea tu contraseña' : '👤 Mi cuenta') + '</h3>' +
      (op.forzado ? '' : '<button class="cbx-close" onclick="document.getElementById(\'cb-cuenta\').remove()">✕</button>') + '</div><div class="cbb">' +
      (op.forzado ? '<p class="nota">Por seguridad debes cambiar la contraseña inicial (tu cédula) antes de continuar.</p>' : '') +
      '<h4>Contraseña</h4>' +
      '<label>Nueva contraseña</label><input type="password" id="cbc-c1" minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres, letras y números">' +
      '<label>Repite la contraseña</label><input type="password" id="cbc-c2" minlength="8" autocomplete="new-password">' +
      '<button class="cbp" id="cbc-bclave">Cambiar contraseña</button><div class="cbm" id="cbc-mclave"></div>' +
      (op.forzado ? '' :
        '<h4>' + (op.esEstudiante ? 'Correo del representante' : 'Correo') + '</h4><p class="nota">' + (op.esEstudiante ? 'Tu correo o el de tu representante. Si olvidas la contraseña, el enlace para crear una nueva llega aquí. Sigues entrando con tu cédula.' :
          'Si olvidas tu contraseña, el enlace para crear una nueva llega a este correo. Sigues entrando con tu cédula.') + '</p>' +
        '<input type="email" id="cbc-correo" value="' + E(p.correo || (ses.user.email && ses.user.email.indexOf('@charlesbabbage.edu.ec') < 0 ? ses.user.email : '')) + '" placeholder="tucorreo@gmail.com">' +
        '<button class="cbp" id="cbc-bcorreo">Guardar correo</button><div class="cbm" id="cbc-mcorreo"></div>' +
        '<h4>Datos de contacto</h4>' +
        '<label>Mi teléfono</label><input id="cbc-tel" value="' + E(p.telefono || '') + '">' +
        (est ? '<label>Nombre del representante</label><input id="cbc-rep" value="' + E(est.representante || '') + '">' +
               '<label>Teléfono del representante</label><input id="cbc-telrep" value="' + E(est.telefono_rep || '') + '">' : '') +
        '<button class="cbp" id="cbc-bdatos">Guardar datos</button><div class="cbm" id="cbc-mdatos"></div>') +
      '</div></div>';
    document.body.appendChild(d);

    document.getElementById('cbc-bclave').onclick = async function () {
      var b = this, c1 = document.getElementById('cbc-c1').value, c2 = document.getElementById('cbc-c2').value;
      if (c1.length < 8) return msg('cbc-mclave', 'Mínimo 8 caracteres.');
      if (c1 !== c2) return msg('cbc-mclave', 'Las contraseñas no coinciden.');
      if (/^\d+$/.test(c1)) return msg('cbc-mclave', 'Usa letras y números, no solo números.');
      if (p.cedula && c1.indexOf(p.cedula) >= 0) return msg('cbc-mclave', 'No puede contener tu cédula.');
      b.disabled = true;
      var r = await sb.auth.updateUser({ password: c1 });
      b.disabled = false;
      if (r.error) return msg('cbc-mclave', /different|same/i.test(r.error.message) ? 'Debe ser distinta de la anterior.' : E(r.error.message));
      await sb.rpc('cb_clave_cambiada');
      msg('cbc-mclave', '✅ Contraseña cambiada. Úsala la próxima vez que entres.', true);
      document.getElementById('cbc-c1').value = ''; document.getElementById('cbc-c2').value = '';
      if (op.forzado) setTimeout(function () { d.remove(); }, 1200);
    };
    if (op.forzado) return;
    document.getElementById('cbc-bcorreo').onclick = async function () {
      var b = this, em = document.getElementById('cbc-correo').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return msg('cbc-mcorreo', 'Escribe un correo válido.');
      b.disabled = true;
      var r = await sb.functions.invoke('mi-cuenta', { body: { email: em } });
      b.disabled = false;
      var err = r.error ? r.error.message : (r.data && r.data.error);
      if (err) return msg('cbc-mcorreo', 'No se guardó: ' + E(err));
      msg('cbc-mcorreo', '✅ Correo guardado. Si olvidas la contraseña, pulsa “¿Olvidaste tu contraseña?” en el ingreso y el enlace llegará a <b>' + E(em) + '</b>.', true);
    };
    document.getElementById('cbc-bdatos').onclick = async function () {
      var b = this; b.disabled = true;
      var r = await sb.rpc('cb_guardar_mis_datos', {
        p_telefono: document.getElementById('cbc-tel').value,
        p_representante: est ? document.getElementById('cbc-rep').value : null,
        p_telefono_rep: est ? document.getElementById('cbc-telrep').value : null });
      b.disabled = false;
      if (r.error) return msg('cbc-mdatos', 'No se guardó: ' + E(r.error.message));
      msg('cbc-mdatos', '✅ Datos guardados.', true);
    };
  };

  /* Si el usuario aún no cambió su contraseña inicial, se le obliga aquí mismo */
  CB.exigirCambioClave = async function (sb, esEstudiante) {
    try {
      var ses = (await sb.auth.getSession()).data.session; if (!ses) return;
      var r = await sb.from('profiles').select('clave_cambiada').eq('id', ses.user.id).maybeSingle();
      if (r.data && r.data.clave_cambiada === false) CB.abrirMiCuenta(sb, { forzado: true, esEstudiante: esEstudiante });
    } catch (e) {}
  };

  global.CB = CB;
})(window);
