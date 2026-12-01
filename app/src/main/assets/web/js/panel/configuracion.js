// configuracion.js — Preferencias del sistema e integración de manuales oficiales

window.PANEL_CONFIGURACION = {
  manualActivo: "campo", // "campo" | "institucional"

  render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const usr = window.AUTH?.usuarioActual || {};
    const temaActual = document.documentElement.getAttribute("data-theme") || "light";

    el.innerHTML = `
      <div style="margin-bottom: 24px;">
        <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Configuración y Manuales del Sistema</h2>
        <p style="color: var(--text-secondary); font-size: 0.85rem;">Preferencias del usuario, perfil y documentación operativa integrada</p>
      </div>

      <!-- Preferencias de Usuario -->
      <div class="card" style="margin-bottom: 20px;">
        <h3 style="color: var(--primary); font-size: 1.1rem; margin-bottom: 14px;">Preferencias de Interfaz</h3>
        <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
          <div>
            <label style="font-weight: 600; font-size: 0.9rem; display: block; margin-bottom: 4px;">Tema Visual</label>
            <select class="form-control" style="width: 200px;" onchange="window.PANEL_CONFIGURACION.cambiarTema(this.value)">
              <option value="light" ${temaActual === 'light' ? 'selected' : ''}>☀️ Modo Claro</option>
              <option value="dark" ${temaActual === 'dark' ? 'selected' : ''}>🌙 Modo Oscuro</option>
            </select>
          </div>
          <div>
            <label style="font-weight: 600; font-size: 0.9rem; display: block; margin-bottom: 4px;">Usuario Activo</label>
            <div style="font-size: 0.95rem; font-weight: bold; color: var(--text); padding-top: 8px;">
              ${usr.nombre || 'Usuario'} (${usr.rol || 'tecnico'})
            </div>
          </div>
          ${usr.rol === 'clave_maestra' ? `
            <div>
              <label style="font-weight: 600; font-size: 0.9rem; display: block; margin-bottom: 4px;">Administración</label>
              <button class="btn btn-sm btn-secondary" onclick="window.APP.navegarA('usuarios')">👥 Gestión de Usuarios</button>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Conexión Backend (Google Apps Script / Drive) -->
      <div class="card" style="margin-bottom: 20px;">
        <h3 style="color: var(--primary); font-size: 1.1rem; margin-bottom: 10px;">☁️ Enlace de Sincronización (Google Sheets / Drive)</h3>
        <p style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 12px;">
          URL activa del Web App de Google Apps Script (<code>/exec</code>) utilizada para enviar inspecciones y fotos a Drive.
        </p>
        <div style="margin-bottom: 12px; padding: 8px 12px; border-radius: 6px; background: var(--surface); font-size: 0.84rem;">
          ${window.AUTH?.estaAutenticadoEnNube()
            ? `🟢 Sesión autenticada: <strong>${window.AUTH.usuarioActual?.correo}</strong> (${window.AUTH.usuarioActual?.rol})`
            : `🔒 <strong>Sin sesión en la nube:</strong> Inicie sesión para obtener token y sincronizar.`
          }
        </div>
        <div class="form-group">
          <label style="font-size: 0.85rem;">URL Web App (/exec)</label>
          <input type="url" id="config-api-url-input" class="form-control" value="${window.CONFIG?.API_URL || ''}" placeholder="https://script.google.com/macros/s/.../exec">
        </div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-sm btn-primary" onclick="window.PANEL_CONFIGURACION.guardarApiUrl()">💾 Guardar URL</button>
          <button class="btn btn-sm btn-secondary" onclick="window.PANEL_CONFIGURACION.probarConexion()">📡 Probar Conexión</button>
          <button class="btn btn-sm btn-secondary" onclick="window.SYNC?.procesarCola(true)">🔄 Sincronizar Cola</button>
          ${!window.AUTH?.estaAutenticadoEnNube()
            ? `<button class="btn btn-sm btn-primary" onclick="window.APP?.abrirModalLogin()">🔐 Iniciar Sesión</button>`
            : ''}
        </div>
        <div id="config-api-test-result" style="margin-top: 10px; font-size: 0.85rem; font-weight: 600;"></div>
      </div>

      <!-- MANUALES INTEGRADOS OFICIALES -->
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
          <h3 style="color: var(--primary); font-size: 1.15rem;">📖 Manuales Oficiales del Sistema</h3>
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-sm ${this.manualActivo === 'campo' ? 'btn-primary' : 'btn-secondary'}" onclick="window.PANEL_CONFIGURACION.setManual('campo')">
              🚜 Manual Técnico de Campo
            </button>
            <button class="btn btn-sm ${this.manualActivo === 'institucional' ? 'btn-primary' : 'btn-secondary'}" onclick="window.PANEL_CONFIGURACION.setManual('institucional')">
              🏢 Manual Usuario Institucional
            </button>
          </div>
        </div>

        <div id="manual-visor-container" style="background: var(--surface); border-radius: 8px; padding: 20px; max-height: 550px; overflow-y: auto; line-height: 1.6; font-size: 0.9rem;">
          ${this.obtenerContenidoManual(this.manualActivo)}
        </div>
      </div>

      <!-- Crédito obligatorio -->
      <div class="app-footer" style="margin-top: 30px; border-radius: 8px;">
        <p style="font-weight: 700; color: var(--primary);">${window.CONFIG?.APP_NAME}</p>
        <p style="margin-top: 4px;">${window.CONFIG?.DEVELOPER_CREDIT}</p>
        <p style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">Proyecto personal e independiente — Alimenta al sistema SPAP</p>
      </div>
    `;
  },

  cambiarTema(tema) {
    document.documentElement.setAttribute("data-theme", tema);
    localStorage.setItem("arq3d_tema", tema);
  },

  setManual(tipo) {
    this.manualActivo = tipo;
    const container = document.getElementById("manual-visor-container");
    if (container) {
      container.innerHTML = this.obtenerContenidoManual(tipo);
    }
    this.render("main-content-view");
  },

  guardarApiUrl() {
    const val = document.getElementById("config-api-url-input")?.value || "";
    const out = document.getElementById("config-api-test-result");
    if (window.CONFIG?.setApiUrl(val)) {
      if (out) {
        out.style.color = "var(--primary)";
        out.textContent = "✅ URL de sincronización actualizada correctamente.";
      }
    } else {
      if (out) {
        out.style.color = "var(--danger)";
        out.textContent = "⚠️ Ingrese una URL válida que comience con https://";
      }
    }
  },

  async probarConexion() {
    const out = document.getElementById("config-api-test-result");
    if (out) {
      out.style.color = "var(--text-secondary)";
      out.textContent = "📡 Verificando enlace con Google Apps Script...";
    }
    const res = await window.SYNC?.probarConexionBackend();
    if (out) {
      if (res && res.ok) {
        out.style.color = "var(--primary)";
        out.textContent = `🟢 Conexión exitosa: ${res.mensaje || "Backend activo"}`;
      } else {
        out.style.color = "var(--danger)";
        out.textContent = `🔴 Sin respuesta válida: ${res?.mensaje || "Verifique internet o la URL /exec"}`;
      }
    }
  },

  obtenerContenidoManual(tipo) {
    if (tipo === "campo") {
      return `
        <h2 style="color:var(--primary); font-size:1.25rem; margin-bottom:10px;">📖 MANUAL DEL TÉCNICO DE CAMPO — INSPECCIONES ARQ 3D</h2>
        <p style="font-style:italic; margin-bottom:14px; color:var(--text-secondary);">Guía rápida, dinámica y sin complicaciones para usar la aplicación en campo<br>
        <strong>Inspecciones ARQ 3D – Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)</strong></p>

        <h4 style="color:var(--primary); margin-top:16px;">🎯 ¿Qué es esta aplicación y para qué sirve?</h4>
        <ul style="margin-left:20px; margin-bottom:12px;">
          <li>✅ Registrar la Ficha de Caracterización del Sujeto Inspeccionado (SPAP) completa.</li>
          <li>✅ Trazar el mapa del predio con sus lotes (sin necesidad de internet).</li>
          <li>✅ Tomar fotos con sello de fecha, hora y coordenadas UTM inalterables.</li>
          <li>✅ Guardar todo automáticamente aunque el teléfono se apague (resiliente a apagones).</li>
          <li>✅ Sincronizar con la nube cuando recuperes señal.</li>
          <li>✅ Generar el CSV de coordenadas que se carga después en ATANCHA.</li>
        </ul>

        <h4 style="color:var(--primary); margin-top:16px;">🚦 Antes de salir a campo (checklist rápido)</h4>
        <p>1. Conexión a internet para el primer ingreso.<br>
        2. Batería cargada al 100% y GPS activado.<br>
        3. Descargar mapas offline del estado donde vas a trabajar.<br>
        4. Memorizar tu PIN de 4 dígitos.</p>

        <h4 style="color:var(--primary); margin-top:16px;">🗺️ Paso clave: Trazado del Mapa y Lotes</h4>
        <p>En la <strong>Sección 8</strong>, pulse "Abrir Mapa a Pantalla Completa". Podrá usar el <strong>Modo Manual</strong> tocando cada vértice en la imagen satelital o el <strong>GPS Satelital</strong> caminando el perímetro del lote.<br>
        Al cerrar el polígono, la superficie en hectáreas a 4 decimales se calculará automáticamente y alimentará la Sección 1.20 y la Sección 7.</p>

        <h4 style="color:var(--primary); margin-top:16px;">📄 Generación del CSV de ATANCHA</h4>
        <p>Al finalizar los lotes, toque "Descargar CSV". El archivo llevará por nombre <code>&lt;NOMBRE_Y_CEDULA&gt;.csv</code> con formato de tabulaciones y punto 0 de cierre. Este archivo queda guardado en su dispositivo para la carga en la oficina.</p>
      `;
    } else {
      return `
        <h2 style="color:var(--primary); font-size:1.25rem; margin-bottom:10px;">🏢 MANUAL DEL USUARIO INSTITUCIONAL — INSPECCIONES ARQ 3D</h2>
        <p style="font-style:italic; margin-bottom:14px; color:var(--text-secondary);">Guía rápida para el uso del Panel Web Institucional<br>
        <strong>Inspecciones ARQ 3D – Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)</strong></p>

        <h4 style="color:var(--primary); margin-top:16px;">🎯 ¿Qué es el Panel Web y quién lo usa?</h4>
        <ul style="margin-left:20px; margin-bottom:12px;">
          <li>📥 Recibir las inspecciones que los técnicos envían desde campo.</li>
          <li>📝 Transcribir fichas cuando el productor acuda presencialmente a la oficina.</li>
          <li>🔍 Buscar sujetos por cédula con filtro de estado (con alcance nacional o de estados autorizados).</li>
          <li>🗺️ Consultar el mapa general con todos los polígonos de predios registrados.</li>
          <li>🖨️ Imprimir la ficha oficial en formato limpio (ahorro estricto de papel).</li>
          <li>📄 Descargar los CSV de coordenadas para carga en ATANCHA.</li>
          <li>✅ Marcar manualmente cuándo una inspección fue cargada a ATANCHA (con fecha, usuario y folio).</li>
          <li>👥 Gestionar usuarios, permisos y autorizaciones de estados (solo Clave Maestra).</li>
        </ul>

        <h4 style="color:var(--primary); margin-top:16px;">🖨️ Impresión de Fichas Oficiales</h4>
        <p>Al abrir cualquier ficha desde el listado, use el botón "🖨️ Imprimir Ficha". El diseño <code>@media print</code> está optimizado para imprimir en blanco y negro, sin logotipos pesados, con encabezado institucional limpio, salto de página inteligente y líneas formales para la firma física del productor y del técnico.</p>

        <h4 style="color:var(--primary); margin-top:16px;">🔴 Correcciones No Oficiales</h4>
        <p>Si la Clave Maestra edita una inspección creada por otro técnico, se genera una fila nueva en el historial con <code>es_correccion_no_oficial = SI</code> y motivo obligatorio. La versión original se mantiene vigente y la corrección se identifica con badge rojo y marca de agua en la impresión.</p>
      `;
    }
  }
};
