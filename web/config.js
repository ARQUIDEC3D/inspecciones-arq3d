// config.js — Configuración global de Inspecciones ARQ 3D
// Proyecto personal e independiente creado por Ernesto Daniel Rosa Cobo (con asistencia de IA).
// No fue solicitado por el INTI ni cuenta con encargo oficial. Alimenta al sistema SPAP.
window.CONFIG = {
  // Identidad operativa
  APP_NAME: "Inspecciones ARQ 3D",
  APP_VERSION: "1.0.0",
  PRODUCT_NAME: "Inspecciones ARQ 3D",
  DEVELOPER_NAME: "Ernesto Daniel Rosa Cobo",
  DEVELOPER_CREDIT: "Inspecciones ARQ 3D– Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)",
  TARGET_SYSTEM: "SPAP",
  SYSTEM_EMAIL: "intiinspecciones@gmail.com",

  // Backend (Google Apps Script Web App /exec)
  DEFAULT_API_URL: "https://script.google.com/macros/s/AKfycbyZrxEbEG4yK2m7JWIVCiZE8ftP2wsNHaTYspVN5LWPpMRr7IezTLauBo2ELEerT6X4/exec",
  API_URL: (function() {
    const defUrl = "https://script.google.com/macros/s/AKfycbyZrxEbEG4yK2m7JWIVCiZE8ftP2wsNHaTYspVN5LWPpMRr7IezTLauBo2ELEerT6X4/exec";
    try {
      const prevDef = localStorage.getItem("arq3d_api_url_default");
      if (prevDef !== defUrl) {
        // Si config.js cambió su URL oficial, limpiar caché vieja de localStorage para no quedar atrapado en un /exec obsoleto
        localStorage.removeItem("arq3d_api_url");
        localStorage.setItem("arq3d_api_url_default", defUrl);
        return defUrl;
      }
      const saved = localStorage.getItem("arq3d_api_url");
      if (saved && saved.trim().startsWith("https://")) return saved.trim();
    } catch (e) {}
    return defUrl;
  })(),
  SHEET_ID: "1YhQreP_nFV7ERguaXKk5vw0Ozh6zQ3nkuXJKF2MpUIg",
  DRIVE_FOLDER_ID: "1l-g3q6lH2pJ8SBG4WuoCVTPs7yRvsa2q",

  setApiUrl(nuevaUrl) {
    const clean = String(nuevaUrl || "").trim();
    if (!clean.startsWith("https://")) return false;
    this.API_URL = clean;
    try {
      localStorage.setItem("arq3d_api_url_default", this.DEFAULT_API_URL);
      localStorage.setItem("arq3d_api_url", clean);
    } catch (e) {}
    return true;
  },

  // Límites
  MAX_FOTOS: 20,
  MAX_FOTO_WIDTH: 1600,
  FOTO_JPEG_QUALITY: 0.7,
  PIN_DIGITS: 4,
  PIN_MAX_INTENTOS: 5,
  PIN_BLOQUEO_SEGUNDOS: 30,
  PIN_BLOQUEO_TOTAL_INTENTOS: 15,
  AUTOSAVE_SEGUNDOS: 10,
  SESSION_DIAS: 7,
  MAX_CARACTERES_OBSERVACIONES: 1500,
  RESERVA_LEGAL_DEFAULT_PCT: 10,

  // Formato numérico
  DECIMALES_HECTAREAS: 4,
  DECIMALES_METROS: 0,

  // Recursos visuales — Único logo central y fondo
  LOGO_PRINCIPAL: "./img/logo.jpg",
  LOGO_BACKUP: "https://drive.google.com/thumbnail?id=1IFAwjwNJ4MzntRuzw2M_C37SoN7vpsEY&sz=w400",
  BACKGROUND_IMAGE: "https://drive.google.com/thumbnail?id=1KCuibMlfszSMHUbYDIc1MEBMNQvv5aAu&sz=w1920",

  // Paleta oficial
  COLORS: {
    light: {
      bg: "#FFFFFF", surface: "#F5F5F5",
      text: "#1A1A1A", textSecondary: "#555555",
      primary: "#1B5E20", primaryHover: "#2E7D32",
      accent: "#FFC107", info: "#0D47A1",
      danger: "#C62828", border: "#E0E0E0"
    },
    dark: {
      bg: "#1A1A1A", surface: "#2A2A2A",
      text: "#F5F5F5", textSecondary: "#B0B0B0",
      primary: "#2E7D32", primaryHover: "#43A047",
      accent: "#FFD54F", info: "#1565C0",
      danger: "#E53935", border: "#3A3A3A"
    }
  }
};
