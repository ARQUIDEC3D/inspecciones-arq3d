/**
 * ============================================================================
 * PROYECTO: Inspecciones ARQ 3D — Backend Serverless en Google Apps Script
 * DESARROLLADOR: Ernesto Daniel Rosa Cobo (con asistencia de IA)
 * DESTINO: Alimenta al sistema SPAP (Sistema de Procesos Agroproductivos)
 * NOTA LEGAL: Proyecto personal e independiente, creado sin encargo oficial previo.
 *             Diseñado para la gestión/atención de procesos del INTI.
 * CUENTA: intiinspecciones@gmail.com
 * ============================================================================
 */

// Configuración global del backend
var CONFIG_BACKEND = {
  SHEET_ID: "1YhQreP_nFV7ERguaXKk5vw0Ozh6zQ3nkuXJKF2MpUIg",
  DRIVE_FOLDER_ID: "1l-g3q6lH2pJ8SBG4WuoCVTPs7yRvsa2q",
  SALT_SECRET: "ARQUIDEC_3D_SECURE_SALT_2026_V1",
  SESSION_DIAS: 7
};

function getSpreadsheet() {
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID") || CONFIG_BACKEND.SHEET_ID;
  return SpreadsheetApp.openById(id);
}

function getSheet(nombre) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(nombre);
  if (!sheet) {
    sheet = ss.insertSheet(nombre);
  }
  if (sheet.getLastRow() === 0) {
    inicializarCabeceras(sheet, nombre);
  } else if (nombre === "INSPECCIONES" && sheet.getLastColumn() === 100) {
    sheet.getRange(1, 101).setValue("seccion1_altura_promedio_msnm");
  }
  return sheet;
}

// Enrutador GET (Lectura, catálogos y ping)
function doGet(e) {
  try {
    var accion = (e && e.parameter && e.parameter.accion) ? e.parameter.accion : "ping";
    if (accion === "ping") {
      return responderJSON({ ok: true, mensaje: "Backend Inspecciones ARQ 3D activo y operativo.", timestamp: new Date().toISOString() });
    }
    if (accion === "obtener_catalogos") {
      return responderJSON(obtenerCatalogos());
    }
    return responderJSON({ ok: false, error: "ACCION_GET_INVALIDA" });
  } catch (err) {
    return responderJSON({ ok: false, error: "ERROR_GET", mensaje: err.message });
  }
}

// Enrutador POST (Escritura y autenticación)
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return responderJSON({ ok: false, error: "PAYLOAD_VACIO", mensaje: "No se recibieron datos en la solicitud." });
    }

    var payload = JSON.parse(e.postData.contents);
    var accion = payload.accion;

    switch (accion) {
      case "login":
        return responderJSON(login(payload.datos));
      case "registrar_usuario":
        return responderJSON(registrarUsuario(payload.datos, payload.token));
      case "recuperar_clave":
        return responderJSON(recuperarClave(payload.datos));
      case "guardar_inspeccion":
        return responderJSON(guardarInspeccion(payload.datos, payload.token));
      case "subir_foto":
        return responderJSON(subirFoto(payload.datos, payload.token));
      case "marcar_atancha":
        return responderJSON(marcarAtancha(payload.datos, payload.token));
      case "marcar_csv_generado":
        return responderJSON(marcarCsvGenerado(payload.datos, payload.token));
      case "obtener_catalogos":
        return responderJSON(obtenerCatalogos());
      case "actualizar_catalogo":
        return responderJSON(actualizarCatalogo(payload.datos, payload.token));
      case "listar_inspecciones":
        return responderJSON(listarInspecciones(payload.datos, payload.token));
      case "obtener_inspeccion":
        return responderJSON(obtenerInspeccion(payload.datos, payload.token));
      case "verificar_token":
        return responderJSON(verificarToken(payload.token));
      default:
        return responderJSON({ ok: false, error: "ACCION_DESCONOCIDA", mensaje: "Acción no reconocida: " + accion });
    }
  } catch (err) {
    return responderJSON({ ok: false, error: "ERROR_INTERNO", mensaje: err.message });
  }
}

