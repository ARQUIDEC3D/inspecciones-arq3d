// sync.js — Motor de sincronización con Google Apps Script (FIFO priorizado: inspecciones -> fotos -> acciones administrativas)

window.SYNC = {
  sincronizando: false,

  init() {
    window.addEventListener("online", () => {
      this.actualizarBadgeSincronizando(false);
      this.procesarCola(false);
    });

    window.addEventListener("offline", () => {
      this.actualizarBadgeSincronizando(false);
    });

    // Sincronizar al arrancar si hay conexión
    setTimeout(() => {
      if (navigator.onLine && !this.sincronizando) {
        this.procesarCola(false);
      }
    }, 2500);

    // Revisar cola periódicamente si hay conexión
    setInterval(() => {
      if (navigator.onLine && !this.sincronizando) {
        this.procesarCola(false);
      }
    }, 45000);
  },

  async encolarInspeccion(inspeccion, lotes = []) {
    if (!window.DB) return;
    const item = {
      id_item: "item_" + inspeccion.id_inspeccion,
      tipo: "inspeccion",
      id_referencia: inspeccion.id_inspeccion,
      payload: { inspeccion, lotes },
      timestamp_inspeccion: inspeccion.timestamp_inspeccion,
      fecha_encolado: new Date().toISOString(),
      estado: "pendiente",
      intentos: 0,
      ultimo_error: null
    };

    await window.DB.put("cola_sync", item);
    this.notificarActualizacionContadores();
  },

  async encolarAccion(tipo, idInspeccion, datosExtra = {}) {
    if (!window.DB || !idInspeccion) return;
    const item = {
      id_item: `${tipo}_${idInspeccion}`,
      tipo, // "marcar_atancha" | "marcar_csv_generado"
      id_referencia: idInspeccion,
      payload: { id_inspeccion: idInspeccion, ...datosExtra },
      fecha_encolado: new Date(Date.now() + 100).toISOString(),
      estado: "pendiente",
      intentos: 0,
      ultimo_error: null
    };
    await window.DB.put("cola_sync", item);
    this.notificarActualizacionContadores();
    if (navigator.onLine && window.AUTH?.estaAutenticadoEnNube()) {
      this.procesarCola(false);
    }
  },

  async procesarCola(forzarReintento = false) {
    if (this.sincronizando || !navigator.onLine || !window.DB) return;
    const apiUrl = window.CONFIG?.API_URL;
    if (!apiUrl || !apiUrl.startsWith("https://")) return;

    const token = window.AUTH?.obtenerToken();
    if (!token) {
      if (forzarReintento) {
        alert("🔐 Debe iniciar sesión primero para sincronizar con Google Sheets y Drive.");
        window.APP?.abrirModalLogin?.();
      }
      return;
    }

    this.sincronizando = true;
    this.actualizarBadgeSincronizando(true);

    try {
      const cola = await window.DB.getAll("cola_sync");
      if (!cola.length) return;

      if (forzarReintento) {
        for (const it of cola) {
          if (it.estado === "error" || (it.intentos || 0) >= 5) {
            it.intentos = 0;
            it.estado = "pendiente";
            await window.DB.put("cola_sync", it);
          }
        }
      }

      // Prioridad: inspecciones primero (crean la fila), luego fotos y acciones administrativas por orden FIFO
      const prioridad = (t) => (t === "inspeccion" ? 0 : t === "foto" ? 1 : 2);
      cola.sort((a, b) => {
        const pa = prioridad(a.tipo);
        const pb = prioridad(b.tipo);
        if (pa !== pb) return pa - pb;
        return new Date(a.fecha_encolado) - new Date(b.fecha_encolado);
      });

      for (const item of cola) {
        if (item.estado === "ok" || (item.intentos || 0) >= 5) continue;

        item.estado = "enviando";
        await window.DB.put("cola_sync", item);

        try {
          const resultado = await this.enviarItemABackend(item, token);
          if (resultado && resultado.ok) {
            if (item.tipo === "inspeccion") {
              const insp = await window.DB.get("inspecciones", item.id_referencia);
              if (insp) {
                insp.estado_sync = "sincronizada";
                await window.DB.put("inspecciones", insp);
              }
            } else if (item.tipo === "foto") {
              const foto = await window.DB.get("fotos", item.id_referencia);
              if (foto) {
                foto.sincronizada = true;
                foto.url_drive = resultado.datos?.url_drive || null;
                await window.DB.put("fotos", foto);
              }
            }

            await window.DB.delete("cola_sync", item.id_item);

            const msgs = {
              inspeccion: `Inspección ${window.UTILS?.shortId(item.id_referencia)} sincronizada con Sheets/Drive.`,
              foto: `Foto ${window.UTILS?.shortId(item.id_referencia)} subida a Google Drive.`,
              marcar_atancha: `Carga ATANCHA registrada en Sheets para ${window.UTILS?.shortId(item.id_referencia)}.`,
              marcar_csv_generado: `Marca CSV registrada en Sheets para ${window.UTILS?.shortId(item.id_referencia)}.`
            };

            await window.DB.put("log_sync", {
              id_log: window.UTILS?.uuidv4() || String(Date.now()),
              timestamp: new Date().toISOString(),
              tipo: "exito",
              id_item: item.id_item,
              mensaje: msgs[item.tipo] || `Operación ${item.tipo} completada.`
            });

            this.notificarActualizacionContadores();
          } else {
            if (resultado?.error === "TOKEN_INVALIDO" || resultado?.error === "TOKEN_EXPIRADO") {
              window.AUTH?.logout();
              window.APP?.renderHeaderYSelectorRol?.();
            }
            throw new Error(resultado?.mensaje || resultado?.error || "Error devuelto por el backend");
          }
        } catch (err) {
          item.intentos = (item.intentos || 0) + 1;
          item.ultimo_error = err.message || "Error de red";
          item.estado = item.intentos >= 5 ? "error" : "pendiente";
          await window.DB.put("cola_sync", item);

          await window.DB.put("log_sync", {
            id_log: window.UTILS?.uuidv4() || String(Date.now()),
            timestamp: new Date().toISOString(),
            tipo: "error",
            id_item: item.id_item,
            mensaje: `Intento ${item.intentos}/5 fallido (${item.tipo}): ${item.ultimo_error}`
          });
        }
      }
    } catch (e) {
      console.warn("Fallo durante el procesamiento de la cola:", e);
    } finally {
      this.sincronizando = false;
      this.actualizarBadgeSincronizando(false);
      this.notificarActualizacionContadores();
      if (window.APP?.pantallaActual === "pendientes") {
        window.APP.renderPendientes();
      }
    }
  },

  async enviarItemABackend(item, token) {
    const apiUrl = window.CONFIG?.API_URL;
    if (!apiUrl) return { ok: false, mensaje: "Sin API_URL configurada" };
    if (!token) return { ok: false, error: "TOKEN_INVALIDO", mensaje: "Sesión no iniciada." };

    let accion = "guardar_inspeccion";
    let datos = {};

    if (item.tipo === "inspeccion") {
      accion = "guardar_inspeccion";
      datos = { inspeccion: item.payload?.inspeccion || item.payload, lotes: item.payload?.lotes || [] };
    } else if (item.tipo === "foto") {
      accion = "subir_foto";
      datos = item.payload;
    } else if (item.tipo === "marcar_atancha") {
      accion = "marcar_atancha";
      datos = item.payload;
    } else if (item.tipo === "marcar_csv_generado") {
      accion = "marcar_csv_generado";
      datos = item.payload;
    }

    const bodyPayload = { accion, token, datos };

    // Usar text/plain + credentials: omit evita preflight OPTIONS CORS y cookies en Google Apps Script /exec
    const resp = await fetch(apiUrl, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(bodyPayload)
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} al conectar con backend`);
    }

    const text = await resp.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error("Respuesta no válida del Web App (/exec). Verifique permisos de despliegue.");
    }
  },

  async probarConexionBackend() {
    const apiUrl = window.CONFIG?.API_URL;
    if (!apiUrl) return { ok: false, mensaje: "URL no configurada" };
    try {
      const sep = apiUrl.includes("?") ? "&" : "?";
      const resp = await fetch(`${apiUrl}${sep}accion=ping`, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        redirect: "follow"
      });
      if (!resp.ok) return { ok: false, mensaje: `Error HTTP ${resp.status}` };
      const data = await resp.json();
      return data;
    } catch (e) {
      return { ok: false, mensaje: e.message || "Error de conexión" };
    }
  },

  notificarActualizacionContadores() {
    if (window.PANEL_DASHBOARD && window.APP?.pantallaActual === "inicio") {
      window.PANEL_DASHBOARD.actualizarContadoresTiempoReal();
    }
  },

  actualizarBadgeSincronizando(activo) {
    const el = document.getElementById("sync-status-indicator");
    if (el) {
      el.textContent = activo ? "🔄 Sincronizando..." : (navigator.onLine ? "🟢 En línea" : "🔴 Sin conexión");
    }
  }
};
