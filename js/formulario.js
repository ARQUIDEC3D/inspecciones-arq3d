// formulario.js — Manejador integral de las secciones de la Ficha SPAP, pestañas optimizadas, autoguardado silencioso y cálculo bidireccional

window.FORMULARIO = {
  datos: null,
  modoEdicion: false,
  seccionActiva: 1, // 1: Productor, 2: Linderos y Org, 3: Equipos y Suelo, 4: Producción, 5: Sueños y Superficie, 6: Mapa, 7: Observaciones
  temporizadorAutoguardado: null,
  temporizadorPestanas: null,
  seccionVisitada: { 1: true, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false },
  pestanasIntentadasConError: {},

  crearEstructuraVacia() {
    return {
      id_inspeccion: window.UTILS ? window.UTILS.uuidv4() : String(Date.now()),
      id_inspeccion_original: null,
      numero_correccion: 0,
      es_correccion: "NO",
      es_correccion_no_oficial: "NO",
      es_borrador: true,
      correo_creador: window.AUTH?.usuarioActual?.correo || "tecnico@arq3d.com",
      correo_editor: window.AUTH?.usuarioActual?.correo || "tecnico@arq3d.com",
      motivo_correccion: "",
      timestamp_inspeccion: new Date().toISOString(),
      fecha_correccion: new Date().toISOString(),
      estado: "",
      estado_sync: "borrador",
      estado_atancha: "NO",
      csv_generado: "NO",

      // Sección 1: Datos personales (sin valores prellenados)
      seccion1: {
        naturaleza: "",
        tipo_sujeto: "",
        tipo_sujeto_otro: "",
        nombre_apellidos: "",
        fecha_nacimiento: "",
        edad: "",
        genero: "",
        cedula_rif: "",
        telefonos: "",
        correo: "",
        direccion: "",
        estado: "",
        municipio: "",
        parroquia: "",
        sector: "",
        comuna: "",
        consejo_comunal: "",
        consejo_campesino: "",
        tiempo_ocupacion_anios: "",
        tiempo_ocupacion_meses: "",
        superficie_predio_ha: "",
        altura_promedio_msnm: "",
        superficie_origen: "CALCULADA_MAPA",
        red_nombre: "",
        red_tipo: ""
      },

      // Sección 2: Linderos
      seccion2: {
        nombre_predio: "",
        lindero_norte: "",
        lindero_sur: "",
        lindero_este: "",
        lindero_oeste: ""
      },

      // Sección 3: Organización social
      seccion3: {
        organizacion_social: [],
        organizacion_social_otro: "",
        tipo_tenencia: "",
        tipo_tenencia_otro: "",
        fortalezas: [],
        fortalezas_otro: "",
        potencialidades: []
      },

      // Sección 4: Infraestructura y equipos
      seccion4: {
        infraestructuras: [],
        riegos: [],
        maquinaria: []
      },

      // Sección 5: Condiciones físicas y ambientales
      seccion5: {
        relieve: [],
        pendiente: [],
        vialidad: [],
        cuerpos_agua: [],
        vegetacion: [],
        clase_suelo: []
      },

      // Sección 6: Producción agrícola y animal
      seccion6: {
        tecnica: [],
        sistema: [],
        rubros_vegetales: [],
        produccion_animal: []
      },

      // Sección 7: Sueños del productor y cuadro de superficie
      seccion7: {
        vision_5anios: "",
        rubro_principal: "",
        animal_incorporar: "",
        desea_transformar: "",
        descripcion_transformacion: "",
        modalidad_trabajo: [],
        modalidad_otro: "",
        empleos_esperados: "",
        limitaciones: "",
        superficie_con_produccion_ha: 0,
        superficie_con_produccion_pct: 0,
        superficie_sin_produccion_ha: 0,
        superficie_sin_produccion_pct: 0,
        superficie_subtotal_ha: 0,
        superficie_subtotal_pct: 0,
        superficie_no_aprovechable_ha: "",
        superficie_no_aprovechable_pct: "",
        superficie_reserva_ha: 0,
        superficie_reserva_pct: 10,
        superficie_total_ha: 0,
        superficie_total_pct: 0
      },

      // Sección 8: Lotes y coordenadas
      seccion8: {
        lotes: [],
        lotes_cantidad: 0,
        utm_zona_principal: "19N",
        utm_centro_este: 0,
        utm_centro_norte: 0,
        geometria_geojson: null
      },

      // Sección 9: Observaciones
      seccion9: {
        observaciones: ""
      },

      fotos: []
    };
  },

  init(inspeccionExistente = null, opciones = {}) {
    this.detenerAutoguardado();
    this.seccionActiva = 1;
    this.pestanasIntentadasConError = {};

    if (inspeccionExistente) {
      this.modoEdicion = opciones.editar !== undefined ? !!opciones.editar : true;
      this.datos = JSON.parse(JSON.stringify(inspeccionExistente));
      if (!Array.isArray(this.datos.fotos)) this.datos.fotos = [];
      if (window.MAPA) {
        window.MAPA.lotes = JSON.parse(JSON.stringify(this.datos.seccion8?.lotes || []));
        window.MAPA.puntosEnCurso = [];
        window.MAPA.modoEdicionVertices = false;
      }
      // Al cargar una inspección existente: marcar todas las secciones como visitadas para recalcular su estado real
      this.seccionVisitada = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true };
    } else if (opciones.nueva) {
      this.modoEdicion = false;
      localStorage.removeItem("arq3d_borrador_formulario");
      this.datos = this.crearEstructuraVacia();
      this.seccionVisitada = { 1: true, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false };
      this.datos._seccionVisitada = { ...this.seccionVisitada };
      if (window.MAPA) {
        window.MAPA.lotes = [];
        window.MAPA.puntosEnCurso = [];
        window.MAPA.modoEdicionVertices = false;
      }
      if (window.CAMARA) {
        window.CAMARA.limpiarFotos();
      }
    } else {
      this.modoEdicion = false;
      const borrador = localStorage.getItem("arq3d_borrador_formulario");
      if (borrador) {
        try {
          this.datos = JSON.parse(borrador);
          if (!Array.isArray(this.datos.fotos)) this.datos.fotos = [];
        } catch (e) {
          this.datos = this.crearEstructuraVacia();
        }
      } else {
        this.datos = this.crearEstructuraVacia();
      }
      this.seccionVisitada = this.datos._seccionVisitada
        ? { ...this.datos._seccionVisitada, 1: true }
        : { 1: true, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false };
      if (window.MAPA) {
        window.MAPA.lotes = JSON.parse(JSON.stringify(this.datos.seccion8?.lotes || []));
        window.MAPA.puntosEnCurso = [];
        window.MAPA.modoEdicionVertices = false;
      }
      if (window.CAMARA && this.datos?.id_inspeccion) {
        window.CAMARA.cargarFotosDeInspeccion(this.datos.id_inspeccion);
      }
    }

    this.iniciarAutoguardado();
    this.recalcularCuadroSuperficie();
    this.render();
    this.actualizarColoresPestanias();
  },

  // 8. AUTOGUARDADO SILENCIOSO CADA 10 SEGUNDOS (Sin toasts ni avisos flotantes)
  iniciarAutoguardado() {
    this.detenerAutoguardado();
    const intervaloMs = (window.CONFIG?.AUTOSAVE_SEGUNDOS || 10) * 1000;
    this.temporizadorAutoguardado = setInterval(() => {
      this.guardarBorrador();
    }, intervaloMs);
  },

  detenerAutoguardado() {
    if (this.temporizadorAutoguardado) {
      clearInterval(this.temporizadorAutoguardado);
      this.temporizadorAutoguardado = null;
    }
  },

  guardarBorrador() {
    if (!this.datos || this.modoEdicion) return;
    try {
      localStorage.setItem("arq3d_borrador_formulario", JSON.stringify(this.datos));
    } catch (e) {
      console.warn("Autoguardado silencioso:", e);
    }
  },

  // Utilidades para campos numéricos vacíos, sin ceros adelantados y con coma/punto decimal
  esValorVacio(val) {
    return val === null || val === undefined || String(val).trim() === "";
  },

  valorInput(val) {
    return this.esValorVacio(val) ? "" : String(val);
  },

  limpiarTextoNumerico(el, permitirDecimal = true, permitirNegativo = false) {
    if (!el) return "";
    let v = String(el.value || "");

    // Permitir signo negativo únicamente al inicio (ej. altitud -100 a 6000)
    let negativo = "";
    if (permitirNegativo && v.startsWith("-")) {
      negativo = "-";
    }
    v = v.replace(/-/g, "");

    if (permitirDecimal) {
      v = v.replace(/[^0-9.,]/g, "");
      const idxSep = v.search(/[.,]/);
      if (idxSep !== -1) {
        const sep = v[idxSep];
        const entero = v.slice(0, idxSep);
        const dec = v.slice(idxSep + 1).replace(/[.,]/g, "");
        v = entero + sep + dec;
      }
      // Eliminar ceros iniciales seguidos de otro dígito (evita 01 o 10 al escribir)
      v = v.replace(/^0+(?=[0-9])/, "");
    } else {
      v = v.replace(/[^0-9]/g, "");
      v = v.replace(/^0+(?=[0-9])/, "");
    }

    const limpio = negativo + v;
    if (el.value !== limpio) {
      el.value = limpio;
    }
    return limpio;
  },

  formatearInputNumerico(el, decimales = 0) {
    if (!el) return;
    const raw = String(el.value || "").trim();
    if (!raw || raw === "-" || raw === "." || raw === ",") {
      el.value = "";
      return;
    }
    const norm = raw.replace(",", ".");
    const num = parseFloat(norm);
    if (isNaN(num)) {
      el.value = "";
      return;
    }
    el.value = decimales > 0 ? num.toFixed(decimales) : String(Math.round(num));
  },

  // Normalización de números decimales que admite comas (,) y puntos (.)
  parseDecimal(val) {
    if (val === null || val === undefined || val === "") return 0;
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    const str = String(val).trim().replace(",", ".").replace(/[^0-9.\-]/g, "");
    const n = parseFloat(str);
    return isNaN(n) ? 0 : n;
  },

  normalizarTextoBusqueda(txt) {
    return String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  },

  // 4 y 9. TABLA DINÁMICA DE RESERVA LEGAL SEGÚN LEY Y CONTROL DE SUPERFICIES
  // "Área Sin Producción" es ESTRICTAMENTE AUTOMÁTICA y BLOQUEADA (Total - Prod - NoAprov - Reserva)
  // "Área No Aprovechable" es la ÚNICA editable de forma bidireccional (Ha o %)
  recalcularCuadroSuperficie(origenCambio = null, valor = null) {
    if (!this.datos) return;
    const totalPredio = this.parseDecimal(this.datos.seccion1.superficie_predio_ha) || 0;

    // 1. Suma de producción vegetal + animal (pastos)
    let conProd = 0;
    (this.datos.seccion6.rubros_vegetales || []).forEach(r => {
      const ha = this.parseDecimal(r.existente_ha);
      conProd += ha;
      if (totalPredio > 0 && origenCambio !== "rubro_pct") {
        if (!this.esValorVacio(r.existente_ha)) {
          r.existente_pct = parseFloat(((ha / totalPredio) * 100).toFixed(2));
        } else {
          r.existente_pct = "";
        }
      }
    });
    (this.datos.seccion6.produccion_animal || []).forEach(a => {
      conProd += this.parseDecimal(a.superficie_ha);
    });
    conProd = parseFloat(conProd.toFixed(4));

    // 2. Porcentaje oficial de Reserva Legal según tabla de hectáreas:
    // - 0.0001 a 100 ha: 10%
    // - 101 a 999 ha: 15%
    // - 1000 ha o más: 20%
    let pctReserva = 10;
    if (totalPredio >= 1000) {
      pctReserva = 20;
    } else if (totalPredio > 100) {
      pctReserva = 15;
    } else {
      pctReserva = 10;
    }

    this.datos.seccion7.superficie_reserva_pct = pctReserva;
    const reservaHa = parseFloat((totalPredio * (pctReserva / 100)).toFixed(4));
    this.datos.seccion7.superficie_reserva_ha = reservaHa;

    // 3. Área No Aprovechable (ÚNICA EDITABLE BIDIRECCIONALMENTE)
    let noAprov = this.parseDecimal(this.datos.seccion7.superficie_no_aprovechable_ha);
    if (origenCambio === "no_aprovechable_ha") {
      if (this.esValorVacio(valor)) {
        noAprov = 0;
        this.datos.seccion7.superficie_no_aprovechable_ha = "";
        this.datos.seccion7.superficie_no_aprovechable_pct = "";
      } else {
        noAprov = Math.max(0, this.parseDecimal(valor));
        this.datos.seccion7.superficie_no_aprovechable_ha = noAprov;
        this.datos.seccion7.superficie_no_aprovechable_pct = totalPredio > 0 ? parseFloat(((noAprov / totalPredio) * 100).toFixed(2)) : "";
      }
    } else if (origenCambio === "no_aprovechable_pct") {
      if (this.esValorVacio(valor)) {
        noAprov = 0;
        this.datos.seccion7.superficie_no_aprovechable_pct = "";
        this.datos.seccion7.superficie_no_aprovechable_ha = "";
      } else {
        const pct = Math.max(0, this.parseDecimal(valor));
        this.datos.seccion7.superficie_no_aprovechable_pct = pct;
        noAprov = parseFloat(((pct / 100) * totalPredio).toFixed(4));
        this.datos.seccion7.superficie_no_aprovechable_ha = noAprov;
      }
    } else if (!this.esValorVacio(this.datos.seccion7.superficie_no_aprovechable_ha)) {
      this.datos.seccion7.superficie_no_aprovechable_pct = totalPredio > 0 ? parseFloat(((noAprov / totalPredio) * 100).toFixed(2)) : 0;
    }

    // 4. Área Sin Producción (Aprovechable) - ESTRICTAMENTE CÁLCULO AUTOMÁTICO BLOQUEADO
    const sinProd = Math.max(0, parseFloat((totalPredio - conProd - noAprov - reservaHa).toFixed(4)));

    this.datos.seccion7.superficie_con_produccion_ha = conProd;
    this.datos.seccion7.superficie_sin_produccion_ha = sinProd;

    const subtotal = parseFloat((conProd + sinProd).toFixed(4));
    this.datos.seccion7.superficie_subtotal_ha = subtotal;
    this.datos.seccion7.superficie_total_ha = totalPredio;

    if (totalPredio > 0) {
      this.datos.seccion7.superficie_con_produccion_pct = parseFloat(((conProd / totalPredio) * 100).toFixed(2));
      this.datos.seccion7.superficie_sin_produccion_pct = parseFloat(((sinProd / totalPredio) * 100).toFixed(2));
      this.datos.seccion7.superficie_subtotal_pct = parseFloat(((subtotal / totalPredio) * 100).toFixed(2));
      this.datos.seccion7.superficie_total_pct = 100.0;
    } else {
      this.datos.seccion7.superficie_con_produccion_pct = 0;
      this.datos.seccion7.superficie_sin_produccion_pct = 0;
      this.datos.seccion7.superficie_subtotal_pct = 0;
      if (this.esValorVacio(this.datos.seccion7.superficie_no_aprovechable_ha)) {
        this.datos.seccion7.superficie_no_aprovechable_pct = "";
      } else {
        this.datos.seccion7.superficie_no_aprovechable_pct = 0;
      }
      this.datos.seccion7.superficie_total_pct = 0;
    }
  },

  // Actualizar superficie total desde polígonos del mapa sin destruir la vista Leaflet
  actualizarSuperficieDesdeMapa(nuevaHa, nuevosLotes = []) {
    if (!this.datos) return;
    this.datos.seccion8.lotes = nuevosLotes;
    this.datos.seccion8.lotes_cantidad = nuevosLotes.length;

    if (this.datos.seccion1.superficie_origen === "MANUAL_RESPALDO") {
      const confirmar = confirm(`El mapa calculó ${nuevaHa.toFixed(4)} ha. ¿Desea reemplazar el valor manual anterior (${this.datos.seccion1.superficie_predio_ha} ha)?`);
      if (confirmar) {
        this.datos.seccion1.superficie_predio_ha = nuevaHa;
        this.datos.seccion1.superficie_origen = "CALCULADA_MAPA";
      }
    } else {
      this.datos.seccion1.superficie_predio_ha = nuevaHa;
      this.datos.seccion1.superficie_origen = "CALCULADA_MAPA";
    }

    this.recalcularCuadroSuperficie();

    // Actualización quirúrgica en el DOM sin recargar la página para evitar pantalla gris
    const inputS1Total = document.getElementById("input-s1-superficie-total");
    if (inputS1Total) inputS1Total.value = nuevaHa.toFixed(4);

    const txtLotesCount = document.getElementById("form-metric-lotes-count");
    if (txtLotesCount) txtLotesCount.textContent = `${nuevosLotes.length} lote(s) | Total Calculado: ${nuevaHa.toFixed(4)} ha`;

    const txtS8ResumenLotes = document.getElementById("s8-resumen-lotes");
    if (txtS8ResumenLotes) txtS8ResumenLotes.textContent = `Lotes trazados: ${nuevosLotes.length}`;

    this.actualizarDomSuperficieYBarra();
    this.actualizarColoresPestanias();
  },

  obtenerClasesSueloSeleccionadas() {
    const arr = this.datos?.seccion5?.clase_suelo || [];
    return arr
      .map(c => (typeof c === "string" ? c : (c && c.clase ? c.clase : "")))
      .filter(Boolean);
  },

  toggleClaseSuelo(clase, marcado) {
    if (!this.datos?.seccion5) return;
    const actuales = this.obtenerClasesSueloSeleccionadas();
    const idx = actuales.indexOf(clase);
    if (marcado && idx === -1) {
      actuales.push(clase);
    } else if (!marcado && idx !== -1) {
      actuales.splice(idx, 1);
    }
    this.datos.seccion5.clase_suelo = actuales;
    this.programarActualizacionPestanias(150);
  },

  // BUG 4: VALIDACIÓN INDEPENDIENTE DE CADA PESTAÑA (4 estados: no_visitada, incompleta, completa, error)
  validarSeccion(numeroPestana) {
    const errores = [];
    if (!this.datos) return errores;

    const s1 = this.datos.seccion1 || {};
    const s3 = this.datos.seccion3 || {};
    const s4 = this.datos.seccion4 || {};
    const s6 = this.datos.seccion6 || {};
    const s7 = this.datos.seccion7 || {};
    const s8 = this.datos.seccion8 || {};
    const s9 = this.datos.seccion9 || {};
    const totalPredio = this.parseDecimal(s1.superficie_predio_ha);

    switch (numeroPestana) {
      case 1: {
        const email = (s1.correo || "").trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          errores.push("El correo electrónico tiene formato inválido.");
        }
        const ced = (s1.cedula_rif || "").trim();
        if (ced && !/\d{5,}/.test(ced)) {
          errores.push("La cédula o RIF debe tener al menos 5 dígitos.");
        }
        if (!this.esValorVacio(s1.tiempo_ocupacion_meses)) {
          const meses = parseInt(s1.tiempo_ocupacion_meses, 10);
          if (isNaN(meses) || meses < 0 || meses > 11) {
            errores.push("Los meses de ocupación deben estar entre 0 y 11.");
          }
        }
        if (totalPredio < 0) {
          errores.push("La superficie del predio no puede ser negativa.");
        }
        if (!this.esValorVacio(s1.altura_promedio_msnm)) {
          const altStr = String(s1.altura_promedio_msnm).trim();
          const alt = parseInt(altStr, 10);
          if (!/^-?\d+$/.test(altStr) || isNaN(alt) || alt < -100 || alt > 6000) {
            errores.push("La altura promedio (m s. n. m.) debe ser un entero entre -100 y 6000.");
          }
        }
        break;
      }
      case 2: {
        if (s3.tipo_tenencia === "Otro" && (s3.tipo_tenencia_otro || "").trim().length === 1) {
          errores.push("Especifique correctamente el tipo de tenencia.");
        }
        break;
      }
      case 3: {
        (s4.infraestructuras || []).forEach(inf => {
          if (!this.esValorVacio(inf.area_m2) && this.parseDecimal(inf.area_m2) < 0) {
            errores.push("El área de infraestructura no puede ser negativa.");
          }
        });
        (s4.riegos || []).forEach(rg => {
          if (!this.esValorVacio(rg.area_ha) && this.parseDecimal(rg.area_ha) < 0) {
            errores.push("El área de riego no puede ser negativa.");
          }
        });
        break;
      }
      case 4: {
        const rubros = s6.rubros_vegetales || [];
        const animales = s6.produccion_animal || [];
        rubros.forEach(r => {
          if (this.parseDecimal(r.existente_ha) < 0 || this.parseDecimal(r.existente_pct) < 0) {
            errores.push("Superficie de rubro inválida.");
          }
        });
        animales.forEach(a => {
          if (this.parseDecimal(a.superficie_ha) < 0) {
            errores.push("Superficie animal inválida.");
          }
        });
        const sumaOcupada = (s7.superficie_con_produccion_ha || 0) + (s7.superficie_reserva_ha || 0) + this.parseDecimal(s7.superficie_no_aprovechable_ha);
        if (totalPredio > 0 && sumaOcupada > totalPredio + 0.001) {
          errores.push("La superficie productiva + reserva + no aprovechable supera el 100% del predio.");
        }
        break;
      }
      case 5: {
        const noApHa = this.parseDecimal(s7.superficie_no_aprovechable_ha);
        const noApPct = this.parseDecimal(s7.superficie_no_aprovechable_pct);
        if (noApHa < 0 || noApPct < 0 || noApPct > 100) {
          errores.push("Porcentaje o hectáreas no aprovechables fuera de rango (0–100%).");
        }
        const sumaOcupada = (s7.superficie_con_produccion_ha || 0) + (s7.superficie_reserva_ha || 0) + noApHa;
        if (totalPredio > 0 && sumaOcupada > totalPredio + 0.001) {
          errores.push("La distribución de superficies supera el 100% del predio.");
        }
        break;
      }
      case 6: {
        const lotes = s8.lotes || [];
        if (lotes.some(l => !l.vertices || l.vertices.length < 4)) {
          errores.push("Hay un lote con menos de 4 vértices.");
        }
        break;
      }
      case 7: {
        if ((s9.observaciones || "").length > 1500) {
          errores.push("Las observaciones superan el máximo de 1500 caracteres.");
        }
        break;
      }
    }

    return errores;
  },

  obtenerFaltantesSeccion(numeroPestana) {
    const faltantes = [];
    if (!this.datos) return faltantes;

    const s1 = this.datos.seccion1 || {};
    const s2 = this.datos.seccion2 || {};
    const s3 = this.datos.seccion3 || {};
    const s7 = this.datos.seccion7 || {};
    const s8 = this.datos.seccion8 || {};

    switch (numeroPestana) {
      case 1:
        if (!(s1.naturaleza || "").trim()) faltantes.push("naturaleza");
        if (!(s1.tipo_sujeto || "").trim()) faltantes.push("tipo_sujeto");
        if (!(s1.nombre_apellidos || "").trim()) faltantes.push("nombre_apellidos");
        if (!(s1.cedula_rif || "").trim()) faltantes.push("cedula_rif");
        if (s1.naturaleza !== "JURÍDICA" && !(s1.fecha_nacimiento || "").trim()) faltantes.push("fecha_nacimiento");
        if (!(s1.telefonos || "").trim()) faltantes.push("telefonos");
        if (!(s1.correo || "").trim()) faltantes.push("correo");
        if (!(s1.estado || "").trim()) faltantes.push("estado");
        if (!(s1.municipio || "").trim()) faltantes.push("municipio");
        if (!(s1.parroquia || "").trim()) faltantes.push("parroquia");
        if (!(s1.sector || "").trim()) faltantes.push("sector");
        if (!(s1.direccion || "").trim()) faltantes.push("direccion");
        break;
      case 2:
        if (!(s2.nombre_predio || "").trim()) faltantes.push("nombre_predio");
        if (!(s2.lindero_norte || "").trim()) faltantes.push("lindero_norte");
        if (!(s2.lindero_sur || "").trim()) faltantes.push("lindero_sur");
        if (!(s3.tipo_tenencia || "").trim()) faltantes.push("tipo_tenencia");
        if (s3.tipo_tenencia === "Otro" && !(s3.tipo_tenencia_otro || "").trim()) faltantes.push("tipo_tenencia_otro");
        break;
      case 3:
        if (this.obtenerClasesSueloSeleccionadas().length === 0) faltantes.push("clase_suelo");
        break;
      case 4:
        // Producción puede quedar vacía si es predio nuevo sin cultivo; siempre válida si no hay errores de suma
        break;
      case 5:
        // Regla especial Sección 7 (Tab 5): requiere visión Y al menos 1 lote trazado en el mapa
        if (!(s7.vision_5anios || "").trim()) faltantes.push("vision_5anios");
        if (!s8.lotes || s8.lotes.length === 0) faltantes.push("poligono_mapa");
        break;
      case 6:
        if (!s8.lotes || s8.lotes.length === 0 || this.parseDecimal(s1.superficie_predio_ha) <= 0) {
          faltantes.push("lotes");
        }
        break;
      case 7:
        // Observaciones generales es opcional
        break;
    }
    return faltantes;
  },

  calcularEstadoSeccion(numeroSeccion) {
    if (!this.seccionVisitada[numeroSeccion]) {
      return "no_visitada"; // Gris
    }
    const errores = this.validarSeccion(numeroSeccion);
    if (errores.length > 0) {
      return "error"; // Rojo
    }
    const faltantes = this.obtenerFaltantesSeccion(numeroSeccion);
    if (faltantes.length > 0) {
      return "incompleta"; // Amarillo
    }
    return "completa"; // Verde
  },

  evaluarEstadoPestana(tabId) {
    return this.calcularEstadoSeccion(tabId) === "completa";
  },

  programarActualizacionPestanias(delayMs = 500) {
    if (this.temporizadorPestanas) clearTimeout(this.temporizadorPestanas);
    this.temporizadorPestanas = setTimeout(() => {
      this.actualizarColoresPestanias();
    }, delayMs);
  },

  // Validación transversal antes de finalizar inspección
  validarFormularioCompleto() {
    this.seccionVisitada = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true };
    this.actualizarColoresPestanias();

    for (let tab = 1; tab <= 7; tab++) {
      const errs = this.validarSeccion(tab);
      if (errs.length > 0) {
        return { ok: false, seccion: tab, mensaje: errs[0] };
      }
    }

    const s1 = this.datos.seccion1;
    if (!(s1.naturaleza || "").trim() || !(s1.tipo_sujeto || "").trim() || !(s1.nombre_apellidos || "").trim() || !(s1.cedula_rif || "").trim() || !s1.estado || !s1.municipio || !s1.parroquia) {
      return { ok: false, seccion: 1, mensaje: "Complete los datos personales obligatorios en la pestaña 📄 Productor." };
    }

    const s2 = this.datos.seccion2;
    const s3 = this.datos.seccion3;
    if (!(s2.nombre_predio || "").trim() || !(s2.lindero_norte || "").trim() || !(s2.lindero_sur || "").trim() || !(s3.tipo_tenencia || "").trim()) {
      return { ok: false, seccion: 2, mensaje: "Complete el nombre del predio, linderos y tenencia obligatorios en la pestaña 🗺️ Linderos." };
    }

    if (this.obtenerClasesSueloSeleccionadas().length === 0) {
      return { ok: false, seccion: 3, mensaje: "Debe seleccionar al menos una clase de suelo (LTDA) en la pestaña ⚙️ Equipos y Suelo." };
    }

    if (this.parseDecimal(s1.superficie_predio_ha) <= 0 || !this.datos.seccion8.lotes?.length) {
      return { ok: false, seccion: 6, mensaje: "Debe trazar al menos un lote en el mapa (📍 Mapa de Campo) para calcular la superficie oficial." };
    }

    return { ok: true };
  },

  cambiarSeccion(num) {
    // AJUSTE 1: Cerrar el teclado antes de cambiar de pestaña
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    this.seccionVisitada[this.seccionActiva] = true;
    this.seccionVisitada[num] = true;
    if (this.datos) {
      this.datos._seccionVisitada = { ...this.seccionVisitada };
    }
    this.seccionActiva = num;

    const fab = document.getElementById("fab-camera-global");
    if (fab) {
      fab.classList.toggle("on-map-tab", num === 6);
    }

    const panel1 = document.getElementById("pestana-1");
    if (panel1) {
      for (let i = 1; i <= 7; i++) {
        const p = document.getElementById(`pestana-${i}`);
        if (p) p.style.display = i === num ? "block" : "none";
      }

      this.actualizarColoresPestanias();

      const btnActivo = document.querySelector(`.form-tab-btn[data-tab="${num}"]`);
      if (btnActivo) {
        btnActivo.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }

      const cont = document.getElementById("formulario-contenedor");
      if (cont) cont.scrollTo({ top: 0, behavior: "smooth" });
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (num === 6 && window.MAPA) {
        setTimeout(() => {
          window.MAPA.initEnContenedor("mapa-formulario");
          window.MAPA.refrescarMapa();
        }, 120);
      }
    } else {
      this.render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  },

  // 8. CÁLCULO DE EDAD AUTOMÁTICO Y BLOQUEADO
  setFechaNacimiento(val) {
    this.datos.seccion1.fecha_nacimiento = val;
    if (val) {
      const hoy = new Date();
      const cumple = new Date(val);
      let edad = hoy.getFullYear() - cumple.getFullYear();
      const m = hoy.getMonth() - cumple.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < cumple.getDate())) {
        edad--;
      }
      this.datos.seccion1.edad = Math.max(0, edad);
    } else {
      this.datos.seccion1.edad = "";
    }
    const elEdad = document.getElementById("input-edad-calculada");
    if (elEdad) elEdad.value = this.datos.seccion1.edad;
  },

  // CAMBIOS BIDIRECCIONALES EN RUBROS VEGETALES (Sin pérdida de foco y soporte de comas decimales)
  onInputRubroHa(idx, inputEl) {
    const limpio = this.limpiarTextoNumerico(inputEl, true, false);
    const totalPredio = this.parseDecimal(this.datos.seccion1.superficie_predio_ha) || 0;
    const item = this.datos.seccion6.rubros_vegetales[idx];
    if (!item) return;

    if (this.esValorVacio(limpio)) {
      item.existente_ha = "";
      item.existente_pct = "";
    } else {
      const ha = this.parseDecimal(limpio);
      item.existente_ha = ha;
      const pct = totalPredio > 0 ? parseFloat(((ha / totalPredio) * 100).toFixed(2)) : "";
      item.existente_pct = pct;
    }

    const elPct = document.getElementById(`rubro-pct-${idx}`);
    if (elPct && document.activeElement !== elPct) {
      elPct.value = this.valorInput(item.existente_pct);
    }

    this.recalcularCuadroSuperficie("rubro_ha");
    this.actualizarDomSuperficieYBarra();
  },

  onInputRubroPct(idx, inputEl) {
    const limpio = this.limpiarTextoNumerico(inputEl, true, false);
    const totalPredio = this.parseDecimal(this.datos.seccion1.superficie_predio_ha) || 0;
    const item = this.datos.seccion6.rubros_vegetales[idx];
    if (!item) return;

    if (this.esValorVacio(limpio)) {
      item.existente_pct = "";
      item.existente_ha = "";
    } else {
      const pct = this.parseDecimal(limpio);
      item.existente_pct = pct;
      const ha = parseFloat(((pct / 100) * totalPredio).toFixed(4));
      item.existente_ha = ha;
    }

    const elHa = document.getElementById(`rubro-ha-${idx}`);
    if (elHa && document.activeElement !== elHa) {
      elHa.value = this.valorInput(item.existente_ha);
    }

    this.recalcularCuadroSuperficie("rubro_pct");
    this.actualizarDomSuperficieYBarra();
  },

  onInputAnimalHa(idx, inputEl) {
    const limpio = this.limpiarTextoNumerico(inputEl, true, false);
    const item = this.datos.seccion6.produccion_animal[idx];
    if (!item) return;
    item.superficie_ha = this.esValorVacio(limpio) ? "" : this.parseDecimal(limpio);
    this.recalcularCuadroSuperficie();
    this.actualizarDomSuperficieYBarra();
  },

  onInputNoAprovechableHa(inputEl) {
    const limpio = this.limpiarTextoNumerico(inputEl, true, false);
    this.recalcularCuadroSuperficie("no_aprovechable_ha", limpio);
    const elPct = document.getElementById("input-s7-noaprov-pct");
    if (elPct && document.activeElement !== elPct) {
      elPct.value = this.valorInput(this.datos.seccion7.superficie_no_aprovechable_pct);
    }
    this.actualizarDomSuperficieYBarra();
  },

  onInputNoAprovechablePct(inputEl) {
    const limpio = this.limpiarTextoNumerico(inputEl, true, false);
    this.recalcularCuadroSuperficie("no_aprovechable_pct", limpio);
    const elHa = document.getElementById("input-s7-noaprov-ha");
    if (elHa && document.activeElement !== elHa) {
      elHa.value = this.valorInput(this.datos.seccion7.superficie_no_aprovechable_ha);
    }
    this.actualizarDomSuperficieYBarra();
  },

  cambiarTipoTenencia(val) {
    this.datos.seccion3.tipo_tenencia = val;
    const divOtro = document.getElementById("campo-tenencia-otro");
    if (divOtro) {
      divOtro.style.display = val === "Otro" ? "block" : "none";
    }
  },

  actualizarDomSuperficieYBarra() {
    if (!this.datos) return;
    const s7 = this.datos.seccion7;
    const totalPredio = this.parseDecimal(this.datos.seccion1.superficie_predio_ha) || 0;

    const headerBadge = document.getElementById("header-total-predio-badge");
    if (headerBadge) {
      headerBadge.className = `badge ${totalPredio > 0 ? 'badge-green' : 'badge-yellow'}`;
      headerBadge.textContent = `Total Predio: ${totalPredio.toFixed(4)} ha`;
    }

    const segProd = document.querySelector(".distribution-segment-prod");
    if (segProd) segProd.style.width = `${Math.min(100, s7.superficie_con_produccion_pct || 0)}%`;
    const segRes = document.querySelector(".distribution-segment-res");
    if (segRes) segRes.style.width = `${Math.min(100, s7.superficie_reserva_pct || 10)}%`;
    const segNoap = document.querySelector(".distribution-segment-noap");
    if (segNoap) segNoap.style.width = `${Math.min(100, this.parseDecimal(s7.superficie_no_aprovechable_pct))}%`;
    const segFree = document.querySelector(".distribution-segment-free");
    if (segFree) {
      const libre = Math.max(0, Math.min(100, 100 - (s7.superficie_con_produccion_pct||0) - (s7.superficie_reserva_pct||10) - this.parseDecimal(s7.superficie_no_aprovechable_pct)));
      segFree.style.width = `${libre}%`;
    }

    const legProd = document.getElementById("dist-legend-prod");
    if (legProd) legProd.textContent = `Verde: Productivo (${(s7.superficie_con_produccion_pct||0).toFixed(1)}% / ${(s7.superficie_con_produccion_ha||0).toFixed(4)} ha)`;
    const legRes = document.getElementById("dist-legend-res");
    if (legRes) legRes.textContent = `Azul: Reserva (${(s7.superficie_reserva_pct||10).toFixed(1)}% / ${(s7.superficie_reserva_ha||0).toFixed(4)} ha)`;
    const legNoap = document.getElementById("dist-legend-noap");
    if (legNoap) legNoap.textContent = `Negro: No Aprov. (${this.parseDecimal(s7.superficie_no_aprovechable_pct).toFixed(1)}% / ${this.parseDecimal(s7.superficie_no_aprovechable_ha).toFixed(4)} ha)`;
    const legFree = document.getElementById("dist-legend-free");
    if (legFree) legFree.textContent = `Rojo: Restante / Libre (${(s7.superficie_sin_produccion_pct||0).toFixed(1)}% / ${(s7.superficie_sin_produccion_ha||0).toFixed(4)} ha)`;

    const tConProdHa = document.getElementById("tabla-s7-conprod-ha");
    if (tConProdHa) tConProdHa.textContent = (s7.superficie_con_produccion_ha || 0).toFixed(4);
    const tConProdPct = document.getElementById("tabla-s7-conprod-pct");
    if (tConProdPct) tConProdPct.textContent = `${(s7.superficie_con_produccion_pct || 0).toFixed(2)} %`;

    const tSinProdHa = document.getElementById("tabla-s7-sinprod-ha");
    if (tSinProdHa) tSinProdHa.textContent = (s7.superficie_sin_produccion_ha || 0).toFixed(4);
    const tSinProdPct = document.getElementById("tabla-s7-sinprod-pct");
    if (tSinProdPct) tSinProdPct.textContent = `${(s7.superficie_sin_produccion_pct || 0).toFixed(2)} %`;

    const tSubtotalHa = document.getElementById("tabla-s7-subtotal-ha");
    if (tSubtotalHa) tSubtotalHa.textContent = (s7.superficie_subtotal_ha || 0).toFixed(4);
    const tSubtotalPct = document.getElementById("tabla-s7-subtotal-pct");
    if (tSubtotalPct) tSubtotalPct.textContent = `${(s7.superficie_subtotal_pct || 0).toFixed(2)} %`;

    const inpNoapHa = document.getElementById("input-s7-noaprov-ha");
    if (inpNoapHa && document.activeElement !== inpNoapHa) {
      inpNoapHa.value = this.valorInput(s7.superficie_no_aprovechable_ha);
    }
    const inpNoapPct = document.getElementById("input-s7-noaprov-pct");
    if (inpNoapPct && document.activeElement !== inpNoapPct) {
      inpNoapPct.value = this.valorInput(s7.superficie_no_aprovechable_pct);
    }

    const tReservaHa = document.getElementById("tabla-s7-reserva-ha");
    if (tReservaHa) tReservaHa.textContent = (s7.superficie_reserva_ha || 0).toFixed(4);
    const tReservaPct = document.getElementById("tabla-s7-reserva-pct");
    if (tReservaPct) tReservaPct.textContent = `${(s7.superficie_reserva_pct || 10).toFixed(2)} %`;
    const tReservaLabel = document.getElementById("tabla-s7-reserva-label");
    if (tReservaLabel) tReservaLabel.textContent = `Reserva según ley (${s7.superficie_reserva_pct || 10}%)`;

    const tTotalHa = document.getElementById("tabla-s7-total-ha");
    if (tTotalHa) tTotalHa.textContent = totalPredio.toFixed(4);

    this.actualizarColoresPestanias();
  },

  actualizarEstadosBotonesPestanas() {
    this.actualizarColoresPestanias();
  },

  actualizarColoresPestanias() {
    const pestanias = document.querySelectorAll(".form-tab-btn[data-tab]");
    const iconosEstado = {
      no_visitada: "⚪",
      incompleta: "🟡",
      completa: "✅",
      error: "🔴"
    };

    pestanias.forEach((pestania) => {
      const numeroSeccion = parseInt(pestania.dataset.tab, 10);
      const estado = this.calcularEstadoSeccion(numeroSeccion);
      const esActiva = this.seccionActiva === numeroSeccion;

      pestania.classList.remove(
        "pestania-no_visitada",
        "pestania-incompleta",
        "pestania-completa",
        "pestania-error",
        "tab-active"
      );

      pestania.classList.add(`pestania-${estado}`);
      if (esActiva) pestania.classList.add("tab-active");

      const icono = pestania.querySelector(".icono-estado");
      if (icono) {
        icono.textContent = iconosEstado[estado] || "⚪";
      }

      // Tooltip informativo (incluyendo regla especial de Sección 7 / Tab 5)
      const errores = this.validarSeccion(numeroSeccion);
      if (errores.length > 0) {
        pestania.title = errores[0];
      } else if (numeroSeccion === 5 && !(this.datos?.seccion8?.lotes?.length > 0)) {
        pestania.title = "Debe trazar el polígono en el mapa para completar esta sección.";
      } else if (estado === "incompleta") {
        pestania.title = "Sección con campos obligatorios pendientes.";
      } else if (estado === "completa") {
        pestania.title = "Sección completa y válida.";
      } else {
        pestania.title = "Sección aún no visitada.";
      }
    });
  },

  // AJUSTE 1: Control de viewport/teclado (100dvh, VisualViewport, auto-scroll y enterkeyhint)
  initViewportTeclado() {
    if (this._viewportBound) return;
    this._viewportBound = true;

    let bar = document.getElementById("keyboard-nav-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "keyboard-nav-bar";
      bar.className = "keyboard-nav-bar no-print";
      bar.innerHTML = `
        <button type="button" class="btn btn-sm btn-secondary" onmousedown="event.preventDefault()" onclick="window.FORMULARIO.finalizarEdicionTeclado()">✓ Listo</button>
        <span style="font-size: 0.78rem; color: var(--text-secondary); font-weight: 600;">Edición de campo</span>
        <button type="button" class="btn btn-sm btn-primary" onmousedown="event.preventDefault()" onclick="window.FORMULARIO.enfocarSiguienteCampoTeclado()">Siguiente ➔</button>
      `;
      document.body.appendChild(bar);
    }

    const actualizarEstadoTeclado = () => {
      const vv = window.visualViewport;
      const alturaTeclado = vv ? Math.max(0, window.innerHeight - vv.height) : 0;
      const enFormulario = window.APP?.pantallaActual === "nueva_inspeccion";
      const abierto = enFormulario && alturaTeclado > 150;

      document.body.classList.toggle("keyboard-open", abierto);

      const kbBar = document.getElementById("keyboard-nav-bar");
      if (kbBar) {
        if (abierto && vv) {
          const offsetBottom = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
          kbBar.style.bottom = `${offsetBottom}px`;
        } else {
          kbBar.style.bottom = "0px";
        }
      }

      const cont = document.getElementById("formulario-contenedor");
      if (cont) {
        cont.style.paddingBottom = abierto ? `${alturaTeclado + 84}px` : "90px";
      }
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", actualizarEstadoTeclado);
      window.visualViewport.addEventListener("scroll", actualizarEstadoTeclado);
    }
    window.addEventListener("resize", actualizarEstadoTeclado);
  },

  obtenerCamposEnfocablesSeccion() {
    const panel = document.getElementById(`pestana-${this.seccionActiva}`);
    if (!panel) return [];
    return Array.from(panel.querySelectorAll("input:not([type=hidden]):not([readonly]):not(:disabled), select:not(:disabled), textarea:not([readonly]):not(:disabled)"))
      .filter(el => el.offsetParent !== null);
  },

  enfocarSiguienteCampoTeclado() {
    const campos = this.obtenerCamposEnfocablesSeccion();
    const idx = campos.indexOf(document.activeElement);
    if (idx !== -1 && idx + 1 < campos.length) {
      const sig = campos[idx + 1];
      sig.focus();
      setTimeout(() => sig.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    } else {
      this.finalizarEdicionTeclado();
    }
  },

  finalizarEdicionTeclado() {
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
  },

  // AJUSTE 7: Autocomplete buscable insensible a acentos para Rubros Vegetales
  filtrarRubrosAutocomplete(idx, query) {
    const dropdown = document.getElementById(`rubro-dropdown-${idx}`);
    if (!dropdown) return;

    const catalogo = window.CATALOGOS_DEFAULT?.rubros_vegetales || [];
    const normQuery = this.normalizarTextoBusqueda(query);
    const coincidencias = normQuery
      ? catalogo.filter(r => this.normalizarTextoBusqueda(r).includes(normQuery))
      : catalogo;

    if (!coincidencias.length) {
      dropdown.innerHTML = `<div class="rubro-autocomplete-item" style="color:var(--text-secondary); font-style:italic;" onmousedown="event.preventDefault(); window.FORMULARIO.cerrarRubrosAutocomplete(${idx});">Usar texto personalizado: "${String(query).replace(/</g, "&lt;")}"</div>`;
      dropdown.style.display = "block";
      return;
    }

    dropdown.innerHTML = coincidencias.slice(0, 40).map((rb, i) => {
      const esc = rb.replace(/'/g, "\\'");
      return `<div class="rubro-autocomplete-item" data-index="${i}" data-valor="${rb.replace(/"/g, '&quot;')}" onmousedown="event.preventDefault(); window.FORMULARIO.seleccionarRubroAutocomplete(${idx}, '${esc}');">${rb}</div>`;
    }).join("");
    dropdown.dataset.highlightedIndex = "-1";
    dropdown.style.display = "block";
  },

  cerrarRubrosAutocomplete(idx) {
    const dropdown = document.getElementById(`rubro-dropdown-${idx}`);
    if (dropdown) {
      dropdown.style.display = "none";
      dropdown.dataset.highlightedIndex = "-1";
    }
  },

  seleccionarRubroAutocomplete(idx, valor) {
    this.preservarScroll(() => {
      this.setVal(`seccion6.rubros_vegetales.${idx}.rubro`, valor);
      const inp = document.getElementById(`rubro-input-${idx}`);
      if (inp) inp.value = valor;
      const titulo = document.getElementById(`rubro-titulo-${idx}`);
      if (titulo) titulo.textContent = `Rubro #${idx + 1}: ${valor || 'Nuevo'}`;
      const sub = document.getElementById(`rubro-subcampos-${idx}`);
      if (sub) sub.style.display = valor && valor.trim() ? "contents" : "none";
      this.cerrarRubrosAutocomplete(idx);
    });
    this.programarActualizacionPestanias(200);
  },

  navegarRubrosTeclado(idx, event) {
    const dropdown = document.getElementById(`rubro-dropdown-${idx}`);
    if (!dropdown || dropdown.style.display !== "block") return;
    const items = Array.from(dropdown.querySelectorAll(".rubro-autocomplete-item[data-valor]"));
    if (!items.length) return;

    let pos = parseInt(dropdown.dataset.highlightedIndex || "-1", 10);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      pos = Math.min(items.length - 1, pos + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      pos = Math.max(0, pos - 1);
    } else if (event.key === "Enter" && pos >= 0 && items[pos]) {
      event.preventDefault();
      event.stopPropagation();
      this.seleccionarRubroAutocomplete(idx, items[pos].dataset.valor);
      return;
    } else if (event.key === "Escape") {
      this.cerrarRubrosAutocomplete(idx);
      return;
    } else {
      return;
    }

    items.forEach((it, i) => it.classList.toggle("highlighted", i === pos));
    dropdown.dataset.highlightedIndex = String(pos);
    if (items[pos]) items[pos].scrollIntoView({ block: "nearest" });
  },

  render() {
    const container = document.getElementById("formulario-container");
    if (!container || !this.datos) return;

    this.initViewportTeclado();

    // Vincular listeners globales en #formulario-container una sola vez
    if (!container.dataset.tabsDebounceBound) {
      container.dataset.tabsDebounceBound = "1";
      const onCampoCambio = () => this.programarActualizacionPestanias(500);
      container.addEventListener("input", onCampoCambio);
      container.addEventListener("change", onCampoCambio);

      container.addEventListener("focusin", (e) => {
        const target = e.target;
        if (!target || !target.matches("input, select, textarea")) return;
        if (target.dataset.numericField === "1" && typeof target.select === "function") {
          setTimeout(() => target.select(), 20);
        }
        // Solo centrar al enfocar campos de escritura/textarea (nunca al interactuar con <select>)
        if (target.tagName !== "SELECT") {
          setTimeout(() => {
            if (document.activeElement === target) {
              target.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }, 120);
        }
      });

      container.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.tagName === "INPUT") {
          if (e.target.enterKeyHint === "done") {
            e.preventDefault();
            e.target.blur();
          } else {
            e.preventDefault();
            this.enfocarSiguienteCampoTeclado();
          }
        }
      });

      document.addEventListener("click", (e) => {
        if (!e.target.closest(".rubro-autocomplete-wrap")) {
          document.querySelectorAll(".rubro-autocomplete-dropdown").forEach(d => {
            d.style.display = "none";
          });
        }
      });
    }

    const prevTabsBar = document.getElementById("form-tabs-bar");
    const prevScrollLeft = prevTabsBar ? prevTabsBar.scrollLeft : 0;

    const s1 = this.datos.seccion1;
    const s2 = this.datos.seccion2;
    const s3 = this.datos.seccion3;
    const s4 = this.datos.seccion4;
    const s5 = this.datos.seccion5;
    const s6 = this.datos.seccion6;
    const s7 = this.datos.seccion7;
    const s8 = this.datos.seccion8;
    const s9 = this.datos.seccion9;

    const totalPredio = this.parseDecimal(s1.superficie_predio_ha);
    const fotosCount = window.CAMARA?.fotos?.length || 0;
    const maxFotos = window.CONFIG?.MAX_FOTOS || 20;

    // Cascada geográfica estricta sin preselección
    const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];
    const estadoObj = s1.estado ? estados.find(e => e.estado === s1.estado) : null;
    const municipios = estadoObj?.municipios || [];
    const munObj = s1.municipio ? municipios.find(m => m.municipio === s1.municipio) : null;
    const parroquias = munObj?.parroquias || [];

    const clasesSueloSeleccionadas = this.obtenerClasesSueloSeleccionadas();

    const pestanas = [
      { id: 1, label: "📄 Productor", num: 1 },
      { id: 2, label: "🗺️ Linderos y Org.", num: 2 },
      { id: 3, label: "⚙️ Equipos y Suelo", num: 3 },
      { id: 4, label: "🌱 Producción", num: 4 },
      { id: 5, label: "💭 Sueños y Sup.", num: 5 },
      { id: 6, label: "📍 Mapa de Campo", num: 6 },
      { id: 7, label: "📝 Observaciones", num: 7 }
    ];

    const iconosEstado = {
      no_visitada: "⚪",
      incompleta: "🟡",
      completa: "✅",
      error: "🔴"
    };

    container.innerHTML = `
      <div class="formulario-contenedor" id="formulario-contenedor">
        <!-- ENCABEZADO Y PESTAÑAS CONSOLIDADAS CON INDICADORES DE VALIDACIÓN -->
        <div class="card" style="margin-bottom: 20px; padding: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <div>
              <h2 style="font-size: 1.25rem; font-weight: 700; color: var(--primary);">Ficha de Caracterización SPAP</h2>
              <p style="font-size: 0.82rem; color: var(--text-secondary);">Sistema Inspecciones ARQ 3D — Alimenta al SPAP</p>
            </div>
            <span id="header-total-predio-badge" class="badge ${totalPredio > 0 ? 'badge-green' : 'badge-yellow'}">
              Total Predio: ${totalPredio.toFixed(4)} ha
            </span>
          </div>

          <div id="form-tabs-bar" style="display: flex; gap: 8px; overflow-x: auto; padding: 4px 2px 8px 2px; -webkit-overflow-scrolling: touch;">
            ${pestanas.map(p => {
              const esActiva = this.seccionActiva === p.id;
              const estado = this.calcularEstadoSeccion(p.id);
              const icono = iconosEstado[estado] || "⚪";
              return `
                <button type="button" class="form-tab-btn pestania-${estado} ${esActiva ? 'tab-active' : ''}" data-tab="${p.id}" onclick="window.FORMULARIO.cambiarSeccion(${p.id})">
                  <span class="icono-estado">${icono}</span>
                  <span>${p.label}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- PESTAÑA 1: DATOS PERSONALES DEL PRODUCTOR (SECCIÓN 1) -->
        <div id="pestana-1" class="card" style="${this.seccionActiva === 1 ? '' : 'display:none;'}">
          <h3 style="color: var(--primary); margin-bottom: 16px;">👤 1. Datos Personales del Solicitante</h3>
          
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">
            <div class="form-group">
              <label class="required">Naturaleza</label>
              <select id="select-s1-naturaleza" class="form-control" onchange="window.FORMULARIO.cambiarNaturaleza(this.value, this)">
                <option value="" ${!s1.naturaleza ? 'selected' : ''}>— Seleccione una opción —</option>
                <option value="NATURAL" ${s1.naturaleza === 'NATURAL' ? 'selected' : ''}>NATURAL</option>
                <option value="JURÍDICA" ${s1.naturaleza === 'JURÍDICA' ? 'selected' : ''}>JURÍDICA</option>
                <option value="RED" ${s1.naturaleza === 'RED' ? 'selected' : ''}>RED</option>
              </select>
            </div>

            <div class="form-group">
              <label class="required">Tipo de Sujeto Productivo</label>
              <select class="form-control" onchange="window.FORMULARIO.setVal('seccion1.tipo_sujeto', this.value)">
                <option value="" ${!s1.tipo_sujeto ? 'selected' : ''}>— Seleccione una opción —</option>
                ${(window.CATALOGOS_DEFAULT?.sujetos_productivos || []).map(sp => `
                  <option value="${sp}" ${s1.tipo_sujeto === sp ? 'selected' : ''}>${sp}</option>
                `).join('')}
              </select>
            </div>

            <div class="form-group">
              <label id="lbl-s1-nombre" class="required">${s1.naturaleza === 'JURÍDICA' ? 'Razón Social' : 'Nombre y Apellidos'}</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s1.nombre_apellidos || ''}" oninput="window.FORMULARIO.setVal('seccion1.nombre_apellidos', this.value)" placeholder="Ej. Juan Pérez">
            </div>

            <div class="form-group">
              <label id="lbl-s1-cedula" class="required">${s1.naturaleza === 'JURÍDICA' ? 'RIF' : 'Cédula / RIF'}</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s1.cedula_rif || ''}" oninput="window.FORMULARIO.setVal('seccion1.cedula_rif', this.value)" placeholder="Ej. V-12345678">
            </div>

            <div id="s1-campos-persona-natural" style="grid-column: 1 / -1; display: ${s1.naturaleza === 'JURÍDICA' ? 'none' : 'grid'}; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">
              <div class="form-group">
                <label class="required">Fecha de Nacimiento</label>
                <input type="date" class="form-control" value="${s1.fecha_nacimiento || ''}" onchange="window.FORMULARIO.setFechaNacimiento(this.value)">
              </div>
              <div class="form-group">
                <label>Edad (Cálculo Automático Bloqueado)</label>
                <input type="text" id="input-edad-calculada" class="form-control" value="${this.valorInput(s1.edad)}" readonly 
                       style="background: var(--surface); cursor: not-allowed; font-weight: bold;" 
                       placeholder="Calculada desde fecha nac.">
              </div>
              <div class="form-group">
                <label>Género</label>
                <select class="form-control" onchange="window.FORMULARIO.setVal('seccion1.genero', this.value)">
                  <option value="" ${!s1.genero ? 'selected' : ''}>— Seleccione una opción —</option>
                  <option value="M" ${s1.genero === 'M' ? 'selected' : ''}>Masculino</option>
                  <option value="F" ${s1.genero === 'F' ? 'selected' : ''}>Femenino</option>
                </select>
              </div>
            </div>

            <div id="s1-campos-red" style="grid-column: 1 / -1; display: ${s1.naturaleza === 'RED' ? 'grid' : 'none'}; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">
              <div class="form-group">
                <label>Nombre de la Red</label>
                <input type="text" enterkeyhint="next" class="form-control" value="${s1.red_nombre || ''}" oninput="window.FORMULARIO.setVal('seccion1.red_nombre', this.value)" placeholder="Ej. Red Socialista Productiva...">
              </div>
              <div class="form-group">
                <label>Tipo de Red</label>
                <input type="text" enterkeyhint="next" class="form-control" value="${s1.red_tipo || ''}" oninput="window.FORMULARIO.setVal('seccion1.red_tipo', this.value)" placeholder="Ej. Comunal / Productiva">
              </div>
            </div>

            <div class="form-group">
              <label class="required">Teléfono</label>
              <input type="tel" enterkeyhint="next" class="form-control" value="${s1.telefonos || ''}" oninput="window.FORMULARIO.setVal('seccion1.telefonos', this.value)" placeholder="Ej. +58 412-1234567">
            </div>

            <div class="form-group">
              <label class="required">Correo Electrónico</label>
              <input type="email" enterkeyhint="next" class="form-control" value="${s1.correo || ''}" oninput="window.FORMULARIO.setVal('seccion1.correo', this.value)" placeholder="Ej. productor@correo.com">
            </div>

            <div class="form-group">
              <label class="required">Estado</label>
              <select id="select-s1-estado" class="form-control" onchange="window.FORMULARIO.cambiarEstado(this.value, this)">
                <option value="" ${!s1.estado ? 'selected' : ''}>— Seleccione un estado —</option>
                ${estados.map(e => `<option value="${e.estado}" ${s1.estado === e.estado ? 'selected' : ''}>${e.estado}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="required">Municipio</label>
              <select id="select-s1-municipio" class="form-control" ${!s1.estado ? 'disabled' : ''} onchange="window.FORMULARIO.cambiarMunicipio(this.value, this)">
                <option value="" ${!s1.municipio ? 'selected' : ''}>${s1.estado ? '— Seleccione un municipio —' : '— Primero elija un estado —'}</option>
                ${municipios.map(m => `<option value="${m.municipio}" ${s1.municipio === m.municipio ? 'selected' : ''}>${m.municipio}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="required">Parroquia</label>
              <select id="select-s1-parroquia" class="form-control" ${!s1.municipio ? 'disabled' : ''} onchange="window.FORMULARIO.cambiarParroquia(this.value, this)">
                <option value="" ${!s1.parroquia ? 'selected' : ''}>${s1.municipio ? '— Seleccione una parroquia —' : '— Primero elija un municipio —'}</option>
                ${parroquias.map(p => `<option value="${p}" ${s1.parroquia === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="required">Sector</label>
              <input type="text" id="input-s1-sector" enterkeyhint="next" class="form-control" ${(!s1.parroquia && !s1.sector) ? 'disabled' : ''} value="${s1.sector || ''}" oninput="window.FORMULARIO.setVal('seccion1.sector', this.value)" placeholder="${(s1.parroquia || s1.sector) ? 'Ej. Sector El Molino' : '— Primero elija una parroquia —'}">
            </div>

            <div class="form-group">
              <label>Tiempo Ocupación (Años)</label>
              <input type="text" inputmode="numeric" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                     value="${this.valorInput(s1.tiempo_ocupacion_anios)}" placeholder="0"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion1.tiempo_ocupacion_anios', v === '' ? '' : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>

            <div class="form-group">
              <label>Tiempo Ocupación (Meses)</label>
              <input type="text" inputmode="numeric" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                     value="${this.valorInput(s1.tiempo_ocupacion_meses)}" placeholder="0 a 11"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion1.tiempo_ocupacion_meses', v === '' ? '' : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>
          </div>

          <div class="form-group" style="margin-top: 10px;">
            <label class="required">Dirección de Habitación</label>
            <textarea class="form-control" rows="2" placeholder="Ej. Carretera principal, casa s/n..." oninput="window.FORMULARIO.setVal('seccion1.direccion', this.value)">${s1.direccion || ''}</textarea>
          </div>

          <!-- 1.20 SUPERFICIE TOTAL DEL PREDIO Y BOTÓN DE ACCESO RÁPIDO AL MAPA -->
          <div class="card" style="background: rgba(27,94,32,0.04); border: 2px dashed var(--primary); margin-top: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
              <div>
                <label style="font-weight: 700; color: var(--primary); font-size: 1.05rem;">
                  1.20 Superficie Total del Predio (ha)
                </label>
                <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
                  <span id="s1-superficie-badge" class="badge ${s1.superficie_origen === 'CALCULADA_MAPA' ? 'badge-green' : 'badge-yellow'}">
                    ${s1.superficie_origen === 'CALCULADA_MAPA' ? '🧮 Calculado del mapa' : '✏️ Ingreso manual (respaldo)'}
                  </span>
                  <span style="font-size: 0.8rem; color: var(--text-secondary);">Base oficial del cuadro de distribución</span>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 12px;">
                <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" id="input-s1-superficie-total" class="form-control" 
                       style="width: 160px; font-weight: 700; font-size: 1.1rem; text-align: right;" 
                       value="${s1.superficie_origen === 'CALCULADA_MAPA' ? (totalPredio > 0 ? totalPredio.toFixed(4) : '') : this.valorInput(s1.superficie_predio_ha)}" 
                       placeholder="0.0000"
                       ${s1.superficie_origen === 'CALCULADA_MAPA' ? 'readonly' : ''}
                       oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, true, false); window.FORMULARIO.setVal('seccion1.superficie_predio_ha', v === '' ? '' : window.FORMULARIO.parseDecimal(v)); window.FORMULARIO.recalcularCuadroSuperficie(); window.FORMULARIO.actualizarDomSuperficieYBarra();"
                       onblur="if (!this.readOnly) { window.FORMULARIO.formatearInputNumerico(this, 4); }">
                <button type="button" id="btn-override-superficie" class="btn btn-sm btn-secondary" onclick="window.FORMULARIO.toggleOverrideSuperficie(this)">
                  ${s1.superficie_origen === 'CALCULADA_MAPA' ? '✏️ Override' : '🔄 Al mapa'}
                </button>
              </div>
            </div>

            <!-- 1.21 ALTURA PROMEDIO SOBRE EL NIVEL DEL MAR (OPCIONAL) -->
            <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(27,94,32,0.15); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
              <div>
                <label style="font-weight: 700; color: var(--text); font-size: 0.95rem;" for="input-s1-altura-msnm">
                  1.21 Altura promedio sobre el nivel del mar (m s. n. m.)
                </label>
                <span style="font-size: 0.78rem; color: var(--text-secondary); display: block;">
                  Opcional (-100 a 6000 m). Puede sugerirse desde el GPS al cerrar un lote en el mapa.
                </span>
              </div>
              <input type="text" inputmode="numeric" enterkeyhint="done" data-numeric-field="1" id="input-s1-altura-msnm" class="form-control"
                     style="width: 160px; text-align: right; font-weight: 600;"
                     value="${this.valorInput(s1.altura_promedio_msnm)}"
                     placeholder="Ej. 1250"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, true); window.FORMULARIO.setVal('seccion1.altura_promedio_msnm', (v === '' || v === '-') ? v : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>

            <!-- BOTÓN DIRECTO AL MAPA DESDE LA SECCIÓN 1 -->
            <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(27,94,32,0.15);">
              <button type="button" class="btn btn-primary btn-block" style="background: #1B5E20; color: #FFFFFF; font-weight: 700; padding: 12px; display: flex; align-items: center; justify-content: center; gap: 8px;" onclick="window.FORMULARIO.cambiarSeccion(6)">
                🗺️ Marcar Coordenadas (Mapa)
              </button>
              <small style="color: var(--text-secondary); display: block; margin-top: 4px; text-align: center;">
                Abra el mapa satelital de inmediato para trazar los linderos perimetrales y fijar la superficie oficial.
              </small>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 24px;">
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(2)">Siguiente: Linderos y Org. ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 2: FUSIÓN DE SECCIÓN 2 (LINDEROS) Y SECCIÓN 3 (ORGANIZACIÓN SOCIAL) -->
        <div id="pestana-2" class="card" style="${this.seccionActiva === 2 ? '' : 'display:none;'}">
          <h3 style="color: var(--primary); margin-bottom: 16px;">🗺️ 2. Linderos del Predio</h3>
          <div class="form-group">
            <label class="required">Nombre del Predio</label>
            <input type="text" enterkeyhint="next" class="form-control" value="${s2.nombre_predio || ''}" oninput="window.FORMULARIO.setVal('seccion2.nombre_predio', this.value)" placeholder="Ej. Finca La Esperanza">
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 24px;">
            <div class="form-group">
              <label class="required">Lindero Norte</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s2.lindero_norte || ''}" oninput="window.FORMULARIO.setVal('seccion2.lindero_norte', this.value)" placeholder="Ej. Quebrada / Predio vecino">
            </div>
            <div class="form-group">
              <label class="required">Lindero Sur</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s2.lindero_sur || ''}" oninput="window.FORMULARIO.setVal('seccion2.lindero_sur', this.value)" placeholder="Ej. Carretera nacional">
            </div>
            <div class="form-group">
              <label>Lindero Este</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s2.lindero_este || ''}" oninput="window.FORMULARIO.setVal('seccion2.lindero_este', this.value)" placeholder="Ej. Terrenos comunales">
            </div>
            <div class="form-group">
              <label>Lindero Oeste</label>
              <input type="text" enterkeyhint="done" class="form-control" value="${s2.lindero_oeste || ''}" oninput="window.FORMULARIO.setVal('seccion2.lindero_oeste', this.value)" placeholder="Ej. Camino real">
            </div>
          </div>

          <hr style="border: 0; border-top: 1px solid var(--border); margin: 24px 0;">

          <h3 style="color: var(--primary); margin-bottom: 16px;">🤝 3. Comercialización y Organización Social</h3>
          <div class="form-group">
            <label class="required">Tipo de Tenencia de la Tierra</label>
            <select class="form-control" id="select-tipo-tenencia" onchange="window.FORMULARIO.cambiarTipoTenencia(this.value)">
              <option value="" ${!s3.tipo_tenencia ? 'selected' : ''}>— Seleccione una opción —</option>
              <option value="Carta Agraria" ${s3.tipo_tenencia === 'Carta Agraria' ? 'selected' : ''}>Carta Agraria</option>
              <option value="Adjudicación" ${s3.tipo_tenencia === 'Adjudicación' ? 'selected' : ''}>Adjudicación</option>
              <option value="Garantía de Permanencia" ${s3.tipo_tenencia === 'Garantía de Permanencia' ? 'selected' : ''}>Garantía de Permanencia</option>
              <option value="Otro" ${s3.tipo_tenencia === 'Otro' ? 'selected' : ''}>Otro</option>
            </select>
            <div id="campo-tenencia-otro" style="${s3.tipo_tenencia === 'Otro' ? '' : 'display:none;'} margin-top: 8px;">
              <input type="text" enterkeyhint="done" class="form-control" placeholder="Especifique el tipo de tenencia..." value="${s3.tipo_tenencia_otro || ''}" oninput="window.FORMULARIO.setVal('seccion3.tipo_tenencia_otro', this.value)">
            </div>
          </div>

          <div class="form-group">
            <label>Organizaciones Sociales a las que pertenece</label>
            <div style="display: flex; gap: 14px; flex-wrap: wrap;">
              ${(window.CATALOGOS_DEFAULT?.organizaciones_sociales || []).map(org => `
                <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; min-height: 44px;">
                  <input type="checkbox" ${s3.organizacion_social.includes(org) ? 'checked' : ''} onchange="window.FORMULARIO.toggleArrayItem('seccion3.organizacion_social', '${org}')"> ${org}
                </label>
              `).join('')}
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 24px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(1)">⬅ Anterior</button>
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(3)">Siguiente: Equipos y Suelo ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 3: FUSIÓN DE SECCIÓN 4 (INFRAESTRUCTURA, RIEGO Y MAQUINARIA) Y SECCIÓN 5 (SUELOS LTDA) -->
        <div id="pestana-3" class="card" style="${this.seccionActiva === 3 ? '' : 'display:none;'}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <h3 style="color: var(--primary);">⚙️ 4.1 Infraestructuras</h3>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.FORMULARIO.agregarInfraestructura()">+ Agregar Estructura</button>
          </div>

          <div id="infra-list" style="margin-bottom: 20px;">
            ${this.generarHtmlInfraestructuras()}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <h4 style="color: var(--primary);">💧 4.2 Métodos de Riego</h4>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.FORMULARIO.agregarRiego()">+ Agregar Riego</button>
          </div>
          <div id="riegos-list" style="margin-bottom: 20px;">
            ${this.generarHtmlRiegos()}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <h4 style="color: var(--primary);">🚜 4.3 Maquinaria y Equipos</h4>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.FORMULARIO.agregarMaquinaria()">+ Agregar Maquinaria</button>
          </div>
          <div id="maquinaria-list" style="margin-bottom: 24px;">
            ${this.generarHtmlMaquinaria()}
          </div>

          <hr style="border: 0; border-top: 1px solid var(--border); margin: 24px 0;">

          <h3 style="color: var(--primary); margin-bottom: 16px;">🌄 5. Condiciones Físicas y Clases de Suelo (LTDA)</h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 16px;">
            <div class="form-group">
              <label>Relieve</label>
              <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                ${(window.CATALOGOS_DEFAULT?.relieves || []).map(r => `
                  <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; min-height: 44px;">
                    <input type="checkbox" ${s5.relieve.includes(r) ? 'checked' : ''} onchange="window.FORMULARIO.toggleArrayItem('seccion5.relieve', '${r}')"> ${r}
                  </label>
                `).join('')}
              </div>
            </div>
            <div class="form-group">
              <label>Pendiente</label>
              <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                ${(window.CATALOGOS_DEFAULT?.pendientes || []).map(p => `
                  <label style="display: inline-flex; align-items: center; gap: 6px; cursor: pointer; min-height: 44px;">
                    <input type="checkbox" ${s5.pendiente.includes(p) ? 'checked' : ''} onchange="window.FORMULARIO.toggleArrayItem('seccion5.pendiente', '${p}')"> ${p}
                  </label>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- AJUSTE 2: 5.6 Simplificada con 9 checkboxes (Clase I..VIII y No determinada) -->
          <div class="card" style="background: var(--surface); padding: 14px;">
            <label class="required" style="font-weight: 700; color: var(--primary);">5.6 Clases de Suelo (LTDA) — Selección Múltiple</label>
            <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 8px;">Seleccione una o varias clases de suelo presentes en el predio:</p>
            <div class="soil-checkbox-grid" id="suelos-checkboxes">
              ${(window.CATALOGOS_DEFAULT?.clases_suelo || []).map(c => `
                <label class="soil-checkbox-item">
                  <input type="checkbox" value="${c}" ${clasesSueloSeleccionadas.includes(c) ? 'checked' : ''} 
                         onchange="window.FORMULARIO.toggleClaseSuelo('${c}', this.checked)">
                  <span>${c}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 24px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(2)">⬅ Anterior</button>
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(4)">Siguiente: Producción ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 4: PRODUCCIÓN AGRÍCOLA Y ANIMAL (SECCIÓN 6 CON BIDIRECCIONALIDAD Y AUTOCOMPLETE 112 RUBROS) -->
        <div id="pestana-4" class="card" style="${this.seccionActiva === 4 ? '' : 'display:none;'}">
          <h3 style="color: var(--primary); margin-bottom: 14px;">🌱 6. Producción Agrícola y Animal</h3>

          <!-- 5. BARRA DE DISTRIBUCIÓN DE SUPERFICIE EN TIEMPO REAL -->
          <div class="distribution-bar-wrapper">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <strong style="color: var(--primary); font-size: 0.95rem;">Estado de Distribución del Predio (Control 100%)</strong>
              <span class="badge ${totalPredio > 0 ? 'badge-green' : 'badge-yellow'}">Predio Total: ${totalPredio.toFixed(4)} ha</span>
            </div>

            <div class="distribution-bar-track">
              <div class="distribution-segment-prod" style="width: ${Math.min(100, s7.superficie_con_produccion_pct || 0)}%;" title="Productivo: ${(s7.superficie_con_produccion_pct||0).toFixed(2)}%"></div>
              <div class="distribution-segment-res" style="width: ${Math.min(100, s7.superficie_reserva_pct || 10)}%;" title="Reserva Legal: ${(s7.superficie_reserva_pct||10).toFixed(2)}%"></div>
              <div class="distribution-segment-noap" style="width: ${Math.min(100, this.parseDecimal(s7.superficie_no_aprovechable_pct))}%;" title="No Aprovechable: ${this.parseDecimal(s7.superficie_no_aprovechable_pct).toFixed(2)}%"></div>
              <div class="distribution-segment-free" style="width: ${Math.max(0, Math.min(100, 100 - (s7.superficie_con_produccion_pct||0) - (s7.superficie_reserva_pct||10) - this.parseDecimal(s7.superficie_no_aprovechable_pct)))}%;" title="Libre / Sin Producción"></div>
            </div>

            <div class="distribution-legend">
              <div class="distribution-legend-item">
                <span class="distribution-legend-dot" style="background: #2E7D32;"></span>
                <span id="dist-legend-prod">Verde: Productivo (${(s7.superficie_con_produccion_pct||0).toFixed(1)}% / ${(s7.superficie_con_produccion_ha||0).toFixed(4)} ha)</span>
              </div>
              <div class="distribution-legend-item">
                <span class="distribution-legend-dot" style="background: #1976D2;"></span>
                <span id="dist-legend-res">Azul: Reserva (${(s7.superficie_reserva_pct||10).toFixed(1)}% / ${(s7.superficie_reserva_ha||0).toFixed(4)} ha)</span>
              </div>
              <div class="distribution-legend-item">
                <span class="distribution-legend-dot" style="background: #424242;"></span>
                <span id="dist-legend-noap">Negro: No Aprov. (${this.parseDecimal(s7.superficie_no_aprovechable_pct).toFixed(1)}% / ${this.parseDecimal(s7.superficie_no_aprovechable_ha).toFixed(4)} ha)</span>
              </div>
              <div class="distribution-legend-item">
                <span class="distribution-legend-dot" style="background: #D32F2F;"></span>
                <span id="dist-legend-free">Rojo: Restante / Libre (${(s7.superficie_sin_produccion_pct||0).toFixed(1)}% / ${(s7.superficie_sin_produccion_ha||0).toFixed(4)} ha)</span>
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
            <h4>6.2 Rubros Vegetales (Distribución Bidireccional Ha o %)</h4>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.FORMULARIO.agregarRubroVegetal()">+ Agregar Rubro</button>
          </div>

          <div id="rubros-list">
            ${this.generarHtmlRubros()}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin: 24px 0 10px 0; flex-wrap: wrap; gap: 8px;">
            <h4>6.3 Producción Animal y Pastos</h4>
            <button type="button" class="btn btn-sm btn-primary" onclick="window.FORMULARIO.agregarAnimal()">+ Agregar Especie</button>
          </div>
          <div id="animales-list">
            ${this.generarHtmlAnimales()}
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 24px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(3)">⬅ Anterior</button>
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(5)">Siguiente: Sueños y Superficie ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 5: SUEÑOS DEL PRODUCTOR Y CUADRO DE SUPERFICIE (SECCIÓN 7) -->
        <div id="pestana-5" class="card" style="${this.seccionActiva === 5 ? '' : 'display:none;'}">
          <h3 style="color: var(--primary); margin-bottom: 16px;">💭 7. Sueños del Productor y Cuadro de Superficie (SPAP)</h3>

          <div class="card" style="background: var(--surface); padding: 16px; margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
              <h4 style="color: var(--primary);">Distribución Oficial de Superficie (Control 100%)</h4>
              <span class="badge ${totalPredio > 0 ? 'badge-green' : 'badge-red'}">
                Superficie Predio: ${totalPredio.toFixed(4)} ha
              </span>
            </div>

            <table class="data-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th style="text-align: right;">Superficie (ha)</th>
                  <th style="text-align: right;">% del Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Área Con Producción (Agrícola + Pastos)</td>
                  <td style="text-align: right; font-weight: 600;" id="tabla-s7-conprod-ha">${(s7.superficie_con_produccion_ha || 0).toFixed(4)}</td>
                  <td style="text-align: right;" id="tabla-s7-conprod-pct">${(s7.superficie_con_produccion_pct || 0).toFixed(2)} %</td>
                </tr>
                <tr>
                  <td>
                    <strong>Área Sin Producción (Aprovechable)</strong>
                    <span style="font-size: 0.75rem; color: var(--text-secondary); display: block;">🔒 Cálculo automático (Total - Prod. - Reserva - No Aprov.)</span>
                  </td>
                  <td style="text-align: right; font-weight: 600;" id="tabla-s7-sinprod-ha">${(s7.superficie_sin_produccion_ha || 0).toFixed(4)}</td>
                  <td style="text-align: right;" id="tabla-s7-sinprod-pct">${(s7.superficie_sin_produccion_pct || 0).toFixed(2)} %</td>
                </tr>
                <tr style="background: rgba(0,0,0,0.02); font-weight: 600;">
                  <td>Subtotal Aprovechable</td>
                  <td style="text-align: right;" id="tabla-s7-subtotal-ha">${(s7.superficie_subtotal_ha || 0).toFixed(4)}</td>
                  <td style="text-align: right;" id="tabla-s7-subtotal-pct">${(s7.superficie_subtotal_pct || 0).toFixed(2)} %</td>
                </tr>
                <tr style="background: rgba(46, 125, 50, 0.06);">
                  <td>
                    <strong style="color: #1B5E20;">Área No Aprovechable</strong>
                    <span style="font-size: 0.75rem; color: var(--primary); display: block;">✏️ Editable bidireccional (Ha o %) — Rocosa, desniveles</span>
                  </td>
                  <td style="text-align: right;">
                    <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" id="input-s7-noaprov-ha" 
                           class="form-control editable-highlight-field" style="width: 120px; text-align: right; display: inline-block;" 
                           value="${this.valorInput(s7.superficie_no_aprovechable_ha)}" placeholder="0.0000"
                           oninput="window.FORMULARIO.onInputNoAprovechableHa(this)"
                           onblur="window.FORMULARIO.formatearInputNumerico(this, 4)">
                  </td>
                  <td style="text-align: right;">
                    <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" id="input-s7-noaprov-pct" 
                           class="form-control editable-highlight-field" style="width: 90px; text-align: right; display: inline-block;" 
                           value="${this.valorInput(s7.superficie_no_aprovechable_pct)}" placeholder="0.00"
                           oninput="window.FORMULARIO.onInputNoAprovechablePct(this)"
                           onblur="window.FORMULARIO.formatearInputNumerico(this, 2)"> %
                  </td>
                </tr>
                <tr>
                  <td>
                    <span id="tabla-s7-reserva-label">Reserva según ley (${s7.superficie_reserva_pct || 10}%)</span>
                    <span style="font-size: 0.75rem; color: var(--text-secondary); display: block;">
                      ${totalPredio >= 1000 ? 'Rango ≥1000 ha (20% legal)' : (totalPredio > 100 ? 'Rango 101-999 ha (15% legal)' : 'Rango 0-100 ha (10% legal)')}
                    </span>
                  </td>
                  <td style="text-align: right; font-weight: 600;" id="tabla-s7-reserva-ha">${(s7.superficie_reserva_ha || 0).toFixed(4)}</td>
                  <td style="text-align: right;" id="tabla-s7-reserva-pct">${(s7.superficie_reserva_pct || 10).toFixed(2)} %</td>
                </tr>
                <tr style="background: var(--surface); font-weight: 700; border-top: 2px solid var(--primary);">
                  <td>TOTAL</td>
                  <td style="text-align: right; font-size: 1.05rem; color: var(--primary);" id="tabla-s7-total-ha">${totalPredio.toFixed(4)}</td>
                  <td style="text-align: right;">100.00 %</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="form-group">
            <label class="required">¿Cómo visualiza su unidad productiva en 5 años?</label>
            <textarea class="form-control" rows="3" oninput="window.FORMULARIO.setVal('seccion7.vision_5anios', this.value)" placeholder="Describa la visión prospectiva del productor...">${s7.vision_5anios || ''}</textarea>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
            <div class="form-group">
              <label>Rubro que desea consolidar</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s7.rubro_principal || ''}" placeholder="Ej. Café / Maíz" oninput="window.FORMULARIO.setVal('seccion7.rubro_principal', this.value)">
            </div>
            <div class="form-group">
              <label>Animal que desea incorporar</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${s7.animal_incorporar || ''}" placeholder="Ej. Bovinos / Aves" oninput="window.FORMULARIO.setVal('seccion7.animal_incorporar', this.value)">
            </div>
            <div class="form-group">
              <label>¿Desea transformar o procesar la producción?</label>
              <select class="form-control" onchange="window.FORMULARIO.cambiarDeseaTransformar(this.value, this)">
                <option value="" ${!s7.desea_transformar ? 'selected' : ''}>— Seleccione una opción —</option>
                <option value="SI" ${s7.desea_transformar === 'SI' ? 'selected' : ''}>SÍ</option>
                <option value="NO" ${s7.desea_transformar === 'NO' ? 'selected' : ''}>NO</option>
              </select>
            </div>
            <div class="form-group">
              <label>Empleos que espera generar</label>
              <input type="text" inputmode="numeric" enterkeyhint="done" data-numeric-field="1" class="form-control" 
                     value="${this.valorInput(s7.empleos_esperados)}" placeholder="0"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion7.empleos_esperados', v === '' ? '' : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>
          </div>

          <div id="s7-campo-transformacion" class="form-group" style="${s7.desea_transformar === 'SI' ? '' : 'display:none;'} margin-top: 10px;">
            <label>Descripción de la transformación / procesamiento deseado</label>
            <textarea class="form-control" rows="2" maxlength="300" placeholder="Detalle el procesamiento o valor agregado..." oninput="window.FORMULARIO.setVal('seccion7.descripcion_transformacion', this.value)">${s7.descripcion_transformacion || ''}</textarea>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 24px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(4)">⬅ Anterior</button>
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(6)">Siguiente: Mapa de Campo ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 6: MAPA DE CAMPO Y GEORREFERENCIACIÓN (SECCIÓN 8) -->
        <div id="pestana-6" class="card" style="${this.seccionActiva === 6 ? '' : 'display:none;'}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <div>
              <h3 style="color: var(--primary);">📍 8. Georreferenciación y Polígonos de Lotes</h3>
              <p style="font-size: 0.85rem; color: var(--text-secondary);">Trazado con mira central, edición de vértices y registro fotográfico UTM</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.MAPA.abrirPantallaCompleta()">Abrir Pantalla Completa</button>
          </div>

          <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; gap: 14px; align-items: center; flex-wrap: wrap; font-size: 0.88rem; font-weight: 600;">
              <span id="s8-resumen-lotes">Lotes trazados: ${s8.lotes?.length || 0}</span>
              <span id="s8-resumen-fotos" style="color: var(--info);">Fotos tomadas: ${fotosCount} / ${maxFotos}</span>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-sm btn-secondary" onclick="window.CAMARA?.abrirGaleria()">📸 Ver todas las fotos</button>
              <button type="button" id="btn-tomar-foto-s8" class="btn btn-sm btn-primary" ${fotosCount >= maxFotos ? 'disabled' : ''} onclick="window.CAMARA?.abrirCamara()">
                ${fotosCount >= maxFotos ? `📸 Límite (${maxFotos}/${maxFotos})` : '📸 Tomar foto'}
              </button>
            </div>
          </div>

          <div style="border: 2px solid var(--border); border-radius: var(--radius); overflow: hidden; height: 480px; position: relative;" id="mapa-wrapper-seccion8">
            <div id="mapa-formulario" style="width: 100%; height: 100%;"></div>
            
            <div class="map-crosshair">
              <div class="map-crosshair-line-h"></div>
              <div class="map-crosshair-line-v"></div>
              <div class="map-crosshair-circle"></div>
              <div class="map-crosshair-center-dot"></div>
            </div>

            <div id="mapa-toolbar-formulario" class="map-floating-toolbar"></div>

            <div class="map-metrics-panel">
              <span id="metric-total-predio" style="font-weight:bold; color:var(--primary);">Total: ${totalPredio.toFixed(4)} ha</span>
              <span id="metric-lotes-count">Lotes: ${s8.lotes?.length || 0}</span>
              <span id="metric-utm">UTM: - / -</span>
              <span id="metric-zona">Zona: 19N</span>
              <span id="metric-gps-acc">📍 GPS: -</span>
            </div>
          </div>

          <div style="margin-top: 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <div>
              <strong>Lotes del Predio:</strong> <span id="form-metric-lotes-count">${s8.lotes?.length || 0} lote(s) | Total Calculado: ${totalPredio.toFixed(4)} ha</span>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.MAPA.abrirPanelLotes()">📋 Administrar Lotes</button>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 24px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(5)">⬅ Anterior</button>
            <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.cambiarSeccion(7)">Siguiente: Observaciones ➔</button>
          </div>
        </div>

        <!-- PESTAÑA 7: OBSERVACIONES Y CIERRE (SECCIÓN 9) -->
        <div id="pestana-7" class="card" style="${this.seccionActiva === 7 ? '' : 'display:none;'}">
          <h3 style="color: var(--primary); margin-bottom: 16px;">📝 9. Observaciones Generales</h3>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 12px;">
            Describa aclaratorias relevantes de linderos, situación de ocupación o antecedentes que no quepan en los campos estructurados.
          </p>

          <div class="form-group" style="position: relative;">
            <textarea id="observaciones-input" class="form-control" rows="6" maxlength="1500" placeholder="Observaciones técnicas del predio..."
                      oninput="window.FORMULARIO.setVal('seccion9.observaciones', this.value); window.FORMULARIO.actualizarContadorObs();">${s9.observaciones || ''}</textarea>
            <div id="obs-contador" style="text-align: right; font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px;">
              ${(s9.observaciones || '').length} / 1500 caracteres
            </div>
          </div>

          <div style="margin-top: 12px; padding: 10px 14px; background: var(--surface); border-radius: 8px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <span id="form-fotos-count-label" style="font-size: 0.85rem; font-weight: 600; color: var(--primary);">
              📸 ${fotosCount} foto(s) forense(s) adjunta(s) (${fotosCount} / ${maxFotos})
            </span>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-sm btn-secondary" onclick="window.CAMARA?.abrirGaleria()">🖼️ Ver Galería</button>
              <button type="button" class="btn btn-sm btn-secondary" ${fotosCount >= maxFotos ? 'disabled' : ''} onclick="window.CAMARA?.abrirCamara()">+ Tomar Foto Forense</button>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 24px; flex-wrap: wrap; gap: 10px;">
            <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.cambiarSeccion(6)">⬅ Anterior</button>
            <div style="display: flex; gap: 10px;">
              <button type="button" class="btn btn-secondary" onclick="window.FORMULARIO.guardarInspeccionLocal(true)">💾 Guardar Borrador</button>
              <button type="button" class="btn btn-primary" onclick="window.FORMULARIO.confirmarYFinalizar()">✅ Finalizar y Guardar Ficha</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Restaurar scroll horizontal de la barra de pestañas y centrar suavemente la pestaña activa
    const newTabsBar = document.getElementById("form-tabs-bar");
    if (newTabsBar && prevScrollLeft > 0) {
      newTabsBar.scrollLeft = prevScrollLeft;
    }

    this.actualizarColoresPestanias();
    if (window.CAMARA?.actualizarFabBadge) {
      window.CAMARA.actualizarFabBadge();
    }

    const fab = document.getElementById("fab-camera-global");
    if (fab) {
      fab.classList.toggle("on-map-tab", this.seccionActiva === 6);
    }

    setTimeout(() => {
      const btnActivo = document.querySelector(`.form-tab-btn[data-tab="${this.seccionActiva}"]`);
      if (btnActivo) {
        btnActivo.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    }, 60);

    // Si la pestaña activa es el mapa (Tab 6), inicializar Leaflet y refrescar teselas
    if (this.seccionActiva === 6 && window.MAPA) {
      setTimeout(() => {
        window.MAPA.initEnContenedor("mapa-formulario");
        window.MAPA.refrescarMapa();
      }, 100);
    }
  },

  setVal(path, val) {
    if (!this.datos) return;
    const parts = path.split(".");
    let curr = this.datos;
    for (let i = 0; i < parts.length - 1; i++) {
      curr = curr[parts[i]];
    }
    curr[parts[parts.length - 1]] = val;
  },

  // Utilidad para actualizaciones quirúrgicas del DOM conservando exactamente el scroll y foco
  preservarScroll(fn, focusEl = null) {
    const scrollY = window.scrollY;
    const cont = document.getElementById("formulario-contenedor") || document.querySelector(".formulario-contenedor");
    const contScrollTop = cont ? cont.scrollTop : 0;
    fn();
    window.scrollTo(0, scrollY);
    if (cont) cont.scrollTop = contScrollTop;
    if (focusEl && document.body.contains(focusEl) && typeof focusEl.focus === "function") {
      try {
        focusEl.focus({ preventScroll: true });
      } catch (e) {
        focusEl.focus();
      }
    }
  },

  generarHtmlInfraestructuras() {
    const lista = this.datos?.seccion4?.infraestructuras || [];
    return lista.map((inf, idx) => `
      <div class="card" style="background: var(--surface); padding: 12px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>Infraestructura #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="window.FORMULARIO.eliminarInfraestructura(${idx})">🗑️</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px;">
          <div>
            <label style="font-size: 0.8rem;">Tipo</label>
            <select class="form-control" onchange="window.FORMULARIO.cambiarTipoInfraestructura(${idx}, this.value, this)">
              <option value="" ${!inf.tipo ? 'selected' : ''}>— Seleccione una opción —</option>
              ${(window.CATALOGOS_DEFAULT?.infraestructuras || []).map(t => `<option value="${t}" ${inf.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div id="infra-subcampos-${idx}" style="display: ${inf.tipo ? 'contents' : 'none'};">
            <div>
              <label style="font-size: 0.8rem;">Materiales</label>
              <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.infraestructuras.${idx}.materiales', this.value)">
                <option value="" ${!inf.materiales ? 'selected' : ''}>— Seleccione una opción —</option>
                ${(window.CATALOGOS_DEFAULT?.materiales_infraestructura || []).map(m => `<option value="${m}" ${inf.materiales === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size: 0.8rem;">Condición</label>
              <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.infraestructuras.${idx}.condicion', this.value)">
                <option value="" ${!inf.condicion ? 'selected' : ''}>— Seleccione una opción —</option>
                ${(window.CATALOGOS_DEFAULT?.condiciones || []).map(c => `<option value="${c}" ${inf.condicion === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size: 0.8rem;">Área (m²)</label>
              <input type="text" inputmode="numeric" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                     value="${this.valorInput(inf.area_m2)}" placeholder="0"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion4.infraestructuras.${idx}.area_m2', v === '' ? '' : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>
            <div>
              <label style="font-size: 0.8rem;">Propósito</label>
              <input type="text" enterkeyhint="next" class="form-control" value="${inf.proposito || ''}" placeholder="Ej. Depósito" oninput="window.FORMULARIO.setVal('seccion4.infraestructuras.${idx}.proposito', this.value)">
            </div>
          </div>
        </div>
      </div>
    `).join('') || '<p style="font-size:0.85rem; color:var(--text-secondary);">Sin infraestructuras agregadas. Pulse "+ Agregar Estructura" si aplica.</p>';
  },

  generarHtmlRiegos() {
    const lista = this.datos?.seccion4?.riegos || [];
    return lista.map((rg, idx) => `
      <div class="card" style="background: var(--surface); padding: 12px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>Sistema de Riego #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="window.FORMULARIO.eliminarRiego(${idx})">🗑️</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px;">
          <div>
            <label style="font-size: 0.8rem;">Método</label>
            <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.riegos.${idx}.tipo', this.value)">
              <option value="" ${!rg.tipo ? 'selected' : ''}>— Seleccione una opción —</option>
              ${(window.CATALOGOS_DEFAULT?.metodos_riego || []).map(m => `<option value="${m}" ${rg.tipo === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Condición</label>
            <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.riegos.${idx}.condicion', this.value)">
              <option value="" ${!rg.condicion ? 'selected' : ''}>— Seleccione una opción —</option>
              ${(window.CATALOGOS_DEFAULT?.condiciones || []).map(c => `<option value="${c}" ${rg.condicion === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Área bajo riego (ha)</label>
            <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                   value="${this.valorInput(rg.area_ha)}" placeholder="0.0000"
                   oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, true, false); window.FORMULARIO.setVal('seccion4.riegos.${idx}.area_ha', v === '' ? '' : window.FORMULARIO.parseDecimal(v));"
                   onblur="window.FORMULARIO.formatearInputNumerico(this, 4)">
          </div>
        </div>
      </div>
    `).join('') || '<p style="font-size:0.85rem; color:var(--text-secondary);">Sin métodos de riego agregados.</p>';
  },

  generarHtmlMaquinaria() {
    const lista = this.datos?.seccion4?.maquinaria || [];
    return lista.map((mq, idx) => `
      <div class="card" style="background: var(--surface); padding: 12px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>Equipo #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="window.FORMULARIO.eliminarMaquinaria(${idx})">🗑️</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px;">
          <div>
            <label style="font-size: 0.8rem;">Tipo de Maquinaria</label>
            <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.maquinaria.${idx}.tipo', this.value)">
              <option value="" ${!mq.tipo ? 'selected' : ''}>— Seleccione una opción —</option>
              ${(window.CATALOGOS_DEFAULT?.maquinaria_equipos || []).map(m => `<option value="${m}" ${mq.tipo === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Condición</label>
            <select class="form-control" onchange="window.FORMULARIO.setVal('seccion4.maquinaria.${idx}.condicion', this.value)">
              <option value="" ${!mq.condicion ? 'selected' : ''}>— Seleccione una opción —</option>
              ${(window.CATALOGOS_DEFAULT?.condiciones || []).map(c => `<option value="${c}" ${mq.condicion === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Cantidad</label>
            <input type="text" inputmode="numeric" enterkeyhint="done" data-numeric-field="1" class="form-control" 
                   value="${this.valorInput(mq.cantidad)}" placeholder="0"
                   oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion4.maquinaria.${idx}.cantidad', v === '' ? '' : parseInt(v, 10));"
                   onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
          </div>
        </div>
      </div>
    `).join('') || '<p style="font-size:0.85rem; color:var(--text-secondary);">Sin maquinaria registrada.</p>';
  },

  generarHtmlRubros() {
    const lista = this.datos?.seccion6?.rubros_vegetales || [];
    return lista.map((r, idx) => `
      <div class="card" style="background: var(--surface); padding: 12px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong id="rubro-titulo-${idx}">Rubro #${idx + 1}: ${r.rubro || 'Nuevo'}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="window.FORMULARIO.eliminarRubroVegetal(${idx})">🗑️</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
          <div class="rubro-autocomplete-wrap">
            <label style="font-size: 0.8rem;">Nombre del Rubro</label>
            <input type="text" enterkeyhint="next" id="rubro-input-${idx}" class="form-control" autocomplete="off"
                   value="${r.rubro || ''}" placeholder="Buscar o escribir rubro..."
                   onfocus="window.FORMULARIO.filtrarRubrosAutocomplete(${idx}, this.value)"
                   oninput="window.FORMULARIO.onInputNombreRubro(${idx}, this)"
                   onkeydown="window.FORMULARIO.navegarRubrosTeclado(${idx}, event)"
                   onblur="setTimeout(() => window.FORMULARIO.cerrarRubrosAutocomplete(${idx}), 160)">
            <div id="rubro-dropdown-${idx}" class="rubro-autocomplete-dropdown"></div>
          </div>
          <div id="rubro-subcampos-${idx}" style="display: ${r.rubro ? 'contents' : 'none'};">
            <div>
              <label style="font-size: 0.8rem; font-weight:700; color:var(--primary);">Superficie (ha)</label>
              <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" class="form-control editable-highlight-field" id="rubro-ha-${idx}" 
                     value="${this.valorInput(r.existente_ha)}" placeholder="0.0000"
                     oninput="window.FORMULARIO.onInputRubroHa(${idx}, this)"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 4)">
            </div>
            <div>
              <label style="font-size: 0.8rem; font-weight:700; color:var(--primary);">Distribución (%)</label>
              <input type="text" inputmode="decimal" enterkeyhint="next" data-numeric-field="1" class="form-control editable-highlight-field" id="rubro-pct-${idx}" 
                     value="${this.valorInput(r.existente_pct)}" placeholder="0.00"
                     oninput="window.FORMULARIO.onInputRubroPct(${idx}, this)"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 2)">
            </div>
            <div>
              <label style="font-size: 0.8rem;">Plantas / Densidad</label>
              <input type="text" inputmode="numeric" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                     value="${this.valorInput(r.existente_cantidad)}" placeholder="0"
                     oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion6.rubros_vegetales.${idx}.existente_cantidad', v === '' ? '' : parseInt(v, 10));"
                     onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
            </div>
            <div>
              <label style="font-size: 0.8rem;">Manejo</label>
              <select class="form-control" onchange="window.FORMULARIO.setVal('seccion6.rubros_vegetales.${idx}.manejo', this.value)">
                <option value="" ${!r.manejo ? 'selected' : ''}>— Seleccione una opción —</option>
                <option value="Convencional" ${r.manejo === 'Convencional' ? 'selected' : ''}>Convencional</option>
                <option value="Orgánico" ${r.manejo === 'Orgánico' ? 'selected' : ''}>Orgánico</option>
                <option value="Mixto" ${r.manejo === 'Mixto' ? 'selected' : ''}>Mixto</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    `).join('') || '<p style="font-size:0.85rem; color:var(--text-secondary);">Sin rubros vegetales agregados. Pulse "+ Agregar Rubro" para registrar.</p>';
  },

  generarHtmlAnimales() {
    const lista = this.datos?.seccion6?.produccion_animal || [];
    return lista.map((a, idx) => {
      const catObj = (window.CATALOGOS_DEFAULT?.produccion_animal || []).find(c => c.categoria === a.categoria);
      const propositos = catObj?.propositos_permitidos || [];
      return `
      <div class="card" style="background: var(--surface); padding: 12px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong id="animal-titulo-${idx}">Animal #${idx + 1}: ${a.categoria || 'Nueva especie'}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="window.FORMULARIO.eliminarAnimal(${idx})">🗑️</button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px;">
          <div>
            <label style="font-size: 0.8rem;">Especie</label>
            <select class="form-control" onchange="window.FORMULARIO.cambiarCategoriaAnimal(${idx}, this.value, this)">
              <option value="" ${!a.categoria ? 'selected' : ''}>— Seleccione especie —</option>
              ${(window.CATALOGOS_DEFAULT?.produccion_animal || []).map(ca => `<option value="${ca.categoria}" ${a.categoria === ca.categoria ? 'selected' : ''}>${ca.categoria}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Propósito</label>
            <select id="animal-proposito-${idx}" class="form-control" ${!a.categoria ? 'disabled' : ''} onchange="window.FORMULARIO.setVal('seccion6.produccion_animal.${idx}.proposito', this.value)">
              <option value="" ${!a.proposito ? 'selected' : ''}>${a.categoria ? '— Seleccione propósito —' : '— Primero elija especie —'}</option>
              ${propositos.map(pr => `<option value="${pr}" ${a.proposito === pr ? 'selected' : ''}>${pr}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem;">Cabezas</label>
            <input type="text" inputmode="numeric" enterkeyhint="next" data-numeric-field="1" class="form-control" 
                   value="${this.valorInput(a.existente_cantidad)}" placeholder="0"
                   oninput="const v = window.FORMULARIO.limpiarTextoNumerico(this, false, false); window.FORMULARIO.setVal('seccion6.produccion_animal.${idx}.existente_cantidad', v === '' ? '' : parseInt(v, 10));"
                   onblur="window.FORMULARIO.formatearInputNumerico(this, 0)">
          </div>
          <div>
            <label style="font-size: 0.8rem;">Superficie Pasto (ha)</label>
            <input type="text" inputmode="decimal" enterkeyhint="done" data-numeric-field="1" class="form-control" 
                   value="${this.valorInput(a.superficie_ha)}" placeholder="0.0000"
                   oninput="window.FORMULARIO.onInputAnimalHa(${idx}, this)"
                   onblur="window.FORMULARIO.formatearInputNumerico(this, 4)">
          </div>
        </div>
      </div>
    `;
    }).join('') || '<p style="font-size:0.85rem; color:var(--text-secondary);">Sin especies animales agregadas.</p>';
  },

  cambiarNaturaleza(val, selectEl = null) {
    this.preservarScroll(() => {
      this.setVal("seccion1.naturaleza", val);
      const lblNombre = document.getElementById("lbl-s1-nombre");
      if (lblNombre) lblNombre.textContent = val === "JURÍDICA" ? "Razón Social" : "Nombre y Apellidos";
      const lblCedula = document.getElementById("lbl-s1-cedula");
      if (lblCedula) lblCedula.textContent = val === "JURÍDICA" ? "RIF" : "Cédula / RIF";
      const naturalWrap = document.getElementById("s1-campos-persona-natural");
      if (naturalWrap) naturalWrap.style.display = val === "JURÍDICA" ? "none" : "grid";
      const redWrap = document.getElementById("s1-campos-red");
      if (redWrap) redWrap.style.display = val === "RED" ? "grid" : "none";
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  cambiarEstado(nuevoEstado, selectEl = null) {
    const prevEstado = this.datos.seccion1.estado || "";
    const tieneHijos = !!(this.datos.seccion1.municipio || this.datos.seccion1.parroquia);
    if (prevEstado && nuevoEstado !== prevEstado && tieneHijos) {
      if (!confirm("Al cambiar el Estado se limpiarán el Municipio y la Parroquia seleccionados. ¿Desea continuar?")) {
        if (selectEl) selectEl.value = prevEstado;
        return;
      }
    }

    this.preservarScroll(() => {
      this.setVal("seccion1.estado", nuevoEstado);
      this.datos.estado = nuevoEstado;
      this.setVal("seccion1.municipio", "");
      this.setVal("seccion1.parroquia", "");

      const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];
      const estadoObj = nuevoEstado ? estados.find(e => e.estado === nuevoEstado) : null;
      const municipios = estadoObj?.municipios || [];

      const selMun = document.getElementById("select-s1-municipio");
      if (selMun) {
        selMun.disabled = !nuevoEstado;
        selMun.innerHTML = `<option value="" selected>${nuevoEstado ? '— Seleccione un municipio —' : '— Primero elija un estado —'}</option>` +
          municipios.map(m => `<option value="${m.municipio}">${m.municipio}</option>`).join('');
      }

      const selParr = document.getElementById("select-s1-parroquia");
      if (selParr) {
        selParr.disabled = true;
        selParr.innerHTML = `<option value="" selected>— Primero elija un municipio —</option>`;
      }

      const inpSector = document.getElementById("input-s1-sector");
      if (inpSector && !this.datos.seccion1.sector) {
        inpSector.disabled = true;
        inpSector.placeholder = "— Primero elija una parroquia —";
      }
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  cambiarMunicipio(nuevoMun, selectEl = null) {
    this.preservarScroll(() => {
      this.setVal("seccion1.municipio", nuevoMun);
      this.setVal("seccion1.parroquia", "");

      const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];
      const estadoObj = this.datos.seccion1.estado ? estados.find(e => e.estado === this.datos.seccion1.estado) : null;
      const munObj = nuevoMun && estadoObj ? (estadoObj.municipios || []).find(m => m.municipio === nuevoMun) : null;
      const parroquias = munObj?.parroquias || [];

      const selParr = document.getElementById("select-s1-parroquia");
      if (selParr) {
        selParr.disabled = !nuevoMun;
        selParr.innerHTML = `<option value="" selected>${nuevoMun ? '— Seleccione una parroquia —' : '— Primero elija un municipio —'}</option>` +
          parroquias.map(p => `<option value="${p}">${p}</option>`).join('');
      }

      const inpSector = document.getElementById("input-s1-sector");
      if (inpSector && !this.datos.seccion1.sector) {
        inpSector.disabled = true;
        inpSector.placeholder = "— Primero elija una parroquia —";
      }
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  cambiarParroquia(nuevaParr, selectEl = null) {
    this.preservarScroll(() => {
      this.setVal("seccion1.parroquia", nuevaParr);
      const inpSector = document.getElementById("input-s1-sector");
      if (inpSector) {
        const habilitado = Boolean(nuevaParr || this.datos.seccion1.sector);
        inpSector.disabled = !habilitado;
        inpSector.placeholder = habilitado ? "Ej. Sector El Molino" : "— Primero elija una parroquia —";
      }
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  toggleOverrideSuperficie(btnEl = null) {
    if (this.datos.seccion1.superficie_origen === "CALCULADA_MAPA") {
      const ok = confirm("⚠️ La superficie debe calcularse desde las coordenadas del mapa. El ingreso manual es solo para emergencias o respaldo. ¿Desea habilitar edición manual?");
      if (ok) {
        this.datos.seccion1.superficie_origen = "MANUAL_RESPALDO";
        if (!this.datos.seccion1.superficie_predio_ha) {
          this.datos.seccion1.superficie_predio_ha = "";
        }
      }
    } else {
      this.datos.seccion1.superficie_origen = "CALCULADA_MAPA";
    }

    this.preservarScroll(() => {
      const esMapa = this.datos.seccion1.superficie_origen === "CALCULADA_MAPA";
      const badge = document.getElementById("s1-superficie-badge");
      if (badge) {
        badge.className = `badge ${esMapa ? 'badge-green' : 'badge-yellow'}`;
        badge.textContent = esMapa ? '🧮 Calculado del mapa' : '✏️ Ingreso manual (respaldo)';
      }
      const inp = document.getElementById("input-s1-superficie-total");
      if (inp) {
        inp.readOnly = esMapa;
        const total = this.parseDecimal(this.datos.seccion1.superficie_predio_ha);
        inp.value = esMapa ? (total > 0 ? total.toFixed(4) : "") : this.valorInput(this.datos.seccion1.superficie_predio_ha);
      }
      const btn = btnEl || document.getElementById("btn-override-superficie");
      if (btn) btn.textContent = esMapa ? '✏️ Override' : '🔄 Al mapa';
    });
  },

  cambiarTipoInfraestructura(idx, val, selectEl = null) {
    this.preservarScroll(() => {
      this.setVal(`seccion4.infraestructuras.${idx}.tipo`, val);
      const sub = document.getElementById(`infra-subcampos-${idx}`);
      if (sub) sub.style.display = val ? "contents" : "none";
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  cambiarDeseaTransformar(val, selectEl = null) {
    this.preservarScroll(() => {
      this.setVal("seccion7.desea_transformar", val);
      const campo = document.getElementById("s7-campo-transformacion");
      if (campo) campo.style.display = val === "SI" ? "block" : "none";
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  onInputNombreRubro(idx, inputEl) {
    const val = inputEl ? inputEl.value : "";
    this.setVal(`seccion6.rubros_vegetales.${idx}.rubro`, val);
    const t = document.getElementById(`rubro-titulo-${idx}`);
    if (t) t.textContent = `Rubro #${idx + 1}: ${val || 'Nuevo'}`;
    const sub = document.getElementById(`rubro-subcampos-${idx}`);
    if (sub && val && val.trim()) {
      sub.style.display = "contents";
    }
    this.filtrarRubrosAutocomplete(idx, val);
  },

  toggleArrayItem(path, item) {
    const parts = path.split(".");
    let curr = this.datos;
    for (let i = 0; i < parts.length - 1; i++) curr = curr[parts[i]];
    const arr = curr[parts[parts.length - 1]];
    const idx = arr.indexOf(item);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(item);
  },

  agregarInfraestructura() {
    this.datos.seccion4.infraestructuras.push({
      tipo: "", materiales: "", condicion: "", servicios: "", area_m2: "", proposito: ""
    });
    this.preservarScroll(() => {
      const list = document.getElementById("infra-list");
      if (list) list.innerHTML = this.generarHtmlInfraestructuras();
    });
  },

  eliminarInfraestructura(idx) {
    this.datos.seccion4.infraestructuras.splice(idx, 1);
    this.preservarScroll(() => {
      const list = document.getElementById("infra-list");
      if (list) list.innerHTML = this.generarHtmlInfraestructuras();
    });
  },

  agregarRiego() {
    if (!Array.isArray(this.datos.seccion4.riegos)) this.datos.seccion4.riegos = [];
    this.datos.seccion4.riegos.push({
      tipo: "", condicion: "", area_ha: "", observacion: ""
    });
    this.preservarScroll(() => {
      const list = document.getElementById("riegos-list");
      if (list) list.innerHTML = this.generarHtmlRiegos();
    });
  },

  eliminarRiego(idx) {
    this.datos.seccion4.riegos.splice(idx, 1);
    this.preservarScroll(() => {
      const list = document.getElementById("riegos-list");
      if (list) list.innerHTML = this.generarHtmlRiegos();
    });
  },

  agregarMaquinaria() {
    if (!Array.isArray(this.datos.seccion4.maquinaria)) this.datos.seccion4.maquinaria = [];
    this.datos.seccion4.maquinaria.push({
      tipo: "", condicion: "", cantidad: "", observacion: ""
    });
    this.preservarScroll(() => {
      const list = document.getElementById("maquinaria-list");
      if (list) list.innerHTML = this.generarHtmlMaquinaria();
    });
  },

  eliminarMaquinaria(idx) {
    this.datos.seccion4.maquinaria.splice(idx, 1);
    this.preservarScroll(() => {
      const list = document.getElementById("maquinaria-list");
      if (list) list.innerHTML = this.generarHtmlMaquinaria();
    });
  },

  agregarRubroVegetal() {
    this.datos.seccion6.rubros_vegetales.push({
      rubro: "", existente_cantidad: "", existente_ha: "", existente_pct: "", deseado_cantidad: "", deseado_ha: "", deseado_pct: "", manejo: "", observacion: ""
    });
    this.recalcularCuadroSuperficie();
    this.preservarScroll(() => {
      const list = document.getElementById("rubros-list");
      if (list) list.innerHTML = this.generarHtmlRubros();
      this.actualizarDomSuperficieYBarra();
    });
  },

  eliminarRubroVegetal(idx) {
    this.datos.seccion6.rubros_vegetales.splice(idx, 1);
    this.recalcularCuadroSuperficie();
    this.preservarScroll(() => {
      const list = document.getElementById("rubros-list");
      if (list) list.innerHTML = this.generarHtmlRubros();
      this.actualizarDomSuperficieYBarra();
    });
  },

  agregarAnimal() {
    this.datos.seccion6.produccion_animal.push({
      categoria: "", proposito: "", existente_cantidad: "", deseado_cantidad: "", superficie_ha: "", observacion: ""
    });
    this.recalcularCuadroSuperficie();
    this.preservarScroll(() => {
      const list = document.getElementById("animales-list");
      if (list) list.innerHTML = this.generarHtmlAnimales();
      this.actualizarDomSuperficieYBarra();
    });
  },

  eliminarAnimal(idx) {
    this.datos.seccion6.produccion_animal.splice(idx, 1);
    this.recalcularCuadroSuperficie();
    this.preservarScroll(() => {
      const list = document.getElementById("animales-list");
      if (list) list.innerHTML = this.generarHtmlAnimales();
      this.actualizarDomSuperficieYBarra();
    });
  },

  cambiarCategoriaAnimal(idx, val, selectEl = null) {
    this.preservarScroll(() => {
      if (!this.datos.seccion6.produccion_animal[idx]) return;
      this.datos.seccion6.produccion_animal[idx].categoria = val;
      this.datos.seccion6.produccion_animal[idx].proposito = "";

      const titulo = document.getElementById(`animal-titulo-${idx}`);
      if (titulo) titulo.textContent = `Animal #${idx + 1}: ${val || 'Nueva especie'}`;

      const selProp = document.getElementById(`animal-proposito-${idx}`);
      if (selProp) {
        const catObj = (window.CATALOGOS_DEFAULT?.produccion_animal || []).find(c => c.categoria === val);
        const propositos = catObj?.propositos_permitidos || [];
        selProp.disabled = !val;
        selProp.innerHTML = `<option value="" selected>${val ? '— Seleccione propósito —' : '— Primero elija especie —'}</option>` +
          propositos.map(pr => `<option value="${pr}">${pr}</option>`).join('');
      }
    }, selectEl);
    this.programarActualizacionPestanias(150);
  },

  actualizarContadorObs() {
    const el = document.getElementById("observaciones-input");
    const cont = document.getElementById("obs-contador");
    if (el && cont) {
      cont.textContent = `${el.value.length} / 1500 caracteres`;
    }
  },

  async guardarInspeccionLocal(mostrarToast = true) {
    if (!this.datos || !window.DB) return;
    this.datos.estado = this.datos.seccion1.estado;
    if (mostrarToast) {
      this.datos.es_borrador = true;
      this.datos.estado_sync = "borrador";
    }
    const fotos = window.CAMARA?.fotos || [];
    await window.DB.guardarInspeccionCompleta(this.datos, this.datos.seccion8.lotes || [], fotos);
    if (window.PANEL_DASHBOARD?.actualizarContadoresTiempoReal) {
      window.PANEL_DASHBOARD.actualizarContadoresTiempoReal();
    }
    if (mostrarToast) {
      alert("Borrador guardado localmente en la base de datos segura.");
    }
  },

  async confirmarYFinalizar() {
    if (!this.datos) return;
    const res = this.validarFormularioCompleto();
    if (!res.ok) {
      alert(`⚠️ Atención:\n${res.mensaje}`);
      this.cambiarSeccion(res.seccion);
      return;
    }

    const conf = confirm(`¿Confirma el registro de la inspección para ${this.datos.seccion1.nombre_apellidos} (${this.datos.seccion1.cedula_rif}) con una superficie de ${parseFloat(this.datos.seccion1.superficie_predio_ha).toFixed(4)} ha?`);
    if (!conf) return;

    // Protección crítica contra sobrescritura accidental de inspecciones ya finalizadas
    if (!this.modoEdicion && window.DB) {
      const previa = await window.DB.get("inspecciones", this.datos.id_inspeccion);
      if (previa && !previa.es_borrador) {
        this.datos.id_inspeccion = window.UTILS ? window.UTILS.uuidv4() : String(Date.now());
        this.datos.timestamp_inspeccion = new Date().toISOString();
      }
    } else if (this.modoEdicion) {
      this.datos.fecha_correccion = new Date().toISOString();
      this.datos.correo_editor = window.AUTH?.usuarioActual?.correo || this.datos.correo_editor;
    }

    this.datos.es_borrador = false;
    this.datos.estado_sync = "guardada_local";
    this.datos.estado = this.datos.seccion1.estado;
    if (!this.modoEdicion && window.AUTH?.usuarioActual?.correo) {
      this.datos.correo_creador = window.AUTH.usuarioActual.correo;
      this.datos.correo_editor = window.AUTH.usuarioActual.correo;
    }

    // Pre-poblar contenido y nombre de CSV antes de encolar para Google Sheets
    if (window.CSV && this.datos.seccion8.lotes?.length) {
      this.datos.csv_coordenadas_contenido = window.CSV.generarContenidoCsv(this.datos.seccion8.lotes);
      this.datos.nombre_archivo_csv = window.CSV.generarNombreArchivo(this.datos);
      this.datos.csv_generado = "SI";
      this.datos.fecha_csv = new Date().toISOString();
    }

    const fotos = (window.CAMARA?.fotos || []).map(f => ({
      ...f,
      id_inspeccion: this.datos.id_inspeccion
    }));
    this.datos.fotos = fotos.map(f => ({
      id_foto: f.id_foto,
      nombre_lote: f.nombre_lote,
      timestamp_foto: f.timestamp_foto,
      utm_este: f.utm_este,
      utm_norte: f.utm_norte,
      zona_utm: f.zona_utm
    }));

    if (window.DB) {
      await window.DB.guardarInspeccionCompleta(this.datos, this.datos.seccion8.lotes || [], fotos);
    }

    // Descargar archivo CSV si tiene lotes
    if (window.CSV && this.datos.seccion8.lotes?.length) {
      window.CSV.descargarCsv(this.datos, this.datos.seccion8.lotes);
    }

    // Limpiar por completo el estado de la ficha finalizada para que el autoguardado nunca la resucite
    this.detenerAutoguardado();
    localStorage.removeItem("arq3d_borrador_formulario");
    this.datos = null;
    this.modoEdicion = false;
    this.seccionActiva = 1;
    this.pestanasIntentadasConError = {};

    if (window.CAMARA) {
      window.CAMARA.limpiarFotos();
    }
    if (window.MAPA) {
      window.MAPA.lotes = [];
      window.MAPA.puntosEnCurso = [];
      window.MAPA.modoEdicionVertices = false;
    }

    if (navigator.onLine && window.SYNC?.procesarCola) {
      window.SYNC.procesarCola();
    }
    if (window.PANEL_DASHBOARD?.actualizarContadoresTiempoReal) {
      window.PANEL_DASHBOARD.actualizarContadoresTiempoReal();
    }

    alert("✅ ¡Inspección completada y guardada con éxito!\nHa quedado encolada para sincronización y carga a Google Sheets/Drive.");

    if (window.APP) {
      window.APP.navegarA("inicio");
    }
  }
};