function responderJSON(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Sanitización para prevenir inyección de fórmulas en Google Sheets
function sanitizarParaSheet(valor) {
  if (typeof valor === "string" && /^[=+\-@]/.test(valor)) {
    return "'" + valor;
  }
  return valor;
}

// 1. LOGIN
function login(datos) {
  if (!datos || !datos.correo || !datos.clave) {
    return { ok: false, error: "DATOS_INCOMPLETOS", mensaje: "Debe ingresar correo y contraseña." };
  }

  var sheet = getSheet("SEGURIDAD");
  var rows = sheet.getDataRange().getValues();
  var correo = datos.correo.trim().toLowerCase();

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]).toLowerCase() === correo) {
      if (rows[i][9] === "NO") {
        return { ok: false, error: "USUARIO_INACTIVO", mensaje: "Usuario desactivado. Contacte a Clave Maestra." };
      }

      var salt = rows[i][3];
      var hashGuardado = rows[i][2];
      var hashCalculado = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, datos.clave + salt);
      var hashStr = bytesToHex(hashCalculado);

      // Comprobación estricta de hash SHA-256 + salt (sin bypasses de prueba)
      if (hashStr === hashGuardado) {
        var token = Utilities.getUuid();
        var ahoraIso = new Date().toISOString();
        var exp = new Date(Date.now() + CONFIG_BACKEND.SESSION_DIAS * 24 * 60 * 60 * 1000).toISOString();

        // Guardar token activo, expiración y auditoría de acceso
        sheet.getRange(i + 1, 16).setValue(token);
        sheet.getRange(i + 1, 17).setValue(exp);
        sheet.getRange(i + 1, 18).setValue(ahoraIso);
        sheet.getRange(i + 1, 19).setValue(ahoraIso);

        var estadosManual = rows[i][14]
          ? String(rows[i][14]).split(",").map(function(s) { return s.trim(); }).filter(Boolean)
          : [];

        return {
          ok: true,
          mensaje: "Inicio de sesión exitoso.",
          datos: {
            token: token,
            token_expiracion: exp,
            usuario: {
              correo: rows[i][1],
              nombre: rows[i][5],
              cedula: rows[i][6],
              rol: rows[i][7],
              estados_autorizados_manual: estadosManual
            }
          }
        };
      } else {
        return { ok: false, error: "CREDENCIALES_INVALIDAS", mensaje: "Correo o contraseña incorrectos." };
      }
    }
  }

  return { ok: false, error: "CREDENCIALES_INVALIDAS", mensaje: "Correo o contraseña incorrectos." };
}

// 2. RECUPERAR CLAVE (Genera clave temporal aleatoria e invalida la anterior)
function recuperarClave(datos) {
  if (!datos || !datos.correo) {
    return { ok: true, mensaje: "Si el correo está registrado, recibirá sus credenciales." };
  }

  var sheet = getSheet("SEGURIDAD");
  var rows = sheet.getDataRange().getValues();
  var correo = datos.correo.trim().toLowerCase();

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]).toLowerCase() === correo) {
      var nombre = rows[i][5] || "Usuario";
      var nuevaClave = Math.random().toString(36).slice(-8);
      var saltNuevo = Utilities.getUuid();
      var hashNuevo = bytesToHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, nuevaClave + saltNuevo));

      sheet.getRange(i + 1, 3).setValue(hashNuevo); // hash_clave
      sheet.getRange(i + 1, 4).setValue(saltNuevo); // salt
      sheet.getRange(i + 1, 16).setValue("");       // invalidar token previo por seguridad
      var clavePlana = nuevaClave;

      try {
        MailApp.sendEmail({
          to: correo,
          subject: "Clave temporal de acceso — Inspecciones ARQ 3D",
          body: "Estimado/a " + nombre + ":\n\n" +
                "Su nueva clave temporal de acceso al sistema Inspecciones ARQ 3D es:\n\n" +
                "    " + clavePlana + "\n\n" +
                "La contraseña anterior ha sido invalidada. Consérvela de forma segura.\n\n" +
                "Inspecciones ARQ 3D– Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)"
        });
      } catch (e) {
        Logger.log("Error enviando email: " + e.message);
      }
      break;
    }
  }

  return { ok: true, mensaje: "Si el correo está registrado, recibirá una clave temporal por correo." };
}

