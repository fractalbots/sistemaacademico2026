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
    var cfg = { periodo_actual: '2025-2026', sello_url: null,
                nombre_colegio: 'COLEGIO PARTICULAR MIXTO "CHARLES BABBAGE"' };
    try {
      var r = await sb.from('configuracion').select('clave,valor');
      (r.data || []).forEach(function (x) { if (x.valor !== null && x.valor !== '') cfg[x.clave] = x.valor; });
    } catch (e) { /* tabla aún no creada: usar valores por defecto */ }
    _config = cfg;
    return cfg;
  };
  CB.periodo = function () { return (_config && _config.periodo_actual) || '2025-2026'; };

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
    doc.text('Rector(a)', 55, y + 5, { align: 'center' });
    doc.text('Secretaría', W - 55, y + 5, { align: 'center' });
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
        '<h4>Correo</h4><p class="nota">' + (op.esEstudiante ? 'Tu correo personal, para que el colegio pueda contactarte. Sigues entrando con tu cédula.' :
          'Con este correo entras al sistema y recibes el enlace si olvidas tu contraseña.') + '</p>' +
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
      msg('cbc-mcorreo', r.data && r.data.acceso_con_correo ? '✅ Guardado. Desde ahora entras con <b>' + E(em) + '</b>.' : '✅ Correo guardado.', true);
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
