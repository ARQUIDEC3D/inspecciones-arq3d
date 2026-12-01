// visor.js — Visor de Ficha Técnica Imprimible SPAP (Optimizado para ahorro de papel)

window.PANEL_VISOR = {
  inspeccionActual: null,

  async abrir(idInspeccion, autoImprimir = false) {
    if (!window.DB) return;
    const insp = await window.DB.get("inspecciones", idInspeccion);
    if (!insp) {
      alert("No se encontró la inspección solicitada.");
      return;
    }

    this.inspeccionActual = insp;
    this.renderModal();

    if (autoImprimir) {
      setTimeout(() => this.imprimirFicha(), 350);
    }
  },

  imprimirFicha() {
    if (window.AndroidBridge && typeof window.AndroidBridge.printDocument === "function") {
      window.AndroidBridge.printDocument();
    } else {
      window.print();
    }
  },

  descargarDocumentoHtml() {
    const el = document.querySelector(".print-page");
    if (!el) return;
    const nombre = this.inspeccionActual?.seccion1?.nombre_apellidos || "PRODUCTOR";
    const cedula = this.inspeccionActual?.seccion1?.cedula_rif || "CEDULA";
    const nombreArchivo = `FICHA_${window.UTILS?.limpiarNombreArchivo(nombre + '_' + cedula) || (nombre + '_' + cedula)}.html`;

    const htmlDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${nombreArchivo}</title>
  <style>
    body { font-family: "Times New Roman", Times, Georgia, serif; font-size: 10.5pt; color: #000; margin: 20px; line-height: 1.3; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #000; padding: 4px 6px; font-size: 9.5pt; }
    th { background: #f0f0f0; }
    .print-header { border: 1px solid #000; padding: 14px; text-align: center; margin-bottom: 16px; }
    .print-header h1 { font-size: 14pt; font-weight: bold; margin: 4px 0; text-transform: uppercase; }
    .print-header h2 { font-size: 12pt; font-weight: normal; margin-bottom: 6px; }
    .print-footer { border-top: 1px solid #000; padding-top: 10px; margin-top: 20px; font-size: 9pt; }
    .signature-boxes { display: flex; justify-content: space-between; margin-top: 40px; padding: 0 30px; }
    .signature-line { width: 240px; border-top: 1px solid #000; text-align: center; padding-top: 4px; }
    @media print { @page { size: A4; margin: 1.5cm; } }
  </style>
</head>
<body>
  ${el.innerHTML}
</body>
</html>`;

    if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === "function") {
      const base64 = btoa(unescape(encodeURIComponent(htmlDoc)));
      window.AndroidBridge.saveFile(nombreArchivo, base64, "text/html");
    } else {
      const blob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombreArchivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    }
  },

  renderModal() {
    const insp = this.inspeccionActual;
    const s1 = insp.seccion1 || {};
    const s2 = insp.seccion2 || {};
    const s3 = insp.seccion3 || {};
    const s4 = insp.seccion4 || {};
    const s5 = insp.seccion5 || {};
    const s6 = insp.seccion6 || {};
    const s7 = insp.seccion7 || {};
    const s8 = insp.seccion8 || {};
    const s9 = insp.seccion9 || {};

    const esNoOficial = insp.es_correccion_no_oficial === "SI";

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "visor-ficha-modal";
    modal.style.padding = "0";

    modal.innerHTML = `
      <div style="width:100%; height:100%; background:var(--bg); overflow-y:auto; padding:20px;">
        <!-- Barra de herramientas (No se imprime) -->
        <div class="no-print" style="max-width:900px; margin:0 auto 16px auto; display:flex; justify-content:space-between; align-items:center; background:var(--surface); padding:14px 20px; border-radius:var(--radius); border:1px solid var(--border); flex-wrap:wrap; gap:12px;">
          <button class="btn btn-secondary btn-sm" onclick="document.getElementById('visor-ficha-modal').remove()">⬅ Volver</button>
          <div style="font-weight:700; color:var(--primary); font-size:1.05rem;">Visor de Ficha Oficial SPAP</div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <button class="btn btn-primary" style="background:#1B5E20; color:#FFFFFF; font-size:1rem; font-weight:700; padding:10px 22px; border-radius:8px; box-shadow:0 3px 12px rgba(27,94,32,0.4);" onclick="window.PANEL_VISOR.imprimirFicha()">
              💾 Guardar / Imprimir PDF
            </button>
            <button class="btn btn-secondary btn-sm" onclick="window.PANEL_VISOR.descargarDocumentoHtml()">💾 Guardar Ficha HTML</button>
            <button class="btn btn-secondary btn-sm" onclick="window.PANEL_LISTADO.descargarCsv('${insp.id_inspeccion}')">📄 Descargar CSV</button>
          </div>
        </div>

        <div class="no-print" style="max-width:900px; margin:0 auto 16px auto; background:rgba(27,94,32,0.08); border-left:4px solid var(--primary); padding:10px 14px; border-radius:6px; font-size:0.85rem; color:var(--text);">
          💡 <strong>Guía para descargar en PDF:</strong> Al pulsar el botón verde, en la ventana de vista previa elija en la opción <strong>Destino: "Guardar como PDF"</strong> para descargarlo completo en su dispositivo.
        </div>

        ${esNoOficial ? `
          <div class="watermark-correction">CORRECCIÓN NO OFICIAL</div>
          <div class="no-print" style="max-width:900px; margin:0 auto 16px auto; background:rgba(198,40,40,0.1); border:1px solid var(--danger); padding:12px; border-radius:8px; color:var(--danger); font-weight:600;">
            ⚠️ Esta ficha es una corrección no oficial realizada por supervisión. Motivo: ${insp.motivo_correccion || 'Corrección administrativa'}
          </div>
        ` : ''}

        <!-- Documento Imprimible A4 -->
        <div class="print-page" style="max-width:900px; margin:0 auto; background:#FFFFFF; color:#000000; padding:30px; border:1px solid var(--border); box-shadow:0 4px 14px rgba(0,0,0,0.08);">
          
          <!-- Encabezado textual oficial sin logo -->
          <div class="print-header">
            <h2>FICHA DE CARACTERIZACIÓN</h2>
            <h1>DEL SUJETO INSPECCIONADO</h1>
            <h2>(${s1.nombre_apellidos || 'SIN NOMBRE'} — ${s1.cedula_rif || 'SIN CÉDULA'})</h2>
            <div style="font-size:10pt; font-style:italic; margin-top:4px;">Sistema Inspecciones ARQ 3D</div>
          </div>

          <!-- 1. Datos personales -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">1. Datos Personales del Solicitante</h3>
            <table class="print-table">
              <tr>
                <td style="width:25%;"><strong>Naturaleza:</strong> ${s1.naturaleza || '-'}</td>
                <td style="width:25%;"><strong>Sujeto:</strong> ${s1.tipo_sujeto || '-'}</td>
                <td style="width:25%;"><strong>Cédula/RIF:</strong> ${s1.cedula_rif || '-'}</td>
                <td style="width:25%;"><strong>Edad/Género:</strong> ${s1.edad || '-'} años / ${s1.genero || '-'}</td>
              </tr>
              <tr>
                <td colspan="2"><strong>Nombre o Razón Social:</strong> ${s1.nombre_apellidos || '-'}</td>
                <td><strong>Teléfono:</strong> ${s1.telefonos || '-'}</td>
                <td><strong>Ocupación:</strong> ${s1.tiempo_ocupacion_anios || 0} años, ${s1.tiempo_ocupacion_meses || 0} meses</td>
              </tr>
              <tr>
                <td><strong>Estado:</strong> ${s1.estado || '-'}</td>
                <td><strong>Municipio:</strong> ${s1.municipio || '-'}</td>
                <td><strong>Parroquia:</strong> ${s1.parroquia || '-'}</td>
                <td><strong>Sector:</strong> ${s1.sector || '-'}</td>
              </tr>
              <tr>
                <td colspan="4"><strong>Dirección:</strong> ${s1.direccion || '-'}</td>
              </tr>
              <tr>
                <td colspan="4" style="background:#f9f9f9; font-weight:bold;">
                  Superficie Total del Predio: ${parseFloat(s1.superficie_predio_ha || 0).toFixed(4)} ha
                  (${s1.superficie_origen === 'CALCULADA_MAPA' ? 'Calculada del Mapa' : 'Ingresada Manualmente'})
                  ${(s1.altura_promedio_msnm !== "" && s1.altura_promedio_msnm !== null && s1.altura_promedio_msnm !== undefined)
                    ? ` &nbsp;|&nbsp; Altura promedio: ${s1.altura_promedio_msnm} m s. n. m.`
                    : ''}
                </td>
              </tr>
            </table>
          </div>

          <!-- 2. Linderos -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">2. Linderos del Predio (${s2.nombre_predio || '-'})</h3>
            <table class="print-table">
              <tr><td><strong>Norte:</strong> ${s2.lindero_norte || '-'}</td><td><strong>Sur:</strong> ${s2.lindero_sur || '-'}</td></tr>
              <tr><td><strong>Este:</strong> ${s2.lindero_este || '-'}</td><td><strong>Oeste:</strong> ${s2.lindero_oeste || '-'}</td></tr>
            </table>
          </div>

          <!-- 3. Organización y tenencia -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">3. Comercialización y Organización Social</h3>
            <table class="print-table">
              <tr>
                <td style="width:40%;"><strong>Tipo de Tenencia:</strong> ${s3.tipo_tenencia || '-'}</td>
                <td style="width:60%;"><strong>Organización Social:</strong> ${(s3.organizacion_social || []).join(', ') || 'Ninguna'}</td>
              </tr>
            </table>
          </div>

          <!-- 4. Infraestructuras -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">4. Infraestructura y Servicios</h3>
            <table class="print-table">
              <thead>
                <tr><th>Tipo</th><th>Materiales</th><th>Condición</th><th>Área (m²)</th><th>Propósito</th></tr>
              </thead>
              <tbody>
                ${(s4.infraestructuras || []).map(inf => `
                  <tr>
                    <td>${inf.tipo}</td>
                    <td>${inf.materiales}</td>
                    <td>${inf.condicion}</td>
                    <td style="text-align:right;">${inf.area_m2 || 0}</td>
                    <td>${inf.proposito || '-'}</td>
                  </tr>
                `).join('') || '<tr><td colspan="5">No registradas</td></tr>'}
              </tbody>
            </table>
            ${(s4.riegos || []).length ? `
              <table class="print-table" style="margin-top:4px;">
                <thead>
                  <tr><th>Método de Riego</th><th>Condición</th><th>Área (ha)</th></tr>
                </thead>
                <tbody>
                  ${(s4.riegos || []).map(rg => `
                    <tr>
                      <td>${rg.tipo || '-'}</td>
                      <td>${rg.condicion || '-'}</td>
                      <td style="text-align:right;">${rg.area_ha !== "" && rg.area_ha !== undefined ? parseFloat(rg.area_ha || 0).toFixed(4) : '-'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}
            ${(s4.maquinaria || []).length ? `
              <table class="print-table" style="margin-top:4px;">
                <thead>
                  <tr><th>Maquinaria / Equipo</th><th>Condición</th><th>Cantidad</th></tr>
                </thead>
                <tbody>
                  ${(s4.maquinaria || []).map(mq => `
                    <tr>
                      <td>${mq.tipo || '-'}</td>
                      <td>${mq.condicion || '-'}</td>
                      <td style="text-align:right;">${mq.cantidad !== "" && mq.cantidad !== undefined ? mq.cantidad : '-'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}
          </div>

          <!-- 5. Condiciones físicas y suelo -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">5. Condiciones Físicas y Clases de Suelo (LTDA)</h3>
            <table class="print-table">
              <tr>
                <td><strong>Relieve:</strong> ${(s5.relieve || []).join(', ') || '-'}</td>
                <td><strong>Pendiente:</strong> ${(s5.pendiente || []).join(', ') || '-'}</td>
              </tr>
              <tr>
                <td colspan="2">
                  <strong>Clase de suelo (LTDA):</strong>
                  ${(s5.clase_suelo || []).map(cs => typeof cs === 'string' ? cs : (cs.clase || '')).filter(Boolean).join(', ') || 'No determinadas'}
                </td>
              </tr>
            </table>
          </div>

          <!-- 6. Producción -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">6. Producción Agrícola y Animal</h3>
            <table class="print-table">
              <thead>
                <tr><th>Rubro Vegetal</th><th>Área Actual (ha)</th><th>Cantidad Plantas</th><th>Manejo</th></tr>
              </thead>
              <tbody>
                ${(s6.rubros_vegetales || []).map(r => `
                  <tr>
                    <td>${r.rubro}</td>
                    <td style="text-align:right;">${parseFloat(r.existente_ha || 0).toFixed(4)}</td>
                    <td style="text-align:right;">${r.existente_cantidad || 0}</td>
                    <td>${r.manejo || 'Convencional'}</td>
                  </tr>
                `).join('') || '<tr><td colspan="4">Sin rubros vegetales registrados</td></tr>'}
              </tbody>
            </table>
            <table class="print-table" style="margin-top:4px;">
              <thead>
                <tr><th>Especie Animal</th><th>Propósito</th><th>Cabezas</th><th>Pasto Asoc. (ha)</th></tr>
              </thead>
              <tbody>
                ${(s6.produccion_animal || []).map(a => `
                  <tr>
                    <td>${a.categoria}</td>
                    <td>${a.proposito}</td>
                    <td style="text-align:right;">${a.existente_cantidad || 0}</td>
                    <td style="text-align:right;">${parseFloat(a.superficie_ha || 0).toFixed(4)}</td>
                  </tr>
                `).join('') || '<tr><td colspan="4">Sin producción animal registrada</td></tr>'}
              </tbody>
            </table>
          </div>

          <!-- 7. Cuadro de Superficie Oficial -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">7. Cuadro de Distribución de Superficie (SPAP)</h3>
            <table class="print-table">
              <thead>
                <tr><th>Concepto</th><th style="text-align:right;">Superficie (ha)</th><th style="text-align:right;">% del Total</th></tr>
              </thead>
              <tbody>
                <tr><td>Área Con Producción</td><td style="text-align:right;">${(s7.superficie_con_produccion_ha || 0).toFixed(4)}</td><td style="text-align:right;">${(s7.superficie_con_produccion_pct || 0).toFixed(2)} %</td></tr>
                <tr><td>Área Sin Producción (Aprovechable)</td><td style="text-align:right;">${(s7.superficie_sin_produccion_ha || 0).toFixed(4)}</td><td style="text-align:right;">${(s7.superficie_sin_produccion_pct || 0).toFixed(2)} %</td></tr>
                <tr><td>Área No Aprovechable</td><td style="text-align:right;">${(s7.superficie_no_aprovechable_ha || 0).toFixed(4)}</td><td style="text-align:right;">${(s7.superficie_no_aprovechable_pct || 0).toFixed(2)} %</td></tr>
                <tr><td>Reserva Legal (10%)</td><td style="text-align:right;">${(s7.superficie_reserva_ha || 0).toFixed(4)}</td><td style="text-align:right;">${(s7.superficie_reserva_pct || 10).toFixed(2)} %</td></tr>
                <tr style="font-weight:bold; background:#f0f0f0;"><td>SUPERFICIE TOTAL DEL PREDIO</td><td style="text-align:right;">${parseFloat(s1.superficie_predio_ha || 0).toFixed(4)}</td><td style="text-align:right;">100.00 %</td></tr>
              </tbody>
            </table>
          </div>

          <!-- 8. Lotes Georreferenciados -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">8. Lotes y Coordenadas del Predio (Formato ATANCHA)</h3>
            <table class="print-table">
              <thead>
                <tr><th>Lote</th><th>Vértices</th><th>Área (m²)</th><th>Área (ha)</th><th>Zona UTM</th></tr>
              </thead>
              <tbody>
                ${(s8.lotes || []).map((lt, idx) => `
                  <tr>
                    <td>${lt.nombre || ('Lote ' + (idx + 1))}</td>
                    <td>${lt.vertices?.length || 0}</td>
                    <td style="text-align:right;">${lt.area_m2 || 0}</td>
                    <td style="text-align:right; font-weight:bold;">${parseFloat(lt.area_ha || 0).toFixed(4)}</td>
                    <td>${lt.zona_utm || '19N'}</td>
                  </tr>
                `).join('') || '<tr><td colspan="5">No hay lotes georreferenciados</td></tr>'}
              </tbody>
            </table>
          </div>

          <!-- 9. Observaciones -->
          <div class="print-section-block">
            <h3 style="font-size:11pt; border-bottom:1px solid #000; padding-bottom:2px; margin-bottom:6px; text-transform:uppercase;">9. Observaciones Generales</h3>
            <p style="font-size:9.5pt; text-align:justify; padding:6px; border:1px solid #000; min-height:50px;">
              ${s9.observaciones || 'Sin observaciones registradas durante la inspección.'}
            </p>
          </div>

          <!-- Pie textual oficial con firmas físicas -->
          <div class="print-footer">
            <p style="font-weight:bold; margin-bottom:4px;">Ficha generada por Inspecciones ARQ 3D — Para el Instituto Nacional de Tierras</p>
            <p style="font-size:8.5pt; color:#444;">${window.CONFIG?.DEVELOPER_CREDIT}</p>
            <p style="margin-top:4px;">
              Inspección realizada por: ${insp.correo_creador} | Fecha de inspección: ${window.UTILS?.formatearFechaHoraVE(insp.timestamp_inspeccion)}<br>
              ID de inspección: ${insp.id_inspeccion}
            </p>

            <div class="signature-boxes">
              <div class="signature-line">
                Firma del productor
              </div>
              <div class="signature-line">
                Firma del técnico
              </div>
            </div>
          </div>

        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }
};