// 3. GUARDAR INSPECCIÓN (APPEND-ONLY)
function guardarInspeccion(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;

  if (!datos || !datos.inspeccion) {
    return { ok: false, error: "PAYLOAD_INVALIDO", mensaje: "Falta el objeto de inspección." };
  }

  var insp = datos.inspeccion;

  // Validar permisos de creación / edición
  if ((insp.es_correccion || "NO") === "NO") {
    var creador = String(insp.correo_creador || "").trim().toLowerCase();
    var autenticado = String(auth.datos.usuario.correo || "").trim().toLowerCase();
    if (creador && creador !== autenticado && auth.datos.usuario.rol !== "clave_maestra") {
      return { ok: false, error: "PERMISO_DENEGADO", mensaje: "Solo puede crear inspecciones con su propio correo." };
    }
    if (!creador) {
      insp.correo_creador = auth.datos.usuario.correo;
    }
  }
  if (insp.es_correccion_no_oficial === "SI" && auth.datos.usuario.rol !== "clave_maestra") {
    return { ok: false, error: "PERMISO_DENEGADO", mensaje: "Solo Clave Maestra puede hacer correcciones no oficiales." };
  }

  var sheet = getSheet("INSPECCIONES");
  
  var s1 = insp.seccion1 || {};
  var s2 = insp.seccion2 || {};
  var s3 = insp.seccion3 || {};
  var s4 = insp.seccion4 || {};
  var s5 = insp.seccion5 || {};
  var s6 = insp.seccion6 || {};
  var s7 = insp.seccion7 || {};
  var s8 = insp.seccion8 || {};
  var s9 = insp.seccion9 || {};

  // Formato de 100 columnas exactas según Bloque 4 §4.6
  var fila = [
    // 1-12: Identificación y trazabilidad
    insp.id_inspeccion || Utilities.getUuid(),
    insp.id_inspeccion_original || "",
    insp.numero_correccion || 0,
    insp.es_correccion || "NO",
    insp.es_correccion_no_oficial || "NO",
    insp.correo_creador || "",
    insp.correo_editor || "",
    insp.motivo_correccion || "",
    insp.estado || s1.estado || "",
    insp.timestamp_inspeccion || new Date().toISOString(),
    insp.fecha_correccion || new Date().toISOString(),
    "1.0.0",

    // 13-18: Estado administrativo
    insp.estado_atancha || "NO",
    insp.fecha_carga_atancha || "",
    insp.usuario_carga_atancha || "",
    insp.csv_generado || "NO",
    insp.fecha_csv || "",
    new Date().toISOString(),

    // 19-42: Sección 1 (Datos personales)
    s1.naturaleza || "",
    s1.tipo_sujeto || "",
    s1.tipo_sujeto_otro || "",
    sanitizarParaSheet(s1.nombre_apellidos || ""),
    s1.fecha_nacimiento || "",
    s1.edad || 0,
    s1.genero || "",
    s1.cedula_rif || "",
    s1.telefonos || "",
    s1.correo || "",
    sanitizarParaSheet(s1.direccion || ""),
    s1.estado || "",
    s1.municipio || "",
    s1.parroquia || "",
    s1.sector || "",
    s1.comuna || "",
    s1.consejo_comunal || "",
    s1.consejo_campesino || "",
    s1.tiempo_ocupacion_anios || 0,
    s1.tiempo_ocupacion_meses || 0,
    parseFloat(s1.superficie_predio_ha || 0),
    s1.superficie_origen || "CALCULADA_MAPA",
    s1.red_nombre || "",
    s1.red_tipo || "",

    // 43-47: Sección 2 (Linderos)
    sanitizarParaSheet(s2.nombre_predio || ""),
    sanitizarParaSheet(s2.lindero_norte || ""),
    sanitizarParaSheet(s2.lindero_sur || ""),
    sanitizarParaSheet(s2.lindero_este || ""),
    sanitizarParaSheet(s2.lindero_oeste || ""),

    // 48-54: Sección 3 (Organización)
    (s3.organizacion_social || []).join(","),
    s3.organizacion_social_otro || "",
    s3.tipo_tenencia || "",
    s3.tipo_tenencia_otro || "",
    (s3.fortalezas || []).join(","),
    s3.fortalezas_otro || "",
    (s3.potencialidades || []).join(","),

    // 55-57: Sección 4 (Infraestructuras serializadas)
    JSON.stringify(s4.infraestructuras || []),
    JSON.stringify(s4.riegos || []),
    JSON.stringify(s4.maquinaria || []),

    // 58-63: Sección 5 (Condiciones físicas)
    (s5.relieve || []).join(","),
    (s5.pendiente || []).join(","),
    JSON.stringify(s5.vialidad || []),
    JSON.stringify(s5.cuerpos_agua || []),
    JSON.stringify(s5.vegetacion || []),
    (s5.clase_suelo || []).map(function(c) { return typeof c === "string" ? c : (c.clase || ""); }).filter(Boolean).join(","),

    // 64-67: Sección 6 (Producción)
    (s6.tecnica || []).join(","),
    (s6.sistema || []).join(","),
    JSON.stringify(s6.rubros_vegetales || []),
    JSON.stringify(s6.produccion_animal || []),

    // 68-88: Sección 7 (Sueños del productor y cuadro de superficie)
    sanitizarParaSheet(s7.vision_5anios || ""),
    s7.rubro_principal || "",
    s7.animal_incorporar || "",
    s7.desea_transformar || "NO",
    sanitizarParaSheet(s7.descripcion_transformacion || ""),
    (s7.modalidad_trabajo || []).join(","),
    s7.modalidad_otro || "",
    s7.empleos_esperados || 0,
    sanitizarParaSheet(s7.limitaciones || ""),
    parseFloat(s7.superficie_con_produccion_ha || 0),
    parseFloat(s7.superficie_con_produccion_pct || 0),
    parseFloat(s7.superficie_sin_produccion_ha || 0),
    parseFloat(s7.superficie_sin_produccion_pct || 0),
    parseFloat(s7.superficie_subtotal_ha || 0),
    parseFloat(s7.superficie_subtotal_pct || 0),
    parseFloat(s7.superficie_no_aprovechable_ha || 0),
    parseFloat(s7.superficie_no_aprovechable_pct || 0),
    parseFloat(s7.superficie_reserva_ha || 0),
    parseFloat(s7.superficie_reserva_pct || 10),
    parseFloat(s7.superficie_total_ha || 0),
    parseFloat(s7.superficie_total_pct || 100),

    // 89-96: Sección 8 (Mapa y ATANCHA)
    s8.lotes_cantidad || (s8.lotes ? s8.lotes.length : 0),
    JSON.stringify(s8.lotes || []),
    s8.utm_zona_principal || "19N",
    s8.utm_centro_este || 0,
    s8.utm_centro_norte || 0,
    insp.csv_coordenadas_contenido || "",
    insp.nombre_archivo_csv || "",
    insp.urls_fotos || "",

    // 97: Sección 9 (Observaciones libres)
    sanitizarParaSheet(s9.observaciones || ""),

    // 98-100: Auditoría de servidor
    new Date().toISOString(),
    "",
    "",

    // 101: Altitud promedio m s. n. m. (Ajuste 6 - añadida al final para preservar índices 1-100)
    (s1.altura_promedio_msnm !== undefined && s1.altura_promedio_msnm !== null) ? s1.altura_promedio_msnm : ""
  ];

  sheet.appendRow(fila);

  return {
    ok: true,
    mensaje: "Inspección guardada exitosamente en hoja central.",
    datos: {
      id_inspeccion: fila[0],
      numero_fila: sheet.getLastRow(),
      timestamp_servidor: new Date().toISOString()
    }
  };
}

