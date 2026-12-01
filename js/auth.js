// auth.js — Control de autenticación real contra Google Apps Script, roles, PIN y sesiones

window.AUTH = {
  usuarioActual: null,
  tokenActual: null,
  intentosPin: 0,
  bloqueadoHasta: null,

  async init() {
    const sesionGuardada = localStorage.getItem("arq3d_session");
    if (sesionGuardada) {
      try {
        const parsed = JSON.parse(sesionGuardada);
        const exp = new Date(parsed.expiracion);
        if (parsed.token && parsed.usuario && exp > new Date()) {
          this.usuarioActual = parsed.usuario;
          this.tokenActual = parsed.token;
          return this.usuarioActual;
        } else {
          localStorage.removeItem("arq3d_session");
        }
      } catch (e) {
        localStorage.removeItem("arq3d_session");
      }
    }
    this.usuarioActual = null;
    this.tokenActual = null;
    return null;
  },

  estaAutenticadoEnNube() {
    if (!this.usuarioActual || !this.tokenActual) return false;
    try {
      const sesion = JSON.parse(localStorage.getItem("arq3d_session") || "{}");
      if (!sesion.token || !sesion.expiracion) return false;
      return new Date(sesion.expiracion) > new Date();
    } catch (e) {
      return false;
    }
  },

  obtenerToken() {
    if (this.tokenActual) return this.tokenActual;
    try {
      const sesion = JSON.parse(localStorage.getItem("arq3d_session") || "{}");
      return sesion.token || null;
    } catch (e) {
      return null;
    }
  },

  async _postBackend(payload) {
    const apiUrl = window.CONFIG?.API_URL;
    if (!apiUrl || !apiUrl.startsWith("https://")) {
      return { ok: false, error: "SIN_API_URL", mensaje: "No hay URL de Web App (/exec) configurada." };
    }
    // Usar text/plain + credentials: omit evita preflight OPTIONS y conflictos de cookies con Google Apps Script /exec
    let resp;
    try {
      resp = await fetch(apiUrl, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
    } catch (netErr) {
      throw new Error(
        `Failed to fetch hacia ${apiUrl}. ` +
        "Verifique conexión a internet, que el Web App esté publicado como 'Ejecutar como: Yo' y 'Quién tiene acceso: Cualquier usuario', y que no exista caché vieja."
      );
    }
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} al conectar con el backend`);
    }
    const text = await resp.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error("Respuesta no válida del Web App (/exec). Verifique permisos de despliegue.");
    }
  },

  async login(correo, clave) {
    const correoClean = String(correo || "").trim().toLowerCase();
    const claveStr = String(clave || "");

    if (!correoClean || !claveStr) {
      return { ok: false, error: "DATOS_INCOMPLETOS", mensaje: "Debe ingresar correo y contraseña." };
    }

    if (!navigator.onLine) {
      return {
        ok: false,
        error: "SIN_CONEXION",
        mensaje: "Se requiere conexión a internet para iniciar sesión y obtener token del servidor."
      };
    }

    try {
      const json = await this._postBackend({
        accion: "login",
        datos: { correo: correoClean, clave: claveStr }
      });

      if (json && json.ok && json.datos?.usuario && json.datos?.token) {
        this.establecerSesion(json.datos.usuario, json.datos.token, json.datos.token_expiracion);
        if (window.DB) {
          await window.DB.put("usuarios_cache", {
            ...json.datos.usuario,
            fecha_ultimo_login: new Date().toISOString()
          });
        }
        return { ok: true, usuario: json.datos.usuario, token: json.datos.token };
      }

      return {
        ok: false,
        error: json?.error || "CREDENCIALES_INVALIDAS",
        mensaje: json?.mensaje || "Correo o contraseña incorrectos."
      };
    } catch (err) {
      console.warn("Fallo en login de red:", err);
      return {
        ok: false,
        error: "ERROR_RED",
        mensaje: err.message || "No se pudo conectar con el servidor de autenticación."
      };
    }
  },

  async verificarTokenBackend() {
    const token = this.obtenerToken();
    if (!token || !navigator.onLine) return { ok: false, error: "SIN_TOKEN_O_RED" };
    try {
      const json = await this._postBackend({ accion: "verificar_token", token });
      if (json && json.ok && json.datos?.usuario) {
        this.usuarioActual = json.datos.usuario;
      } else if (json && (json.error === "TOKEN_INVALIDO" || json.error === "TOKEN_EXPIRADO" || json.error === "USUARIO_INACTIVO")) {
        this.logout();
      }
      return json;
    } catch (err) {
      return { ok: false, error: "ERROR_RED", mensaje: err.message };
    }
  },

  async recuperarClave(correo) {
    const correoClean = String(correo || "").trim().toLowerCase();
    if (!correoClean) {
      return { ok: false, mensaje: "Ingrese su correo electrónico registrado." };
    }
    if (!navigator.onLine) {
      return { ok: false, mensaje: "Requiere conexión a internet para solicitar recuperación de clave." };
    }
    try {
      return await this._postBackend({
        accion: "recuperar_clave",
        datos: { correo: correoClean }
      });
    } catch (err) {
      return { ok: false, mensaje: err.message || "Error al solicitar recuperación de clave." };
    }
  },

  async registrarUsuarioBackend(datos) {
    const token = this.obtenerToken();
    if (!token) {
      return { ok: false, error: "TOKEN_INVALIDO", mensaje: "Debe iniciar sesión con una cuenta autorizada." };
    }
    if (!navigator.onLine) {
      return { ok: false, error: "SIN_CONEXION", mensaje: "Se requiere conexión a internet para registrar usuarios." };
    }
    try {
      return await this._postBackend({
        accion: "registrar_usuario",
        token,
        datos
      });
    } catch (err) {
      return { ok: false, error: "ERROR_RED", mensaje: err.message || "Error conectando con el servidor." };
    }
  },

  establecerSesion(usuario, token, expiracionServidor = null) {
    this.usuarioActual = usuario;
    this.tokenActual = token;
    const dias = window.CONFIG?.SESSION_DIAS || 7;
    const expiracion = expiracionServidor || new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();
    localStorage.setItem("arq3d_session", JSON.stringify({
      usuario,
      token,
      expiracion
    }));
  },

  logout() {
    this.usuarioActual = null;
    this.tokenActual = null;
    localStorage.removeItem("arq3d_session");
  }
};
