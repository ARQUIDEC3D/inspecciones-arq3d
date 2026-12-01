// camara.js — Cámara forense nativa/web (híbrida), galería agrupada por lotes, visor completo y sello inalterable

window.CAMARA = {
  fotos: [],
  ultimaCoordGps: null,
  _contextoCaptura: { idLote: null, nombreLote: null, reemplazarIdFoto: null },
  _filtroGaleriaActual: { idLote: null, nombreLote: null },
  _streamActivo: null,

  limpiarFotos() {
    this.fotos = [];
    this.actualizarFabBadge();
  },

  async cargarFotosDeInspeccion(idInspeccion) {
    if (!window.DB || !idInspeccion) {
      this.fotos = [];
      this.actualizarFabBadge();
      return;
    }
    try {
      const todas = await window.DB.getAll("fotos");
      this.fotos = todas.filter(f => f.id_inspeccion === idInspeccion);
    } catch (e) {
      this.fotos = [];
    }
    this.actualizarFabBadge();
    if (window.MAPA?.dibujarMarcadoresFotos) {
      window.MAPA.dibujarMarcadoresFotos();
    }
  },

  asegurarInputsOcultos() {
    let inputCam = document.getElementById("input-camara");
    if (!inputCam) {
      inputCam = document.createElement("input");
      inputCam.type = "file";
      inputCam.accept = "image/*";
      inputCam.setAttribute("capture", "environment");
      inputCam.id = "input-camara";
      inputCam.style.display = "none";
      inputCam.addEventListener("change", (e) => this._manejarArchivoSeleccionado(e, "CAMPO"));
      document.body.appendChild(inputCam);
    }

    let inputGal = document.getElementById("input-galeria");
    if (!inputGal) {
      inputGal = document.createElement("input");
      inputGal.type = "file";
      inputGal.accept = "image/*";
      inputGal.id = "input-galeria";
      inputGal.style.display = "none";
      inputGal.addEventListener("change", (e) => this._manejarArchivoSeleccionado(e, "OFICINA"));
      document.body.appendChild(inputGal);
    }
  },

  actualizarFabBadge() {
    const n = this.fotos.length;
    const maxFotos = window.CONFIG?.MAX_FOTOS || 20;
    const limiteAlcanzado = n >= maxFotos;

    // 1. Botón flotante global de cámara
    const fabGlobal = document.getElementById("fab-camera-global");
    if (fabGlobal) {
      fabGlobal.disabled = limiteAlcanzado;
      fabGlobal.title = limiteAlcanzado
        ? `Límite de ${maxFotos} fotos alcanzado`
        : "Tomar foto forense para esta inspección";
    }
    const badgeGlobal = document.getElementById("fab-camera-count");
    if (badgeGlobal) {
      badgeGlobal.textContent = n > 0 ? String(n) : "";
      badgeGlobal.style.display = n > 0 ? "flex" : "none";
    }

    // 2. Botón flotante de galería en el mapa
    const badgesMapa = document.querySelectorAll("#map-photo-fab-count");
    badgesMapa.forEach(b => {
      b.textContent = String(n);
      b.style.display = n > 0 ? "flex" : "none";
    });

    // 3. Resumen y botones dentro del formulario (Sección 8 y 9)
    const resumen = document.getElementById("form-fotos-count-label");
    if (resumen) {
      resumen.textContent = `📸 ${n} foto(s) forense(s) adjunta(s) (${n} / ${maxFotos})`;
    }

    const resumenS8 = document.getElementById("s8-resumen-fotos");
    if (resumenS8) {
      resumenS8.textContent = `Fotos tomadas: ${n} / ${maxFotos}`;
    }

    const btnS8Tomar = document.getElementById("btn-tomar-foto-s8");
    if (btnS8Tomar) {
      btnS8Tomar.disabled = limiteAlcanzado;
      btnS8Tomar.textContent = limiteAlcanzado ? `📸 Límite (${maxFotos}/${maxFotos})` : "📸 Tomar foto";
    }
  },

  obtenerCoordenadasParaSello(idLoteParam = null, nombreLoteParam = null) {
    let lat = null;
    let lon = null;
    let zona = "19N";
    let utmEste = 0;
    let utmNorte = 0;
    let nombreLote = nombreLoteParam || "Predio General";
    let idLote = idLoteParam || null;

    const lotes = window.MAPA?.lotes?.length
      ? window.MAPA.lotes
      : (window.FORMULARIO?.datos?.seccion8?.lotes || []);

    let loteObjetivo = null;
    if (idLote) {
      loteObjetivo = lotes.find(l => l.id_lote === idLote) || null;
    }
    if (!loteObjetivo && lotes.length > 0) {
      loteObjetivo = lotes[lotes.length - 1];
      if (!idLoteParam) idLote = loteObjetivo.id_lote || null;
      if (!nombreLoteParam) nombreLote = loteObjetivo.nombre || `Lote ${lotes.length}`;
    }

    if (loteObjetivo?.vertices?.length) {
      lat = loteObjetivo.vertices[0].lat;
      lon = loteObjetivo.vertices[0].lon;
      utmEste = loteObjetivo.vertices[0].utm_este;
      utmNorte = loteObjetivo.vertices[0].utm_norte;
      zona = loteObjetivo.zona_utm || "19N";
    }

    // Priorizar GPS en vivo si está disponible
    const gpsVivo = window.MAPA?.ultimaPosicionGps || this.ultimaCoordGps;
    if (gpsVivo && typeof gpsVivo.lat === "number" && typeof gpsVivo.lon === "number") {
      lat = gpsVivo.lat;
      lon = gpsVivo.lon;
      if (window.UTILS) {
        const utm = window.UTILS.latLonToUtm(lat, lon);
        utmEste = utm.este;
        utmNorte = utm.norte;
        zona = utm.zona;
      }
    } else if ((!utmEste || !utmNorte) && window.MAPA?.mapInstance) {
      const centro = window.MAPA.mapInstance.getCenter();
      if (centro && window.UTILS) {
        lat = centro.lat;
        lon = centro.lng;
        const utm = window.UTILS.latLonToUtm(lat, lon);
        utmEste = utm.este;
        utmNorte = utm.norte;
        zona = utm.zona;
      }
    }

    const utmStr = (utmEste && utmNorte)
      ? `UTM Zona ${zona}: E ${utmEste} / N ${utmNorte}`
      : `UTM Zona ${zona}: Sin fijación satelital`;

    return { idLote, nombreLote, lat, lon, utmEste, utmNorte, zona, utmStr };
  },

  // BUG 1: Al pulsar "Tomar foto", mostrar menú Bottom-Sheet / Modal con Cámara vs Galería
  abrirCamara(idLote = null, nombreLote = null, reemplazarIdFoto = null) {
    const maxFotos = window.CONFIG?.MAX_FOTOS || 20;
    if (!reemplazarIdFoto && this.fotos.length >= maxFotos) {
      alert(`⚠️ Ha alcanzado el límite máximo de ${maxFotos} fotos por inspección.`);
      return;
    }

    this.asegurarInputsOcultos();
    this._contextoCaptura = { idLote, nombreLote, reemplazarIdFoto };

    // Refrescar lectura GPS silenciosa en paralelo antes de capturar
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.ultimaCoordGps = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        },
        () => {},
        { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 }
      );
    }

    const prevMenu = document.getElementById("camera-options-modal");
    if (prevMenu) prevMenu.remove();

    const modal = document.createElement("div");
    modal.id = "camera-options-modal";
    modal.className = "camera-sheet-overlay no-print";
    modal.onclick = (e) => {
      if (e.target === modal) modal.remove();
    };

    const titulo = reemplazarIdFoto ? "Reemplazar fotografía" : "Adjuntar evidencia fotográfica";
    modal.innerHTML = `
      <div class="camera-sheet-card">
        <div class="camera-sheet-handle"></div>
        <h3 style="color: var(--primary); font-size: 1.05rem; margin-bottom: 4px;">📸 ${titulo}</h3>
        <p style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 14px;">
          La imagen se comprimirá (&lt;300 KB) con sello forense UTM automático (${this.fotos.length}/${maxFotos} fotos).
        </p>

        <button type="button" class="btn btn-primary btn-block" style="margin-bottom: 10px; justify-content: flex-start;" onclick="window.CAMARA.capturarConCamara()">
          📷 Tomar foto con la cámara
        </button>

        <button type="button" class="btn btn-secondary btn-block" style="margin-bottom: 10px; justify-content: flex-start;" onclick="window.CAMARA.seleccionarDeGaleria()">
          🖼️ Seleccionar desde la galería
        </button>

        <button type="button" class="btn btn-secondary btn-block" style="color: var(--danger); border-color: rgba(198,40,40,0.3);" onclick="document.getElementById('camera-options-modal')?.remove()">
          ❌ Cancelar
        </button>
      </div>
    `;
    document.body.appendChild(modal);
  },

  capturarConCamara() {
    document.getElementById("camera-options-modal")?.remove();
    this.asegurarInputsOcultos();

    const esMovilOWebView = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || !!window.AndroidBridge;

    // En móvil y Android WebView (con soporte MediaStore.ACTION_IMAGE_CAPTURE en MainActivity) usamos <input capture="environment">
    // En escritorio (Windows/macOS/Linux) donde capture="environment" abre selector de archivos, abrimos modal getUserMedia
    if (esMovilOWebView) {
      const inputCam = document.getElementById("input-camara");
      if (inputCam) {
        inputCam.value = "";
        inputCam.click();
        return;
      }
    }

    this.abrirModalCamaraWeb();
  },

  seleccionarDeGaleria() {
    document.getElementById("camera-options-modal")?.remove();
    this.asegurarInputsOcultos();
    const inputGal = document.getElementById("input-galeria");
    if (inputGal) {
      inputGal.value = "";
      inputGal.click();
    }
  },

  _manejarArchivoSeleccionado(e, origenFoto = "CAMPO") {
    const file = e.target?.files?.[0];
    if (!file) return;

    const { idLote, nombreLote, reemplazarIdFoto } = this._contextoCaptura || {};
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      this.procesarYEstamparFoto(img, idLote, nombreLote, origenFoto, reemplazarIdFoto);
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      alert("⚠️ No se pudo leer la imagen seleccionada.");
    };
    img.src = objectUrl;
  },

  // Opción B: Modal en vivo con navigator.mediaDevices.getUserMedia + manejo de permiso denegado
  async abrirModalCamaraWeb() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.mostrarErrorPermisoCamara(
        "El navegador actual o contexto sin HTTPS no permite acceso directo a la cámara web. Puede usar la cámara nativa del dispositivo o cargar desde archivo."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false
      });
      this._streamActivo = stream;

      const prev = document.getElementById("camera-live-modal");
      if (prev) prev.remove();

      const modal = document.createElement("div");
      modal.id = "camera-live-modal";
      modal.className = "modal-overlay no-print";
      modal.style.zIndex = "3900";
      modal.style.padding = "12px";

      modal.innerHTML = `
        <div class="modal-content" style="max-width: 580px; padding: 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="color:var(--primary); font-size:1.05rem;">📷 Cámara en Vivo — Inspecciones ARQ 3D</h3>
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.CAMARA.cerrarModalCamaraWeb()">✖️ Cerrar</button>
          </div>
          <div style="background:#000; border-radius:10px; overflow:hidden; position:relative; aspect-ratio:4/3; display:flex; align-items:center; justify-content:center;">
            <video id="camera-live-video" autoplay playsinline muted style="width:100%; height:100%; object-fit:cover;"></video>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:14px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.CAMARA.cerrarModalCamaraWeb(); window.CAMARA.seleccionarDeGaleria();">
              🖼️ Subir desde archivo
            </button>
            <button type="button" class="btn btn-primary" style="flex:1; min-width:180px;" onclick="window.CAMARA.capturarFrameCamaraWeb()">
              📸 Capturar Foto
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const videoEl = document.getElementById("camera-live-video");
      if (videoEl) {
        videoEl.srcObject = stream;
      }
    } catch (err) {
      console.warn("Error accediendo a cámara web:", err);
      this.mostrarErrorPermisoCamara(
        "No se ha concedido permiso para usar la cámara. Puede tomar la foto desde la galería o habilitar el permiso en la configuración del navegador."
      );
    }
  },

  mostrarErrorPermisoCamara(mensaje) {
    const prev = document.getElementById("camera-perm-error-modal");
    if (prev) prev.remove();

    const modal = document.createElement("div");
    modal.id = "camera-perm-error-modal";
    modal.className = "modal-overlay no-print";
    modal.style.zIndex = "3950";
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 440px;">
        <h3 style="color:var(--danger); margin-bottom:10px;">⚠️ Permiso de cámara requerido</h3>
        <p style="font-size:0.92rem; color:var(--text); margin-bottom:18px;">${mensaje}</p>
        <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('camera-perm-error-modal')?.remove()">Cerrar</button>
          <button type="button" class="btn btn-primary" onclick="document.getElementById('camera-perm-error-modal')?.remove(); window.CAMARA.seleccionarDeGaleria();">
            🖼️ Subir desde archivo
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  capturarFrameCamaraWeb() {
    const videoEl = document.getElementById("camera-live-video");
    if (!videoEl || !videoEl.videoWidth) return;

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = videoEl.videoWidth;
    tempCanvas.height = videoEl.videoHeight;
    tempCanvas.getContext("2d").drawImage(videoEl, 0, 0);

    const { idLote, nombreLote, reemplazarIdFoto } = this._contextoCaptura || {};
    this.cerrarModalCamaraWeb();
    this.procesarYEstamparFoto(tempCanvas, idLote, nombreLote, "CAMPO", reemplazarIdFoto);
  },

  cerrarModalCamaraWeb() {
    if (this._streamActivo) {
      try {
        this._streamActivo.getTracks().forEach(t => t.stop());
      } catch (_) {}
      this._streamActivo = null;
    }
    document.getElementById("camera-live-modal")?.remove();
  },

  // Compresión (<300 KB) + Sello forense inalterable
  procesarYEstamparFoto(imgSource, idLoteParam, nombreLoteParam, origenFoto = "CAMPO", reemplazarIdFoto = null) {
    const maxWidth = window.CONFIG?.MAX_FOTO_WIDTH || 1600;
    let width = imgSource.width;
    let height = imgSource.height;

    if (width > maxWidth) {
      height = Math.round((height * maxWidth) / width);
      width = maxWidth;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(imgSource, 0, 0, width, height);

    const idInsp = window.FORMULARIO?.datos?.id_inspeccion || "ARQ3D";
    const idCorto = window.UTILS?.shortId(idInsp) || "00000000";
    const ahora = new Date();
    const fecha = window.UTILS?.formatearFechaVE(ahora) || "";
    const hora = window.UTILS?.formatearHoraVE(ahora) || "";

    const geo = this.obtenerCoordenadasParaSello(idLoteParam, nombreLoteParam);
    const idLote = idLoteParam || geo.idLote;
    const nombreLote = nombreLoteParam || geo.nombreLote;

    // Sello forense esquina inferior izquierda
    const padding = 16;
    const fontSize = Math.max(16, Math.round(width * 0.018));
    const lineHeight = fontSize * 1.35;
    const boxHeight = lineHeight * 5 + padding * 2;
    const boxWidth = Math.min(width * 0.85, 520);

    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(20, height - boxHeight - 20, boxWidth, boxHeight);

    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = "#FFC107";
    ctx.fillText("Inspecciones ARQ 3D", 20 + padding, height - boxHeight - 20 + padding + fontSize);

    ctx.font = `${fontSize * 0.9}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(`Fecha: ${fecha}  Hora: ${hora}`, 20 + padding, height - boxHeight - 20 + padding + fontSize + lineHeight);
    ctx.fillText(geo.utmStr, 20 + padding, height - boxHeight - 20 + padding + fontSize + lineHeight * 2);
    ctx.fillText(`Lote: ${nombreLote}`, 20 + padding, height - boxHeight - 20 + padding + fontSize + lineHeight * 3);
    ctx.fillText(`ID: ${idCorto}  [${origenFoto}]`, 20 + padding, height - boxHeight - 20 + padding + fontSize + lineHeight * 4);

    // Compresión adaptativa asegurando < 300 KB
    let quality = window.CONFIG?.FOTO_JPEG_QUALITY || 0.7;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length * 0.75 > 295 * 1024 && quality > 0.35) {
      quality = parseFloat((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    canvas.toBlob(async (blob) => {
      const idFoto = reemplazarIdFoto || window.UTILS?.uuidv4() || String(Date.now());
      const fotoObj = {
        id_foto: idFoto,
        id_inspeccion: idInsp,
        id_lote: idLote,
        nombre_lote: nombreLote,
        blob: blob,
        timestamp_foto: ahora.toISOString(),
        lat: geo.lat,
        lon: geo.lon,
        utm_este: geo.utmEste,
        utm_norte: geo.utmNorte,
        zona_utm: geo.zona,
        tamano_bytes: blob ? blob.size : Math.round(dataUrl.length * 0.75),
        origen_foto: origenFoto,
        sincronizada: false,
        url_drive: null,
        dataUrl: dataUrl,
        contenido_base64: dataUrl
      };

      const idxReemplazo = reemplazarIdFoto
        ? this.fotos.findIndex(f => f.id_foto === reemplazarIdFoto)
        : -1;

      if (idxReemplazo >= 0) {
        this.fotos[idxReemplazo] = fotoObj;
      } else {
        this.fotos.push(fotoObj);
      }

      this._sincronizarResumenFotosEnFormulario();

      if (window.DB) {
        await window.DB.put("fotos", fotoObj);
      }

      this.actualizarFabBadge();
      if (window.MAPA?.dibujarMarcadoresFotos) {
        window.MAPA.dibujarMarcadoresFotos();
      }
      if (document.getElementById("galeria-fotos-modal")) {
        this.renderGaleriaModal();
      }
      if (reemplazarIdFoto && document.getElementById("foto-completa-modal")) {
        this.abrirFotoCompleta(idFoto);
      }

      const kb = Math.round((fotoObj.tamano_bytes || 0) / 1024);
      const accionTexto = idxReemplazo >= 0 ? "reemplazada" : "capturada";
      alert(`📸 Foto ${accionTexto}, sellada y asociada (${nombreLote}).\nOrigen: ${origenFoto} | Tamaño: ${kb} KB.`);
    }, "image/jpeg", quality);
  },

  _sincronizarResumenFotosEnFormulario() {
    if (!window.FORMULARIO?.datos) return;
    window.FORMULARIO.datos.fotos = this.fotos.map(f => ({
      id_foto: f.id_foto,
      id_lote: f.id_lote || null,
      nombre_lote: f.nombre_lote || "Predio General",
      timestamp_foto: f.timestamp_foto,
      lat: f.lat || null,
      lon: f.lon || null,
      utm_este: f.utm_este || 0,
      utm_norte: f.utm_norte || 0,
      zona_utm: f.zona_utm || "19N",
      origen_foto: f.origen_foto || "CAMPO"
    }));
    window.FORMULARIO.guardarBorrador();
  },

  // BUG 3: Galería de fotos a pantalla completa agrupada por lote
  abrirGaleria(filtroIdLote = null, filtroNombreLote = null) {
    this._filtroGaleriaActual = { idLote: filtroIdLote, nombreLote: filtroNombreLote };
    this.renderGaleriaModal();
  },

  renderGaleriaModal() {
    const prev = document.getElementById("galeria-fotos-modal");
    if (prev) prev.remove();

    const maxFotos = window.CONFIG?.MAX_FOTOS || 20;
    const totalFotos = this.fotos.length;
    const { idLote, nombreLote } = this._filtroGaleriaActual || {};

    const fotosFiltradas = idLote
      ? this.fotos.filter(f => f.id_lote === idLote)
      : [...this.fotos];

    // Agrupar fotos por lote
    const grupos = {};
    const lotesForm = window.MAPA?.lotes?.length
      ? window.MAPA.lotes
      : (window.FORMULARIO?.datos?.seccion8?.lotes || []);

    if (!idLote) {
      lotesForm.forEach((l, i) => {
        const key = l.id_lote || `lote_${i}`;
        grupos[key] = {
          idLote: l.id_lote,
          nombre: l.nombre || `Lote ${i + 1}`,
          fotos: []
        };
      });
    }

    fotosFiltradas.forEach(f => {
      const key = f.id_lote || "_general";
      if (!grupos[key]) {
        grupos[key] = {
          idLote: f.id_lote || null,
          nombre: f.nombre_lote || "Predio General / Sin lote",
          fotos: []
        };
      }
      grupos[key].fotos.push(f);
    });

    const listaGrupos = Object.values(grupos).filter(g => idLote ? g.fotos.length >= 0 : (g.fotos.length > 0 || lotesForm.some(l => l.id_lote === g.idLote)));

    const modal = document.createElement("div");
    modal.id = "galeria-fotos-modal";
    modal.className = "modal-overlay no-print";
    modal.style.padding = "0";
    modal.style.zIndex = "3500";

    const tituloHeader = idLote
      ? `📸 Fotos de ${nombreLote || "Lote"} (${fotosFiltradas.length})`
      : `📸 Fotos de la inspección (${totalFotos} / ${maxFotos})`;

    modal.innerHTML = `
      <div class="gallery-fullscreen-shell">
        <div class="app-header" style="height:auto; min-height:60px; padding:10px 16px; flex-wrap:wrap; gap:10px;">
          <div>
            <div style="font-weight:700; color:var(--primary); font-size:1.05rem;">${tituloHeader}</div>
            <div style="font-size:0.78rem; color:var(--text-secondary);">Toca una miniatura para ver metadatos, descargar, reemplazar o eliminar</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            ${idLote ? `<button type="button" class="btn btn-sm btn-secondary" onclick="window.CAMARA.abrirGaleria()">Ver todas (${totalFotos})</button>` : ""}
            <button type="button" class="btn btn-sm btn-primary" ${totalFotos >= maxFotos ? "disabled" : ""} onclick="window.CAMARA.abrirCamara(${idLote ? `'${idLote}'` : "null"}, ${nombreLote ? `'${String(nombreLote).replace(/'/g, "\\'")}'` : "null"})">
              ${totalFotos >= maxFotos ? `Límite ${maxFotos}/${maxFotos}` : "+ 📸 Tomar foto"}
            </button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('galeria-fotos-modal')?.remove()">✖️ Cerrar</button>
          </div>
        </div>

        <div class="gallery-scroll-body">
          ${listaGrupos.length ? listaGrupos.map(g => `
            <details open class="card" style="padding: 14px; margin-bottom: 14px;">
              <summary style="cursor:pointer; display:flex; justify-content:space-between; align-items:center; font-weight:700; color:var(--primary); list-style:none;">
                <span>📍 ${g.nombre}</span>
                <span class="badge badge-blue">📷 ${g.fotos.length} foto(s)</span>
              </summary>
              <div class="gallery-grid" style="margin-top: 12px;">
                ${g.fotos.length ? g.fotos.map(f => {
                  const dt = f.timestamp_foto ? new Date(f.timestamp_foto) : new Date();
                  const fechaHoraCorta = `${window.UTILS?.formatearFechaVE(dt) || ""} ${(window.UTILS?.formatearHoraVE(dt) || "").slice(0, 5)}`;
                  const esSync = !!f.sincronizada;
                  const esCampo = (f.origen_foto || "CAMPO") === "CAMPO";
                  const imgSrc = f.dataUrl || f.contenido_base64 || "";
                  return `
                    <div class="gallery-thumb-card" onclick="window.CAMARA.abrirFotoCompleta('${f.id_foto}')">
                      <div class="gallery-thumb-img-wrap">
                        <img src="${imgSrc}" alt="Foto ${f.nombre_lote || ''}">
                        <span class="gallery-badge-top-left ${esSync ? "badge-green" : "badge-yellow"}">${esSync ? "🟢 Sincronizada" : "🟡 Pendiente"}</span>
                        <span class="gallery-badge-top-right">${esCampo ? "📷 CAMPO" : "🖥️ OFICINA"}</span>
                      </div>
                      <div class="gallery-thumb-meta">
                        <div>🕒 ${fechaHoraCorta}</div>
                        <div style="color:var(--text-secondary); font-size:0.7rem;">E ${f.utm_este || 0} / N ${f.utm_norte || 0}</div>
                      </div>
                    </div>
                  `;
                }).join("") : `<p style="grid-column:1/-1; color:var(--text-secondary); font-size:0.85rem; padding:8px 0;">Sin fotografías asociadas a este lote todavía.</p>`}
              </div>
            </details>
          `).join("") : `
            <div class="card" style="text-align:center; padding:40px 20px;">
              <div style="font-size:2.5rem; margin-bottom:8px;">📷</div>
              <h4 style="color:var(--primary); margin-bottom:6px;">No hay fotos registradas en esta inspección</h4>
              <p style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:16px;">
                Captura una foto con la cámara o selecciona desde la galería para adjuntar evidencia georreferenciada.
              </p>
              <button type="button" class="btn btn-primary" onclick="window.CAMARA.abrirCamara()">📸 Tomar primera foto</button>
            </div>
          `}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  abrirFotoCompleta(idFoto) {
    const foto = this.fotos.find(f => f.id_foto === idFoto);
    if (!foto) return;

    const prev = document.getElementById("foto-completa-modal");
    if (prev) prev.remove();

    const imgSrc = foto.dataUrl || foto.contenido_base64 || "";
    const fechaHora = window.UTILS?.formatearFechaHoraVE(foto.timestamp_foto) || "-";
    const kb = Math.round((foto.tamano_bytes || 0) / 1024);

    const modal = document.createElement("div");
    modal.id = "foto-completa-modal";
    modal.className = "modal-overlay no-print";
    modal.style.zIndex = "3800";
    modal.style.padding = "12px";

    modal.innerHTML = `
      <div class="modal-content" style="max-width: 780px; padding: 16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="color:var(--primary); font-size:1rem;">🔍 Evidencia Fotográfica Forense</h3>
          <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('foto-completa-modal')?.remove()">✖️ Cerrar</button>
        </div>

        <div style="background:#111; border-radius:10px; overflow:hidden; text-align:center; max-height:58vh; display:flex; align-items:center; justify-content:center;">
          <img src="${imgSrc}" alt="Foto completa" style="max-width:100%; max-height:58vh; object-fit:contain;">
        </div>

        <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:10px 12px; margin-top:12px; font-size:0.82rem; display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:6px;">
          <div><strong>📅 Fecha y Hora:</strong> ${fechaHora}</div>
          <div><strong>📍 UTM:</strong> E ${foto.utm_este || 0} / N ${foto.utm_norte || 0} (${foto.zona_utm || "19N"})</div>
          <div><strong>🗺️ Lote:</strong> ${foto.nombre_lote || "Predio General"}</div>
          <div><strong>🏷️ ID Foto:</strong> ${window.UTILS?.shortId(foto.id_foto)}</div>
          <div><strong>📷 Origen:</strong> ${foto.origen_foto || "CAMPO"} (${kb} KB)</div>
          <div><strong>☁️ Estado:</strong> ${foto.sincronizada ? "🟢 Sincronizada" : "🟡 Pendiente"}</div>
        </div>

        <div style="display:flex; justify-content:space-between; gap:8px; margin-top:14px; flex-wrap:wrap;">
          <button type="button" class="btn btn-danger btn-sm" onclick="window.CAMARA.eliminarFoto('${foto.id_foto}')">🗑️ Eliminar</button>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.CAMARA.reemplazarFoto('${foto.id_foto}')">↻ Reemplazar</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.CAMARA.descargarFoto('${foto.id_foto}')">⬇️ Descargar</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  reemplazarFoto(idFoto) {
    const foto = this.fotos.find(f => f.id_foto === idFoto);
    if (!foto) return;
    this.abrirCamara(foto.id_lote || null, foto.nombre_lote || null, idFoto);
  },

  async eliminarFoto(idFoto) {
    if (!confirm("¿Desea eliminar esta fotografía de la inspección?")) return;
    this.fotos = this.fotos.filter(f => f.id_foto !== idFoto);
    this._sincronizarResumenFotosEnFormulario();

    if (window.DB) {
      try {
        await window.DB.delete("fotos", idFoto);
        await window.DB.delete("cola_sync", "foto_" + idFoto);
      } catch (e) {
        console.warn("Aviso eliminando foto en IndexedDB:", e);
      }
    }

    document.getElementById("foto-completa-modal")?.remove();
    this.actualizarFabBadge();
    if (window.MAPA?.dibujarMarcadoresFotos) {
      window.MAPA.dibujarMarcadoresFotos();
    }
    if (document.getElementById("galeria-fotos-modal")) {
      this.renderGaleriaModal();
    }
  },

  descargarFoto(idFoto) {
    const foto = this.fotos.find(f => f.id_foto === idFoto);
    if (!foto) return;
    const dataUrl = foto.dataUrl || foto.contenido_base64;
    if (!dataUrl) return;

    const nombre = `FOTO_ARQ3D_${window.UTILS?.shortId(foto.id_foto) || idFoto}.jpg`;
    if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === "function") {
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      window.AndroidBridge.saveFile(nombre, base64, "image/jpeg");
    } else {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = nombre;
      a.click();
    }
  }
};