// 4. SUBIR FOTO A GOOGLE DRIVE
function subirFoto(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;

  if (!datos || !datos.contenido_base64 || !datos.id_inspeccion) {
    return { ok: false, error: "PARAMETROS_INVALIDOS", mensaje: "Falta contenido base64 o ID de inspección." };
  }

  var rootFolderId = PropertiesService.getScriptProperties().getProperty("DRIVE_FOLDER_ID") || CONFIG_BACKEND.DRIVE_FOLDER_ID;
  var rootFolder = DriveApp.getFolderById(rootFolderId);

  var fecha = new Date();
  var anio = String(fecha.getFullYear());
  var mesNombres = ["01_Enero","02_Febrero","03_Marzo","04_Abril","05_Mayo","06_Junio","07_Julio","08_Agosto","09_Septiembre","10_Octubre","11_Noviembre","12_Diciembre"];
  var mes = mesNombres[fecha.getMonth()];

  var folderAnio = obtenerOCrearCarpeta(rootFolder, anio);
  var folderMes = obtenerOCrearCarpeta(folderAnio, mes);
  var folderInsp = obtenerOCrearCarpeta(folderMes, datos.id_inspeccion);

  var base64Data = datos.contenido_base64.replace(/^data:image\/(jpeg|png);base64,/, "");
  var decoded = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(decoded, "image/jpeg", (datos.id_foto || Utilities.getUuid()) + ".jpg");

  var archivo = folderInsp.createFile(blob);
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var fileUrl = archivo.getUrl();

  // Actualizar in-place columna urls_fotos (excepción controlada al append-only)
  actualizarUrlFotoEnHoja(datos.id_inspeccion, fileUrl);

  return {
    ok: true,
    mensaje: "Foto subida correctamente a Google Drive.",
    datos: {
      id_foto: datos.id_foto,
      url_drive: fileUrl
    }
  };
}

