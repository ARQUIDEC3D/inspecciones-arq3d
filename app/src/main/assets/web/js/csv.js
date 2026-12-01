// csv.js — Generador y exportador del archivo de coordenadas para el sistema ATANCHA (Descarga real Android y Web)

window.CSV = {
  // Genera el contenido con formato estricto de tabulaciones (\t)
  generarContenidoCsv(lotes = []) {
    if (!lotes || !lotes.length) return "";

    let lineas = ["LOTE\tPUNTO\tESTE\tNORTE"];

    lotes.forEach((lote, idxLote) => {
      const numLote = idxLote + 1;
      const vertices = lote.vertices || [];
      if (!vertices.length) return;

      // Puntos 1, 2, ... N
      vertices.forEach((v, idxPunto) => {
        const puntoNum = idxPunto + 1;
        const este = Math.round(v.utm_este || 0);
        const norte = Math.round(v.utm_norte || 0);
        lineas.push(`${numLote}\t${puntoNum}\t${este}\t${norte}`);
      });

      // Punto de cierre obligatorio: 0 repitiendo exactamente las coordenadas del punto 1
      const primerPunto = vertices[0];
      const este0 = Math.round(primerPunto.utm_este || 0);
      const norte0 = Math.round(primerPunto.utm_norte || 0);
      lineas.push(`${numLote}\t0\t${este0}\t${norte0}`);
    });

    return lineas.join("\r\n") + "\r\n";
  },

  generarNombreArchivo(inspeccion) {
    const nombre = inspeccion?.seccion1?.nombre_apellidos || "PRODUCTOR";
    const cedula = inspeccion?.seccion1?.cedula_rif || "CEDULA";
    const base = `${nombre}_${cedula}`.trim().replace(/\s+/g, "_");
    const limpia = window.UTILS ? window.UTILS.limpiarNombreArchivo(base) : base;
    return `${limpia}.csv`;
  },

  async descargarCsv(inspeccion, lotes = []) {
    if (!lotes.length && inspeccion?.seccion8?.lotes?.length) {
      lotes = inspeccion.seccion8.lotes;
    }

    if (!lotes.length) {
      alert("⚠️ No hay lotes georreferenciados para generar el CSV de ATANCHA. Debe trazar al menos un polígono en el mapa (Sección 8).");
      return;
    }

    const contenido = this.generarContenidoCsv(lotes);
    const nombreArchivo = this.generarNombreArchivo(inspeccion);

    // 1. Guardar permanentemente en la base de datos interna
    if (inspeccion) {
      inspeccion.csv_coordenadas_contenido = contenido;
      inspeccion.nombre_archivo_csv = nombreArchivo;
      inspeccion.csv_generado = "SI";
      inspeccion.fecha_csv = new Date().toISOString();

      if (window.DB) {
        await window.DB.put("inspecciones", inspeccion);
      }
      if (!inspeccion.es_borrador && inspeccion.id_inspeccion && window.SYNC?.encolarAccion) {
        await window.SYNC.encolarAccion("marcar_csv_generado", inspeccion.id_inspeccion);
      }
    }

    // 2. Ejecutar descarga nativa en Android a través del puente de la app
    let guardadoEnAndroid = false;
    if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === "function") {
      try {
        // Codificar a base64 manejando caracteres UTF-8
        const base64 = btoa(unescape(encodeURIComponent(contenido)));
        guardadoEnAndroid = window.AndroidBridge.saveFile(nombreArchivo, base64, "text/csv");
      } catch (e) {
        console.warn("Fallo guardado mediante AndroidBridge:", e);
      }
    }

    // 3. Descarga web estándar como blob con BOM UTF-8
    try {
      const blob = new Blob(["\uFEFF" + contenido], { type: "text/tab-separated-values;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombreArchivo;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    } catch (e) {
      console.warn("Fallo descarga blob estándar:", e);
    }

    // 4. Modal informativo con confirmación visual y opción de copiar texto
    this.mostrarModalExito(nombreArchivo, contenido, guardadoEnAndroid);
  },

  mostrarModalExito(nombreArchivo, contenido, guardadoEnAndroid) {
    const previo = document.getElementById("csv-descarga-modal");
    if (previo) previo.remove();

    const lineas = contenido.trim().split("\n");
    const vistaPrevia = lineas.slice(0, 8).join("\n") + (lineas.length > 8 ? `\n... (+${lineas.length - 8} líneas más)` : "");

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "csv-descarga-modal";
    modal.style.zIndex = "3500";

    modal.innerHTML = `
      <div class="modal-content" style="max-width: 520px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
          <h3 style="color: var(--primary); display: flex; align-items: center; gap: 8px;">
            📄 CSV ATANCHA Generado
          </h3>
          <button class="btn btn-sm btn-secondary" onclick="document.getElementById('csv-descarga-modal').remove()">✕</button>
        </div>

        <div style="background: rgba(27,94,32,0.08); border-left: 4px solid var(--primary); padding: 12px; border-radius: 6px; margin-bottom: 14px; font-size: 0.9rem;">
          <strong>Archivo:</strong> ${nombreArchivo}<br>
          <span style="color: var(--text-secondary); font-size: 0.8rem;">
            ${guardadoEnAndroid ? '✅ Guardado exitosamente en la carpeta "Descargas" de su dispositivo móvil.' : '✅ Descarga iniciada en su navegador web.'}
          </span>
        </div>

        <label style="font-size: 0.8rem; font-weight: 700; color: var(--text-secondary); margin-bottom: 6px; display: block;">
          Vista previa del contenido (Tabulaciones ATANCHA):
        </label>
        <pre style="background: var(--surface); border: 1px solid var(--border); padding: 10px; border-radius: 6px; font-size: 0.8rem; max-height: 180px; overflow-y: auto; font-family: monospace; white-space: pre;">${vistaPrevia}</pre>

        <div style="display: flex; gap: 8px; margin-top: 18px; justify-content: flex-end; flex-wrap: wrap;">
          <button class="btn btn-secondary btn-sm" onclick="navigator.clipboard.writeText(\`${contenido.replace(/`/g, '\\`')}\`); alert('Coordenadas copiadas al portapapeles.');">
            📋 Copiar Coordenadas
          </button>
          <button class="btn btn-primary btn-sm" onclick="document.getElementById('csv-descarga-modal').remove();">
            ✅ Entendido
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }
};
