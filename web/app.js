// app.js — Controlador principal y enrutador de vistas de Inspecciones ARQ 3D

window.APP = {
  pantallaActual: "inicio",
  modoVista: "campo", // "campo" (PWA móvil) | "panel" (Escritorio / Institucional)

  _conTimeout(promesa, ms = 2500, etiqueta = "operación") {
    return Promise.race([
      promesa,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`Tiempo agotado en ${etiqueta}`)), ms))
    ]);
  },

  ocultarPantallaCarga() {
    window.__arq3dAppIniciado = true;
    const loadingEl = document.getElementById("loading-screen");
    if (loadingEl) loadingEl.style.display = "none";
    const mainEl = document.getElementById("main-content-view");
    if (mainEl) mainEl.style.display = "block";
  },

  async init() {
    console.log("Inicializando Inspecciones ARQ 3D...");

    try {
      // 1. Cargar tema preferido primero para evitar parpadeo visual
      try {
        const tema = localStorage.getItem("arq3d_tema") || "light";
        document.documentElement.setAttribute("data-theme", tema);
      } catch (e) {}

      // 2. Inicializar Base de Datos IndexedDB con timeout (evita congelamiento si está bloqueada)
      if (window.DB) {
        try {
          await this._conTimeout(window.DB.init(), 2500, "IndexedDB");
        } catch (dbErr) {
          console.warn("Advertencia inicializando IndexedDB:", dbErr);
        }
      }

      // 3. Inicializar Catálogos en IndexedDB con timeout
      if (window.CATALOGOS_DEFAULT) {
        try {
          await this._conTimeout(window.CATALOGOS_DEFAULT.initCatalogos(), 2500, "Catálogos");
        } catch (catErr) {
          console.warn("Advertencia inicializando catálogos:", catErr);
        }
      }

      // 4. Inicializar Autenticación y verificar sesión local vigente
      if (window.AUTH) {
        await window.AUTH.init();
      }

      // 5. Renderizar barra superior según estado de sesión
      this.renderHeaderYSelectorRol();

      // 6. Guarda de autenticación obligatoria antes de mostrar funcionalidades
      if (!this.estaAutenticado()) {
        this.actualizarVisibilidadNavegacion(false);
        this.renderPantallaLogin();
        return;
      }

      // 7. Usuario autenticado: habilitar navegación, motor SYNC y cargar vista principal
      this.actualizarVisibilidadNavegacion(true);
      if (window.SYNC) {
        window.SYNC.init();
      }
      await this._conTimeout(this.cargarDatosDemostracionIniciales(), 2000, "Demo").catch(err => console.warn("Demo init:", err));
      this.navegarA("inicio");
    } catch (err) {
      console.error("Error crítico en inicialización:", err);
      this.actualizarVisibilidadNavegacion(false);
      this.renderPantallaLogin(err?.message || "Error inesperado al inicializar la aplicación.");
    } finally {
      this.ocultarPantallaCarga();
    }
  },

  estaAutenticado() {
    return !!(window.AUTH && window.AUTH.estaAutenticadoEnNube());
  },

  actualizarVisibilidadNavegacion(visible) {
    const bottomNav = document.getElementById("bottom-nav-bar") || document.querySelector(".bottom-nav");
    if (bottomNav) {
      bottomNav.style.display = visible ? "flex" : "none";
    }
    const desktopNav = document.getElementById("desktop-nav-menu");
    if (desktopNav) {
      desktopNav.style.display = visible ? "flex" : "none";
    }
    if (!visible) {
      this.actualizarFabCamaraGlobal(false);
    }
  },

  async cargarDatosDemostracionIniciales() {
    if (!window.DB) return;
    const items = await window.DB.getAll("inspecciones");
    if (items.length > 0) return;

    // Inspección de demostración en Táchira
    const demoInsp = {
      id_inspeccion: "d3b07384-d9a0-4c9b-8c1e-1a2b3c4d5e6f",
      id_inspeccion_original: null,
      numero_correccion: 0,
      es_correccion: "NO",
      es_correccion_no_oficial: "NO",
      correo_creador: "tecnico@arq3d.com",
      correo_editor: "tecnico@arq3d.com",
      motivo_correccion: "",
      timestamp_inspeccion: new Date(Date.now() - 86400000 * 2).toISOString(),
      fecha_correccion: new Date().toISOString(),
      estado: "Táchira",
      estado_sync: "sincronizada",
      estado_atancha: "SI",
      fecha_carga_atancha: new Date(Date.now() - 86400000).toISOString(),
      usuario_carga_atancha: "institucional@arq3d.com",
      folio_atancha: "FOL-2026-TAC-014",
      csv_generado: "SI",
      fecha_csv: new Date(Date.now() - 86400000).toISOString(),

      seccion1: {
        naturaleza: "NATURAL",
        tipo_sujeto: "AGRICULTOR",
        tipo_sujeto_otro: "",
        nombre_apellidos: "JUAN CARLOS PÉREZ RANGEL",
        fecha_nacimiento: "1980-05-15",
        edad: 46,
        genero: "M",
        cedula_rif: "V-12345678",
        telefonos: "+58 412-7654321",
        correo: "juanperez@productor.com",
        direccion: "Carretera Trasandina, Sector El Molino",
        estado: "Táchira",
        municipio: "Jáuregui",
        parroquia: "La Grita",
        sector: "El Molino Arriba",
        comuna: "Comuna Productiva La Grita",
        consejo_comunal: "Consejo Campesino El Molino",
        tiempo_ocupacion_anios: 15,
        tiempo_ocupacion_meses: 6,
        superficie_predio_ha: 14.8500,
        superficie_origen: "CALCULADA_MAPA"
      },

      seccion2: {
        nombre_predio: "Finca El Porvenir",
        lindero_norte: "Quebrada La Colorada y fila de montaña",
        lindero_sur: "Carretera Trasandina hacia La Grita",
        lindero_este: "Terrenos comunales de siembra",
        lindero_oeste: "Camino real y cerca de alambre"
      },

      seccion3: {
        organizacion_social: ["Consejo Comunal", "Comuna"],
        tipo_tenencia: "Carta Agraria",
        fortalezas: ["Asistencia técnica", "Financiamiento"],
        potencialidades: ["Mercado", "Abastos"]
      },

      seccion4: {
        infraestructuras: [
          { tipo: "Vivienda", materiales: "Bloque", condicion: "Buena", servicios: "Agua,Luz", existente: 1, deseado: 1, area_m2: 120, proposito: "Vivienda familiar" },
          { tipo: "Almacenamiento", materiales: "Zinc", condicion: "Regular", servicios: "Luz", existente: 1, deseado: 2, area_m2: 80, proposito: "Depósito de cosecha" }
        ],
        riegos: [],
        maquinaria: []
      },

      seccion5: {
        relieve: ["Plano", "Ondulado"],
        pendiente: ["3%-8%"],
        vialidad: [{ tipo: "Externa", condicion: "Buena", tipo_vialidad: "Granzón", cantidad: 3, unidad: "Kilómetros" }],
        cuerpos_agua: [{ tipo: "Quebrada", condicion: "Perenne", cantidad: 1, ubicacion: "Dentro del predio" }],
        vegetacion: [{ altura: "Media", clase: "Arbustiva", area_ha: 3.5000 }],
        clase_suelo: [
          { clase: "Clase III", area_ha: 10.0000, sector: "Lote Norte", observacion: "Suelo franco fértil" },
          { clase: "Clase V", area_ha: 4.8500, sector: "Zona pendiente", observacion: "Apta para pastizales" }
        ]
      },

      seccion6: {
        tecnica: ["Convencional", "Orgánico"],
        sistema: ["Intensivo"],
        rubros_vegetales: [
          { rubro: "Cambur", existente_cantidad: 1200, existente_ha: 3.5000, existente_pct: 0, deseado_cantidad: 2000, deseado_ha: 5.0000, deseado_pct: 0, manejo: "Convencional", observacion: "Buena sanidad" },
          { rubro: "Café", existente_cantidad: 3000, existente_ha: 4.0000, existente_pct: 0, deseado_cantidad: 5000, deseado_ha: 6.0000, deseado_pct: 0, manejo: "Orgánico", observacion: "Variedad Catuai" }
        ],
        produccion_animal: [
          { categoria: "Bovinos", proposito: "Doble propósito", existente_cantidad: 15, deseado_cantidad: 25, superficie_ha: 4.5000, observacion: "Pasto estrella" }
        ]
      },

      seccion7: {
        vision_5anios: "Consolidar la producción de café orgánico y establecer una planta comunal de despulpado.",
        rubro_principal: "Café",
        animal_incorporar: "Bovinos",
        desea_transformar: "SI",
        descripcion_transformacion: "Procesamiento y tostado artesanal de café.",
        modalidad_trabajo: ["Campesina"],
        empleos_esperados: 4,
        limitaciones: "Falta de vías asfaltadas para fletes pesados.",
        superficie_con_produccion_ha: 12.0000,
        superficie_con_produccion_pct: 80.81,
        superficie_sin_produccion_ha: 0.3650,
        superficie_sin_produccion_pct: 2.46,
        superficie_subtotal_ha: 12.3650,
        superficie_subtotal_pct: 83.27,
        superficie_no_aprovechable_ha: 1.0000,
        superficie_no_aprovechable_pct: 6.73,
        superficie_reserva_ha: 1.4850,
        superficie_reserva_pct: 10.00,
        superficie_total_ha: 14.8500,
        superficie_total_pct: 100.00
      },

      seccion8: {
        lotes: [
          {
            id_lote: "lote_01_demo",
            nombre: "Lote 1 (Siembra)",
            vertices: [
              { orden: 1, lat: 8.1350, lon: -71.9870, utm_este: 697185, utm_norte: 1090090 },
              { orden: 2, lat: 8.1370, lon: -71.9860, utm_este: 697295, utm_norte: 1090310 },
              { orden: 3, lat: 8.1365, lon: -71.9830, utm_este: 697625, utm_norte: 1090250 },
              { orden: 4, lat: 8.1340, lon: -71.9840, utm_este: 697515, utm_norte: 1089980 }
            ],
            area_m2: 100000,
            area_ha: 10.0000,
            zona_utm: "19N"
          },
          {
            id_lote: "lote_02_demo",
            nombre: "Lote 2 (Potrero)",
            vertices: [
              { orden: 1, lat: 8.1335, lon: -71.9840, utm_este: 697515, utm_norte: 1089920 },
              { orden: 2, lat: 8.1320, lon: -71.9830, utm_este: 697625, utm_norte: 1089750 },
              { orden: 3, lat: 8.1310, lon: -71.9860, utm_este: 697295, utm_norte: 1089640 },
              { orden: 4, lat: 8.1325, lon: -71.9870, utm_este: 697185, utm_norte: 1089810 }
            ],
            area_m2: 48500,
            area_ha: 4.8500,
            zona_utm: "19N"
          }
        ],
        lotes_cantidad: 2,
        utm_zona_principal: "19N"
      },

      seccion9: {
        observaciones: "Predio con excelente acceso a nacientes de agua. Se verificaron linderos con la comunidad vecina sin controversias."
      }
    };

    await window.DB.put("inspecciones", demoInsp);
  },

  renderHeaderYSelectorRol() {
    const headerEl = document.getElementById("header-container");
    if (!headerEl) return;

    const autenticado = !!(window.AUTH && window.AUTH.estaAutenticadoEnNube());
    const usr = autenticado ? window.AUTH.usuarioActual : null;
    const rolTexto = usr?.rol === "clave_maestra"
      ? "🔑 Clave Maestra"
      : (usr?.rol === "institucional" ? "🏢 Institucional" : "🚜 Técnico");

    headerEl.innerHTML = `
      <!-- Barra de Sesión Autenticada en la Nube y Estado de Red -->
      <div id="role-selector-bar" style="background: #111; color: #fff; font-size: 0.75rem; padding: 6px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          ${autenticado ? `
            <span style="color: var(--accent); font-weight: 700;">${rolTexto}:</span>
            <span style="color: #eee; font-weight: 600;">${usr.nombre || usr.correo}</span>
            <button type="button" class="btn btn-sm" style="background:#2b2b2b; color:#fff; border:1px solid #444; padding:2px 8px; font-size:0.72rem; min-height:28px;" onclick="window.APP.cerrarSesion()">🚪 Cerrar Sesión</button>
          ` : `
            <span style="color: #ffb74d; font-weight: 700;">🔒 Modo Local (Sin sesión en la nube)</span>
            <button type="button" class="btn btn-sm btn-primary" style="padding:2px 10px; font-size:0.72rem; min-height:28px;" onclick="window.APP.abrirModalLogin()">🔐 Iniciar Sesión</button>
          `}
        </div>
        <div style="display: flex; gap: 12px; align-items: center;">
          <span id="sync-status-indicator" style="font-weight: 600;">
            ${navigator.onLine ? '🟢 En línea' : '🔴 Sin conexión'}
          </span>
        </div>
      </div>

      <!-- Barra de marca oficial -->
      <div class="app-header">
        <a href="#" class="app-brand" onclick="window.APP.navegarA('inicio'); return false;">
          <img src="${window.CONFIG?.LOGO_PRINCIPAL}" alt="Logo" onerror="this.style.display='none';">
          <span>${window.CONFIG?.APP_NAME}</span>
        </a>

        <!-- Barra superior optimizada: únicamente Inspecciones y Nueva inspección (+ Nueva) -->
        <div id="desktop-nav-menu" style="display: ${autenticado ? 'flex' : 'none'}; gap: 8px; align-items: center;">
          <button class="btn btn-sm btn-secondary" onclick="window.APP.navegarA('listado')">📋 Inspecciones</button>
          <button class="btn btn-sm btn-primary" onclick="window.APP.iniciarNuevaInspeccion()">➕ Nueva</button>
        </div>
      </div>
    `;
  },

  cerrarSesion() {
    if (!confirm("¿Desea cerrar la sesión en la nube en este dispositivo?")) return;
    window.AUTH?.logout();
    this.renderHeaderYSelectorRol();
    this.actualizarVisibilidadNavegacion(false);
    this.renderPantallaLogin();
  },

  renderPantallaLogin(mensajeInicial = "") {
    this.ocultarPantallaCarga();
    const mainEl = document.getElementById("main-content-view");
    if (!mainEl) return;
    this.actualizarVisibilidadNavegacion(false);
    const apiActual = window.CONFIG?.API_URL || "";

    mainEl.innerHTML = `
      <div style="max-width: 440px; margin: 28px auto; padding: 0 8px;">
        <div class="card" style="padding: 24px; border-top: 4px solid var(--primary);">
          <div style="text-align: center; margin-bottom: 18px;">
            <img src="${window.CONFIG?.LOGO_PRINCIPAL}" alt="Logo Inspecciones ARQ 3D" style="height: 56px; border-radius: 8px; margin-bottom: 8px;" onerror="this.style.display='none';">
            <h2 style="color: var(--primary); font-size: 1.35rem; font-weight: 700;">🔐 Iniciar Sesión</h2>
            <p style="font-size: 0.84rem; color: var(--text-secondary); margin-top: 4px;">
              Autentíquese para acceder al sistema y sincronizar con Google Sheets y Drive.
            </p>
          </div>

          ${mensajeInicial ? `
            <div style="background: rgba(198,40,40,0.08); border-left: 4px solid var(--danger); padding: 10px 12px; border-radius: 6px; font-size: 0.82rem; color: var(--danger); margin-bottom: 14px;">
              ${mensajeInicial}
            </div>
          ` : ''}

          <div class="form-group">
            <label class="required">Correo Electrónico</label>
            <input type="email" id="gate-login-correo" class="form-control" autocomplete="username" placeholder="usuario@correo.com">
          </div>
          <div class="form-group">
            <label class="required">Contraseña</label>
            <input type="password" id="gate-login-clave" class="form-control" autocomplete="current-password" placeholder="Ingrese su contraseña"
                   onkeydown="if (event.key === 'Enter') window.APP.ejecutarLoginPantalla()">
          </div>

          <div id="gate-login-status" style="font-size: 0.84rem; margin-bottom: 14px; min-height: 18px;"></div>

          <button type="button" id="btn-gate-login-submit" class="btn btn-primary" style="width: 100%; margin-bottom: 10px;" onclick="window.APP.ejecutarLoginPantalla()">
            Entrar al Sistema
          </button>

          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.APP.abrirModalRecuperarClave(document.getElementById('gate-login-correo')?.value || '')">
              🔑 Olvidé mi clave
            </button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="const box = document.getElementById('gate-server-config'); if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';">
              ⚙️ Servidor / Diagnóstico
            </button>
          </div>

          <div id="gate-server-config" style="display: none; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);">
            <label style="font-size: 0.8rem; font-weight: 600; display: block; margin-bottom: 4px;">URL Web App Google Apps Script (/exec)</label>
            <input type="url" id="gate-api-url-input" class="form-control" style="font-size: 0.8rem; margin-bottom: 8px;" value="${apiActual}">
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-sm btn-primary" onclick="window.APP.guardarUrlDesdeLogin()">💾 Guardar URL</button>
              <button type="button" class="btn btn-sm btn-secondary" onclick="window.APP.probarConexionDesdeLogin()">📡 Probar Conexión</button>
            </div>
            <div id="gate-server-status" style="font-size: 0.8rem; margin-top: 8px;"></div>
          </div>
        </div>
      </div>
    `;
    setTimeout(() => document.getElementById("gate-login-correo")?.focus(), 80);
  },

  async ejecutarLoginPantalla() {
    const correo = document.getElementById("gate-login-correo")?.value || "";
    const clave = document.getElementById("gate-login-clave")?.value || "";
    const statusEl = document.getElementById("gate-login-status");
    const btn = document.getElementById("btn-gate-login-submit");

    if (statusEl) {
      statusEl.style.color = "var(--text-secondary)";
      statusEl.textContent = "⏳ Validando credenciales con el servidor...";
    }
    if (btn) btn.disabled = true;

    const res = await window.AUTH.login(correo, clave);
    if (btn) btn.disabled = false;

    if (res && res.ok) {
      this.renderHeaderYSelectorRol();
      this.actualizarVisibilidadNavegacion(true);
      await this.cargarDatosDemostracionIniciales().catch(() => {});
      if (window.SYNC) {
        window.SYNC.init();
        if (navigator.onLine && window.SYNC.procesarCola) {
          window.SYNC.procesarCola(false);
        }
      }
      this.navegarA("inicio");
    } else if (statusEl) {
      statusEl.style.color = "var(--danger)";
      statusEl.textContent = `⚠️ ${res?.mensaje || "No se pudo iniciar sesión."}`;
    }
  },

  guardarUrlDesdeLogin() {
    const val = document.getElementById("gate-api-url-input")?.value || "";
    const out = document.getElementById("gate-server-status");
    if (window.CONFIG?.setApiUrl(val)) {
      if (out) {
        out.style.color = "var(--primary)";
        out.textContent = "✅ URL actualizada correctamente.";
      }
    } else if (out) {
      out.style.color = "var(--danger)";
      out.textContent = "⚠️ La URL debe comenzar con https://";
    }
  },

  async probarConexionDesdeLogin() {
    const out = document.getElementById("gate-server-status");
    if (out) {
      out.style.color = "var(--text-secondary)";
      out.textContent = "📡 Verificando enlace con Google Apps Script...";
    }
    const res = await window.SYNC?.probarConexionBackend();
    if (out) {
      if (res && res.ok) {
        out.style.color = "var(--primary)";
        out.textContent = `🟢 Conexión exitosa: ${res.mensaje || "Backend operativo"}`;
      } else {
        out.style.color = "var(--danger)";
        out.textContent = `🔴 Error: ${res?.mensaje || "No hubo respuesta del Web App (/exec)."}`;
      }
    }
  },

  abrirModalLogin() {
    document.getElementById("login-modal")?.remove();
    const modal = document.createElement("div");
    modal.id = "login-modal";
    modal.className = "modal-overlay no-print";
    modal.style.zIndex = "3600";
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 420px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h3 style="color:var(--primary);">🔐 Iniciar Sesión — Inspecciones ARQ 3D</h3>
          <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('login-modal').remove()">✕</button>
        </div>
        <p style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:14px;">
          Autentíquese con su usuario registrado en la hoja <strong>SEGURIDAD</strong> para obtener un token real y sincronizar con Google Sheets y Drive.
        </p>
        <div class="form-group">
          <label class="required">Correo Electrónico</label>
          <input type="email" id="login-correo-input" class="form-control" autocomplete="username" placeholder="usuario@correo.com">
        </div>
        <div class="form-group">
          <label class="required">Contraseña</label>
          <input type="password" id="login-clave-input" class="form-control" autocomplete="current-password" placeholder="Ingrese su contraseña"
                 onkeydown="if (event.key === 'Enter') window.APP.ejecutarLoginModal()">
        </div>
        <div id="login-modal-status" style="font-size:0.84rem; margin-bottom:12px; min-height:18px;"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.APP.abrirModalRecuperarClave()">🔑 Olvidé mi clave</button>
          <button type="button" id="btn-login-submit" class="btn btn-primary" onclick="window.APP.ejecutarLoginModal()">Entrar</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    setTimeout(() => document.getElementById("login-correo-input")?.focus(), 80);
  },

  async ejecutarLoginModal() {
    const correo = document.getElementById("login-correo-input")?.value || "";
    const clave = document.getElementById("login-clave-input")?.value || "";
    const statusEl = document.getElementById("login-modal-status");
    const btn = document.getElementById("btn-login-submit");

    if (statusEl) {
      statusEl.style.color = "var(--text-secondary)";
      statusEl.textContent = "⏳ Validando credenciales con el servidor...";
    }
    if (btn) btn.disabled = true;

    const res = await window.AUTH.login(correo, clave);
    if (btn) btn.disabled = false;

    if (res && res.ok) {
      document.getElementById("login-modal")?.remove();
      this.renderHeaderYSelectorRol();
      this.navegarA(this.pantallaActual);
      if (navigator.onLine && window.SYNC?.procesarCola) {
        window.SYNC.procesarCola(false);
      }
      alert(`✅ Bienvenido/a, ${res.usuario.nombre || res.usuario.correo} (${res.usuario.rol}).`);
    } else if (statusEl) {
      statusEl.style.color = "var(--danger)";
      statusEl.textContent = `⚠️ ${res?.mensaje || "No se pudo iniciar sesión."}`;
    }
  },

  async abrirModalRecuperarClave(correoOpcional = "") {
    const correoPrevio = correoOpcional || document.getElementById("login-correo-input")?.value || document.getElementById("gate-login-correo")?.value || "";
    const correo = prompt("Ingrese el correo registrado para enviar una clave temporal:", correoPrevio);
    if (!correo) return;
    const res = await window.AUTH.recuperarClave(correo);
    alert(res?.mensaje || "Solicitud procesada.");
  },

  iniciarNuevaInspeccion() {
    if (!this.estaAutenticado()) {
      this.renderPantallaLogin("Debe iniciar sesión antes de crear o editar inspecciones.");
      return;
    }
    localStorage.removeItem("arq3d_borrador_formulario");
    if (window.CAMARA) {
      window.CAMARA.limpiarFotos();
    }
    if (window.MAPA) {
      window.MAPA.lotes = [];
      window.MAPA.puntosEnCurso = [];
      window.MAPA.modoEdicionVertices = false;
    }
    this.pantallaActual = "nueva_inspeccion";
    document.querySelectorAll(".bottom-nav button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === "nueva_inspeccion");
    });

    const mainEl = document.getElementById("main-content-view");
    if (mainEl) {
      mainEl.innerHTML = `<div id="formulario-container"></div>`;
    }
    if (window.FORMULARIO) {
      window.FORMULARIO.init(null, { nueva: true });
    }
    this.actualizarFabCamaraGlobal(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  actualizarFabCamaraGlobal(visible) {
    let fab = document.getElementById("fab-camera-global");
    if (visible) {
      if (!fab) {
        fab = document.createElement("button");
        fab.id = "fab-camera-global";
        fab.type = "button";
        fab.className = "fab-camera-global no-print";
        fab.title = "Tomar foto forense para esta inspección";
        fab.onclick = () => {
          if (window.CAMARA) window.CAMARA.abrirCamara();
        };
        fab.innerHTML = `
          <span>📸</span>
          <span id="fab-camera-count" class="fab-camera-badge" style="display: none;"></span>
        `;
        document.body.appendChild(fab);
      }
      fab.style.display = "flex";
      fab.classList.toggle("on-map-tab", window.FORMULARIO?.seccionActiva === 6);
      if (window.CAMARA) window.CAMARA.actualizarFabBadge();
    } else if (fab) {
      fab.style.display = "none";
    }
  },

  navegarA(pantalla) {
    this.ocultarPantallaCarga();
    if (!this.estaAutenticado()) {
      this.renderHeaderYSelectorRol();
      this.renderPantallaLogin("Inicie sesión para acceder a los módulos de Inspecciones ARQ 3D.");
      return;
    }

    this.pantallaActual = pantalla;
    const mainEl = document.getElementById("main-content-view");
    if (!mainEl) return;

    this.actualizarVisibilidadNavegacion(true);

    // Actualizar botones de navegación inferior activa
    document.querySelectorAll(".bottom-nav button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === pantalla);
    });

    // Mostrar botón flotante de cámara únicamente durante creación o edición de ficha
    this.actualizarFabCamaraGlobal(pantalla === "nueva_inspeccion");

    switch (pantalla) {
      case "inicio":
        if (window.PANEL_DASHBOARD) {
          window.PANEL_DASHBOARD.render("main-content-view");
        }
        break;

      case "listado":
        if (window.PANEL_LISTADO) {
          window.PANEL_LISTADO.render("main-content-view");
        }
        break;

      case "nueva_inspeccion":
        mainEl.innerHTML = `<div id="formulario-container"></div>`;
        if (window.FORMULARIO) {
          if (window.FORMULARIO.datos) {
            window.FORMULARIO.render();
          } else {
            window.FORMULARIO.init(null, { nueva: true });
          }
        }
        this.actualizarFabCamaraGlobal(true);
        break;

      case "mapa_general":
        if (window.PANEL_MAPA_GENERAL) {
          window.PANEL_MAPA_GENERAL.render("main-content-view");
        }
        break;

      case "pendientes":
        this.renderPendientes();
        break;

      case "usuarios":
        if (window.PANEL_USUARIOS) {
          window.PANEL_USUARIOS.render("main-content-view");
        }
        break;

      case "configuracion":
        if (window.PANEL_CONFIGURACION) {
          window.PANEL_CONFIGURACION.render("main-content-view");
        }
        break;

      default:
        this.navegarA("inicio");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  async renderPendientes() {
    const mainEl = document.getElementById("main-content-view");
    if (!mainEl || !window.DB) return;

    const cola = await window.DB.getAll("cola_sync");
    const logs = await window.DB.getAll("log_sync");

    const autenticado = !!(window.AUTH && window.AUTH.estaAutenticadoEnNube());

    mainEl.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
        <div>
          <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Cola de Sincronización</h2>
          <p style="color: var(--text-secondary); font-size: 0.85rem;">Registros locales pendientes de subir a Google Sheets y Google Drive</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="window.SYNC.procesarCola(true)">🔄 Sincronizar Ahora</button>
      </div>

      ${!autenticado ? `
        <div class="card" style="margin-bottom: 16px; border-left: 4px solid #E65100; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-size:0.88rem;">
            <strong>🔐 Sesión en la nube no iniciada:</strong> Inicie sesión para obtener un token válido y enviar sus pendientes a Google Sheets/Drive.
          </div>
          <button class="btn btn-sm btn-primary" onclick="window.APP.abrirModalLogin()">Iniciar Sesión</button>
        </div>
      ` : ''}

      <div class="card" style="margin-bottom: 20px;">
        <h3 style="font-size: 1.1rem; color: var(--primary); margin-bottom: 12px;">Ítems en Cola (${cola.length})</h3>
        ${cola.map(item => `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--surface); border-radius: 8px; margin-bottom: 8px;">
            <div>
              <strong>${item.tipo === 'inspeccion' ? 'Expediente Ficha SPAP' : 'Fotografía Forense'}</strong><br>
              <small style="color: var(--text-secondary);">Encolado: ${window.UTILS?.formatearFechaHoraVE(item.fecha_encolado)} | Intentos: ${item.intentos}/5</small>
              ${item.ultimo_error ? `<div style="color:var(--danger); font-size:0.75rem;">Error: ${item.ultimo_error}</div>` : ''}
            </div>
            <span class="badge ${item.estado === 'ok' ? 'badge-green' : (item.estado === 'enviando' ? 'badge-blue' : 'badge-yellow')}">
              ${item.estado}
            </span>
          </div>
        `).join('') || '<p style="text-align:center; padding:20px; color:var(--text-secondary);">No hay elementos pendientes en la cola.</p>'}
      </div>

      <div class="card">
        <h3 style="font-size: 1.1rem; color: var(--primary); margin-bottom: 12px;">Registro de Operaciones (Log)</h3>
        <div style="max-height: 250px; overflow-y: auto;">
          ${logs.reverse().map(l => `
            <div style="font-size: 0.8rem; padding: 6px 0; border-bottom: 1px solid var(--border);">
              <span style="color: var(--text-secondary);">${window.UTILS?.formatearFechaHoraVE(l.timestamp)}</span> — 
              <span style="font-weight: 600; color: ${l.tipo === 'exito' ? 'var(--primary)' : 'var(--danger)'};">${l.mensaje}</span>
            </div>
          `).join('') || '<p style="color:var(--text-secondary); font-size:0.85rem;">Sin registros en el log.</p>'}
        </div>
      </div>
    `;
  }
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    window.APP.init();
  });
} else {
  window.APP.init();
}