function actualizarUrlFotoEnHoja(idInspeccion, nuevaUrl) {
  var sheet = getSheet("INSPECCIONES");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === idInspeccion) {
      var actual = rows[i][95] ? String(rows[i][95]) : "";
      var updated = actual ? (actual + ";" + nuevaUrl) : nuevaUrl;
      sheet.getRange(i + 1, 96).setValue(updated);
      sheet.getRange(i + 1, 18).setValue(new Date().toISOString());
      break;
    }
  }
}

// 5. MARCAR ATANCHA (IN-PLACE)
function marcarAtancha(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;

  if (!datos || !datos.id_inspeccion) return { ok: false, error: "PARAMETROS_INVALIDOS" };

  var sheet = getSheet("INSPECCIONES");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === datos.id_inspeccion) {
      sheet.getRange(i + 1, 13).setValue("SI");
      sheet.getRange(i + 1, 14).setValue(new Date().toISOString());
      sheet.getRange(i + 1, 15).setValue(datos.usuario_carga_atancha || auth.datos.usuario.correo);
      return { ok: true, mensaje: "Inspección marcada como cargada en ATANCHA." };
    }
  }
  return { ok: false, error: "NO_ENCONTRADA", mensaje: "No se encontró la inspección para marcar ATANCHA." };
}

// 6. MARCAR CSV GENERADO (IN-PLACE)
function marcarCsvGenerado(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;

  if (!datos || !datos.id_inspeccion) return { ok: false, error: "PARAMETROS_INVALIDOS" };

  var sheet = getSheet("INSPECCIONES");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === datos.id_inspeccion) {
      sheet.getRange(i + 1, 16).setValue("SI");
      sheet.getRange(i + 1, 17).setValue(new Date().toISOString());
      return { ok: true, mensaje: "Inspección marcada como CSV generado." };
    }
  }
  return { ok: false, error: "NO_ENCONTRADA" };
}

// 7. OBTENER CATÁLOGOS
function obtenerCatalogos() {
  var sheet = getSheet("CATALOGOS");
  var rows = sheet.getDataRange().getValues();
  var catalogos = {};
  for (var i = 1; i < rows.length; i++) {
    var clave = rows[i][0];
    try {
      catalogos[clave] = JSON.parse(rows[i][1]);
    } catch (e) {
      catalogos[clave] = rows[i][1];
    }
  }
  return { ok: true, datos: catalogos };
}

// 8. LISTAR INSPECCIONES (Filtrado estricto por rol y estados autorizados)
function listarInspecciones(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;

  var usuario = auth.datos.usuario;
  var sheet = getSheet("INSPECCIONES");
  var rows = sheet.getDataRange().getValues();
  var result = [];

  var estadosPermitidos = null; // null = alcance nacional (institucional / clave_maestra)
  if (usuario.rol === "tecnico") {
    estadosPermitidos = (usuario.estados_autorizados_manual || []).slice();
    var correoTec = String(usuario.correo || "").toLowerCase();
    for (var k = 1; k < rows.length; k++) {
      if (String(rows[k][5] || "").toLowerCase() === correoTec && rows[k][8] && estadosPermitidos.indexOf(rows[k][8]) === -1) {
        estadosPermitidos.push(rows[k][8]);
      }
    }
  }

  for (var i = 1; i < rows.length; i++) {
    if (estadosPermitidos !== null && estadosPermitidos.indexOf(rows[i][8]) === -1) continue;
    result.push({
      id_inspeccion: rows[i][0],
      timestamp_inspeccion: rows[i][9],
      nombre_fichado: rows[i][21],
      cedula_rif: rows[i][25],
      estado: rows[i][8],
      municipio: rows[i][30],
      correo_creador: rows[i][5],
      estado_sync: "sincronizada",
      estado_atancha: rows[i][12],
      csv_generado: rows[i][15],
      es_correccion_no_oficial: rows[i][4]
    });
  }

  return { ok: true, datos: { total: result.length, registros: result } };
}

// Utilidades internas
function obtenerOCrearCarpeta(parent, nombre) {
  var iter = parent.getFoldersByName(nombre);
  if (iter.hasNext()) return iter.next();
  return parent.createFolder(nombre);
}

function bytesToHex(bytes) {
  return bytes.map(function(b) {
    var n = (b < 0 ? b + 256 : b).toString(16);
    return n.length === 1 ? "0" + n : n;
  }).join("");
}

function inicializarCabeceras(sheet, nombre) {
  if (nombre === "INSPECCIONES") {
    var cabeceras = [
      "id_inspeccion", "id_inspeccion_original", "numero_correccion", "es_correccion", "es_correccion_no_oficial",
      "correo_creador", "correo_editor", "motivo_correccion", "estado", "timestamp_inspeccion", "fecha_correccion",
      "version_app", "estado_atancha", "fecha_carga_atancha", "usuario_carga_atancha", "csv_generado", "fecha_csv",
      "timestamp_ultima_actualizacion_fotos", "seccion1_naturaleza", "seccion1_tipo_sujeto", "seccion1_tipo_sujeto_otro",
      "seccion1_nombre_apellidos", "seccion1_fecha_nacimiento", "seccion1_edad", "seccion1_genero", "seccion1_cedula_rif",
      "seccion1_telefonos", "seccion1_correo", "seccion1_direccion", "seccion1_estado", "seccion1_municipio",
      "seccion1_parroquia", "seccion1_sector", "seccion1_comuna", "seccion1_consejo_comunal", "seccion1_consejo_campesino",
      "seccion1_tiempo_ocupacion_anios", "seccion1_tiempo_ocupacion_meses", "seccion1_superficie_predio_ha", "seccion1_superficie_origen",
      "seccion1_red_nombre", "seccion1_red_tipo", "seccion2_nombre_predio", "seccion2_lindero_norte", "seccion2_lindero_sur",
      "seccion2_lindero_este", "seccion2_lindero_oeste", "seccion3_organizacion_social", "seccion3_organizacion_social_otro",
      "seccion3_tipo_tenencia", "seccion3_tipo_tenencia_otro", "seccion3_fortalezas", "seccion3_fortalezas_otro",
      "seccion3_potencialidades", "seccion4_infraestructuras", "seccion4_riegos", "seccion4_maquinaria", "seccion5_relieve",
      "seccion5_pendiente", "seccion5_vialidad", "seccion5_cuerpos_agua", "seccion5_vegetacion", "seccion5_clase_suelo",
      "seccion6_tecnica", "seccion6_sistema", "seccion6_rubros_vegetales", "seccion6_produccion_animal", "seccion7_vision_5anios",
      "seccion7_rubro_principal", "seccion7_animal_incorporar", "seccion7_desea_transformar", "seccion7_descripcion_transformacion",
      "seccion7_modalidad_trabajo", "seccion7_modalidad_otro", "seccion7_empleos_esperados", "seccion7_limitaciones",
      "seccion7_superficie_con_produccion_ha", "seccion7_superficie_con_produccion_pct", "seccion7_superficie_sin_produccion_ha",
      "seccion7_superficie_sin_produccion_pct", "seccion7_superficie_subtotal_ha", "seccion7_superficie_subtotal_pct",
      "seccion7_superficie_no_aprovechable_ha", "seccion7_superficie_no_aprovechable_pct", "seccion7_superficie_reserva_ha",
      "seccion7_superficie_reserva_pct", "seccion7_superficie_total_ha", "seccion7_superficie_total_pct", "seccion8_lotes_cantidad",
      "seccion8_geometria_geojson", "seccion8_utm_zona_principal", "seccion8_utm_centro_este", "seccion8_utm_centro_norte",
      "csv_coordenadas_contenido", "nombre_archivo_csv", "urls_fotos", "seccion9_observaciones", "timestamp_servidor_recepcion",
      "ip_origen", "user_agent", "seccion1_altura_promedio_msnm"
    ];
    sheet.appendRow(cabeceras);
  } else if (nombre === "SEGURIDAD") {
    sheet.appendRow([
      "id_usuario", "correo", "hash_clave", "salt", "clave_recuperacion_cifrada",
      "nombre", "cedula", "rol", "fecha_registro", "activo",
      "pin_hash", "pin_salt", "intentos_pin_fallidos", "bloqueo_pin_hasta",
      "estados_autorizados_manual", "token_actual", "token_expiracion",
      "fecha_ultimo_login", "fecha_ultima_actividad"
    ]);
  } else if (nombre === "CATALOGOS") {
    sheet.appendRow(["clave", "json", "fecha_actualizacion", "hash", "version"]);
  }
}

// 9. VALIDACIÓN Y VERIFICACIÓN DE TOKEN
function validarToken(token) {
  if (!token) {
    return { ok: false, error: "TOKEN_INVALIDO", mensaje: "Token no proporcionado." };
  }
  var sheet = getSheet("SEGURIDAD");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][15] === token) {
      if (rows[i][9] === "NO") {
        return { ok: false, error: "USUARIO_INACTIVO", mensaje: "Usuario desactivado." };
      }
      var exp = rows[i][16] ? new Date(rows[i][16]) : null;
      if (exp && exp < new Date()) {
        return { ok: false, error: "TOKEN_EXPIRADO", mensaje: "Sesión expirada. Vuelva a iniciar sesión." };
      }
      sheet.getRange(i + 1, 19).setValue(new Date().toISOString());
      return {
        ok: true,
        datos: {
          usuario: {
            correo: rows[i][1],
            nombre: rows[i][5],
            cedula: rows[i][6],
            rol: rows[i][7],
            estados_autorizados_manual: rows[i][14]
              ? String(rows[i][14]).split(",").map(function(s) { return s.trim(); }).filter(Boolean)
              : []
          }
        }
      };
    }
  }
  return { ok: false, error: "TOKEN_INVALIDO", mensaje: "Token no encontrado." };
}

function verificarToken(token) {
  return validarToken(token);
}

// 10. REGISTRAR USUARIO
function registrarUsuario(datos, token) {
  if (!datos || !datos.correo || !datos.clave || !datos.nombre || !datos.cedula) {
    return { ok: false, error: "DATOS_INCOMPLETOS", mensaje: "Faltan correo, clave, nombre o cédula." };
  }
  var rolSolicitado = datos.rol || "tecnico";
  // Solo clave_maestra puede crear otros roles
  var usuarioSolicitante = validarToken(token);
  if (!usuarioSolicitante.ok) {
    return { ok: false, error: "TOKEN_INVALIDO", mensaje: "Debe iniciar sesión para registrar usuarios." };
  }
  if (rolSolicitado !== "tecnico" && usuarioSolicitante.datos.usuario.rol !== "clave_maestra") {
    return { ok: false, error: "PERMISO_DENEGADO", mensaje: "Solo Clave Maestra puede crear usuarios institucionales o claves maestras." };
  }
  var sheet = getSheet("SEGURIDAD");
  var rows = sheet.getDataRange().getValues();
  var correo = datos.correo.trim().toLowerCase();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]).toLowerCase() === correo) {
      return { ok: false, error: "CORREO_YA_REGISTRADO", mensaje: "El correo ya existe." };
    }
  }
  var salt = Utilities.getUuid();
  var hash = bytesToHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, datos.clave + salt));
  var tokenNuevo = Utilities.getUuid();
  var exp = new Date(Date.now() + CONFIG_BACKEND.SESSION_DIAS * 24 * 60 * 60 * 1000).toISOString();
  var ahora = new Date().toISOString();

  sheet.appendRow([
    Utilities.getUuid(),            // id_usuario
    correo,                         // correo
    hash,                           // hash_clave
    salt,                           // salt
    "",                             // clave_recuperacion_cifrada
    datos.nombre,                   // nombre
    datos.cedula,                   // cedula
    rolSolicitado,                  // rol
    ahora,                          // fecha_registro
    "SI",                           // activo
    "",                             // pin_hash
    "",                             // pin_salt
    0,                              // intentos_pin_fallidos
    "",                             // bloqueo_pin_hasta
    (datos.estados_autorizados_manual || []).join(","), // estados_autorizados_manual
    tokenNuevo,                     // token_actual
    exp,                            // token_expiracion
    ahora,                          // fecha_ultimo_login
    ahora                           // fecha_ultima_actividad
  ]);
  return { ok: true, mensaje: "Usuario registrado correctamente." };
}

// 11. OBTENER INSPECCIÓN INDIVIDUAL
function obtenerInspeccion(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;
  if (!datos || !datos.id_inspeccion) {
    return { ok: false, error: "PARAMETROS_INVALIDOS" };
  }
  var sheet = getSheet("INSPECCIONES");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === datos.id_inspeccion) {
      var obj = {};
      var headers = rows[0];
      for (var j = 0; j < headers.length; j++) {
        obj[headers[j]] = rows[i][j];
      }
      if (auth.datos.usuario.rol === "tecnico" &&
          String(obj.correo_creador || "").toLowerCase() !== String(auth.datos.usuario.correo || "").toLowerCase()) {
        var estadosManual = auth.datos.usuario.estados_autorizados_manual || [];
        var tienePermisoEstado = estadosManual.indexOf(obj.estado) !== -1;
        if (!tienePermisoEstado) {
          for (var k = 1; k < rows.length; k++) {
            if (String(rows[k][5] || "").toLowerCase() === String(auth.datos.usuario.correo || "").toLowerCase() &&
                rows[k][8] === obj.estado) {
              tienePermisoEstado = true;
              break;
            }
          }
        }
        if (!tienePermisoEstado) {
          return { ok: false, error: "PERMISO_DENEGADO", mensaje: "Sin permiso para ver esta inspección." };
        }
      }
      return { ok: true, datos: { inspeccion: obj } };
    }
  }
  return { ok: false, error: "NO_ENCONTRADA" };
}

// 12. ACTUALIZAR CATÁLOGO (Solo Clave Maestra)
function actualizarCatalogo(datos, token) {
  var auth = validarToken(token);
  if (!auth.ok) return auth;
  if (auth.datos.usuario.rol !== "clave_maestra") {
    return { ok: false, error: "PERMISO_DENEGADO", mensaje: "Solo Clave Maestra puede actualizar catálogos." };
  }
  if (!datos || !datos.clave || datos.json === undefined) {
    return { ok: false, error: "PARAMETROS_INVALIDOS" };
  }
  var sheet = getSheet("CATALOGOS");
  var rows = sheet.getDataRange().getValues();
  var jsonStr = JSON.stringify(datos.json);
  var hash = bytesToHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jsonStr));
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === datos.clave) {
      sheet.getRange(i + 1, 2).setValue(jsonStr);
      sheet.getRange(i + 1, 3).setValue(new Date().toISOString());
      sheet.getRange(i + 1, 4).setValue(hash);
      sheet.getRange(i + 1, 5).setValue((Number(rows[i][4]) || 0) + 1);
      return { ok: true, mensaje: "Catálogo actualizado." };
    }
  }
  sheet.appendRow([datos.clave, jsonStr, new Date().toISOString(), hash, 1]);
  return { ok: true, mensaje: "Catálogo creado." };
}

// Utilidad de inicialización manual desde el editor de Google Apps Script
function inicializarTodasLasHojas() {
  getSheet("INSPECCIONES");
  getSheet("SEGURIDAD");
  getSheet("CATALOGOS");
}

// Utilidad para crear el primer usuario clave_maestra desde el editor de Apps Script (solo si SEGURIDAD está vacía)
function crearClaveMaestraInicial(correo, clave, nombre, cedula) {
  if (!correo || !clave || !nombre || !cedula) {
    throw new Error("Debe indicar correo, clave, nombre y cédula.");
  }
  var sheet = getSheet("SEGURIDAD");
  var rows = sheet.getDataRange().getValues();
  var correoNorm = String(correo).trim().toLowerCase();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][1]).toLowerCase() === correoNorm) {
      throw new Error("El usuario ya existe en SEGURIDAD.");
    }
  }
  var salt = Utilities.getUuid();
  var hash = bytesToHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, clave + salt));
  var ahora = new Date().toISOString();
  sheet.appendRow([
    Utilities.getUuid(), correoNorm, hash, salt, "",
    nombre, cedula, "clave_maestra", ahora, "SI",
    "", "", 0, "", "", "", "", "", ahora
  ]);
}

