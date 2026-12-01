// mapa.js — Módulo de cartografía georreferenciada Leaflet, trazado de polígonos de campo, mira central, zoom profundo y edición de vértices

window.MAPA = {
  mapInstance: null,
  containerIdActual: null,
  capaPoligonos: null,
  capaMarcadores: null,
  capaFotos: null,
  capaGps: null,
  marcadorUsuario: null,
  circuloPrecision: null,
  marcadoresVertices: [],
  marcadoresLotesCerrados: [],
  mostrarFotosEnMapa: true,
  UMBRAL_CLUSTERING_FOTOS: 10,
  
  lotes: [],
  loteActual: null,
  
  seguimientoGpsActivo: true, // GPS satelital activo por defecto para precisión continua
  autoCentrarGps: true,
  modoEdicionVertices: false,
  
  puntosEnCurso: [],
  poligonoTemporal: null,
  lineaTemporal: null,
  
  watchGpsId: null,
  ultimaPosicionGps: null,
  tileLayer: null,
  esPantallaCompleta: false,

  // Refresca la capa satelital e invalida tamaño para evitar pantalla gris
  refrescarMapa() {
    if (!this.mapInstance) return;
    setTimeout(() => {
      try {
        this.mapInstance.invalidateSize(true);
        if (this.tileLayer) {
          this.tileLayer.redraw();
        }
      } catch (e) {
        console.warn("Aviso al refrescar mapa:", e);
      }
    }, 100);
  },

  // Inicializa el mapa en cualquier contenedor (inline Sección 8 o Fullscreen)
  initEnContenedor(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (this.mapInstance && this.containerIdActual === containerId && el.querySelector(".leaflet-pane")) {
      this.refrescarMapa();
      this.actualizarBotoneraFlotante();
      this.actualizarPanelMetricas();
      this.dibujarMarcadoresFotos();
      return;
    }

    this.containerIdActual = containerId;

    if (this.mapInstance) {
      this.detenerGpsContinuo();
      this.mapInstance.remove();
      this.mapInstance = null;
    }

    // Coordenadas iniciales por defecto (Venezuela - Los Andes / Táchira)
    const latInit = 8.134;
    const lonInit = -71.986;

    // ZOOM PROFUNDO: maxZoom 22 para máxima precisión en linderos pequeños
    this.mapInstance = L.map(containerId, {
      center: [latInit, lonInit],
      zoom: 16,
      maxZoom: 22,
      zoomControl: false
    });

    // Control de zoom en esquina superior izquierda
    L.control.zoom({ position: "topleft" }).addTo(this.mapInstance);

    // Capa satelital oficial Esri World Imagery con soporte de zoom profundo escalado
    this.tileLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri &mdash; Inspecciones ARQ 3D",
      maxNativeZoom: 19,
      maxZoom: 22
    }).addTo(this.mapInstance);

    this.capaPoligonos = L.featureGroup().addTo(this.mapInstance);
    this.capaFotos = L.featureGroup().addTo(this.mapInstance);
    this.capaMarcadores = L.featureGroup().addTo(this.mapInstance);
    this.capaGps = L.featureGroup().addTo(this.mapInstance);
    this.marcadoresVertices = [];
    this.marcadoresLotesCerrados = [];

    // BLOQUEO ESTRICTO: NO permitir marcar vértices al tocar la pantalla libremente
    // Solo se marcan con el botón (+) apuntando con la mira central

    // Al arrastrar el mapa manualmente, pausar autocentrado forzado para permitir apuntar libremente con la mira
    this.mapInstance.on("dragstart", () => {
      this.autoCentrarGps = false;
    });

    // ACTUALIZACIÓN DE COORDENADAS DESDE EL CENTRO (MIRA CENTRAL)
    const actualizarCentro = () => {
      if (!this.mapInstance) return;
      const centro = this.mapInstance.getCenter();
      this.actualizarCoordenadasEnVivo(centro.lat, centro.lng);
    };

    this.mapInstance.on("move", actualizarCentro);
    this.mapInstance.on("moveend", actualizarCentro);
    this.mapInstance.on("zoomend", () => {
      actualizarCentro();
      this.dibujarMarcadoresFotos();
    });

    // Cargar lotes si ya existen en el formulario
    if (window.FORMULARIO?.datos?.seccion8?.lotes?.length) {
      this.lotes = JSON.parse(JSON.stringify(window.FORMULARIO.datos.seccion8.lotes));
      this.dibujarLotesExistentes();
    } else {
      this.lotes = [];
    }

    // Inyectar mira central, menú ⋯, botón flotante de galería y barra de herramientas
    this.asegurarElementosInterfazFlotante(el);

    // Iniciar geolocalización continua
    this.iniciarGpsContinuo();

    // Actualizar lectura inicial de la mira y marcadores de fotos
    setTimeout(actualizarCentro, 150);
    this.actualizarPanelMetricas();
    this.actualizarBotoneraFlotante();
    this.dibujarMarcadoresFotos();
  },

  // Asegura la presencia de la mira central, menú ⋯, FAB de galería y barra flotante
  asegurarElementosInterfazFlotante(mapEl) {
    const parent = mapEl.parentElement;
    if (!parent) return;

    // 1. Mira Central fija
    let crosshair = parent.querySelector(".map-crosshair");
    if (!crosshair) {
      crosshair = document.createElement("div");
      crosshair.className = "map-crosshair";
      crosshair.innerHTML = `
        <div class="map-crosshair-line-h"></div>
        <div class="map-crosshair-line-v"></div>
        <div class="map-crosshair-circle"></div>
        <div class="map-crosshair-center-dot"></div>
      `;
      parent.appendChild(crosshair);
    }

    // 2. Badge de estado GPS superior + Menú "⋯"
    let badgeGps = parent.querySelector(".map-gps-badge");
    if (!badgeGps) {
      badgeGps = document.createElement("div");
      badgeGps.className = "map-gps-badge";
      badgeGps.innerHTML = '<span class="badge badge-yellow">🛰️ GPS: Conectando...</span>';
      parent.appendChild(badgeGps);
    }

    let moreWrap = parent.querySelector(".map-more-menu-wrap");
    if (!moreWrap) {
      moreWrap = document.createElement("div");
      moreWrap.className = "map-more-menu-wrap";
      moreWrap.innerHTML = `
        <button type="button" class="map-more-menu-btn" onclick="window.MAPA.alternarMenuOpciones(this)" title="Opciones del mapa">⋯</button>
        <div class="map-more-menu-dropdown" style="display: none;">
          <label class="map-more-menu-item" style="cursor: pointer;">
            <input type="checkbox" class="chk-toggle-fotos-mapa" ${this.mostrarFotosEnMapa ? "checked" : ""} onchange="window.MAPA.alternarVisibilidadFotos(this.checked)">
            <span>📷 Mostrar/ocultar fotos en el mapa</span>
          </label>
          <button type="button" class="map-more-menu-item" onclick="window.MAPA.cerrarMenusOpciones(); window.CAMARA?.abrirGaleria();">
            📸 Ver todas las fotos
          </button>
          <button type="button" class="map-more-menu-item" onclick="window.MAPA.cerrarMenusOpciones(); window.MAPA.abrirPanelLotes();">
            📋 Lotes del predio
          </button>
          <button type="button" class="map-more-menu-item" onclick="window.MAPA.cerrarMenusOpciones(); window.MAPA.centrarEnGps();">
            🛰️ Centrar en GPS
          </button>
        </div>
      `;
      parent.appendChild(moreWrap);
    }

    // 3. Botón flotante de galería (esquina inferior derecha encima del panel de métricas)
    let photoFab = parent.querySelector(".map-photo-fab");
    if (!photoFab) {
      photoFab = document.createElement("button");
      photoFab.type = "button";
      photoFab.className = "map-photo-fab";
      photoFab.title = "Ver galería de fotos de la inspección";
      photoFab.onclick = () => {
        if (window.CAMARA) window.CAMARA.abrirGaleria();
      };
      const totalFotos = window.CAMARA?.fotos?.length || 0;
      photoFab.innerHTML = `
        <span>📷</span>
        <span id="map-photo-fab-count" class="map-photo-fab-badge" style="display: ${totalFotos > 0 ? "flex" : "none"};">${totalFotos}</span>
      `;
      parent.appendChild(photoFab);
    }

    // 4. Barra flotante inferior
    let toolbar = parent.querySelector(".map-floating-toolbar");
    if (!toolbar) {
      toolbar = document.createElement("div");
      toolbar.className = "map-floating-toolbar";
      toolbar.id = "map-floating-toolbar";
      parent.appendChild(toolbar);
    }

    if (window.CAMARA?.actualizarFabBadge) {
      window.CAMARA.actualizarFabBadge();
    }
  },

  alternarMenuOpciones(btn) {
    const wrap = btn?.closest(".map-more-menu-wrap");
    const menu = wrap?.querySelector(".map-more-menu-dropdown");
    if (!menu) return;
    const estabaAbierto = menu.style.display === "block";
    this.cerrarMenusOpciones();
    if (!estabaAbierto) {
      const chk = menu.querySelector(".chk-toggle-fotos-mapa");
      if (chk) chk.checked = this.mostrarFotosEnMapa;
      menu.style.display = "block";
    }
  },

  cerrarMenusOpciones() {
    document.querySelectorAll(".map-more-menu-dropdown").forEach(m => {
      m.style.display = "none";
    });
  },

  alternarVisibilidadFotos(visible) {
    this.mostrarFotosEnMapa = !!visible;
    document.querySelectorAll(".chk-toggle-fotos-mapa").forEach(chk => {
      chk.checked = this.mostrarFotosEnMapa;
    });
    this.dibujarMarcadoresFotos();
  },

  // MIRA CENTRAL: ACTUALIZACIÓN DE COORDENADAS EN VIVO
  actualizarCoordenadasEnVivo(lat, lon) {
    if (!window.UTILS) return;
    const utm = window.UTILS.latLonToUtm(lat, lon);
    
    const elsUtm = document.querySelectorAll("#metric-utm, #metric-utm-full");
    elsUtm.forEach(el => {
      el.textContent = `UTM E: ${utm.este} / N: ${utm.norte}`;
    });

    const elsZona = document.querySelectorAll("#metric-zona, #metric-zona-full");
    elsZona.forEach(el => {
      el.textContent = `Zona: ${utm.zona}`;
    });
  },

  // BARRA FLOTANTE INFERIOR DE ACCIONES RÁPIDAS
  actualizarBotoneraFlotante() {
    const toolbars = document.querySelectorAll(".map-floating-toolbar");
    if (!toolbars.length) return;

    const numPts = this.puntosEnCurso.length;
    const puedeCerrar = numPts >= 4;
    const totalLotes = this.lotes.length;

    const htmlControles = `
      <!-- Botón 1: (+) Grande y llamativo para marcar vértice con la mira -->
      <button class="map-float-btn map-float-btn-primary" 
              style="font-size: 1.25rem; font-weight: 900; color: #FFC107; padding: 4px 18px; min-width: 52px;"
              onclick="window.MAPA.marcarVerticeEnMira()" 
              title="Marcar vértice con la mira central">
        (+)
      </button>

      <!-- Botón 2: Quitar Último Vértice (Solo ícono) -->
      <button class="map-float-btn map-float-btn-secondary" 
              ${numPts === 0 ? 'disabled' : ''} 
              onclick="window.MAPA.deshacerUltimoPunto()" 
              title="Quitar último vértice">
        ↩️
      </button>

      <!-- Botón 3: Editar / Mover Vértices (En curso y lotes cerrados) -->
      <button class="map-float-btn ${this.modoEdicionVertices ? 'map-float-btn-editing' : 'map-float-btn-secondary'}" 
              ${(numPts === 0 && totalLotes === 0) ? 'disabled' : ''} 
              onclick="window.MAPA.alternarEdicionVertices()" 
              title="Editar o mover vértices (en curso y lotes guardados)">
        ✋ Editar
      </button>

      <!-- Botón 4: Cerrar Lote (Habilitado con >= 4 vértices) -->
      <button class="map-float-btn ${puedeCerrar ? 'map-float-btn-primary' : 'map-float-btn-secondary'}" 
              ${!puedeCerrar ? 'disabled' : ''} 
              onclick="window.MAPA.cerrarPoligonoActual()" 
              title="Cerrar el polígono del lote actual (mínimo 4 vértices)">
        ✅ Cerrar (${numPts})
      </button>

      <!-- Botón 5: Borrar trazado en curso -->
      <button class="map-float-btn map-float-btn-danger" 
              ${numPts === 0 ? 'disabled' : ''} 
              onclick="window.MAPA.reiniciarPoligonoActual()" 
              title="Borrar vértices en curso">
        🗑️ Borrar
      </button>
    `;

    toolbars.forEach(tb => {
      tb.innerHTML = htmlControles;
    });
  },

  // MARCAR VÉRTICE: Toma las coordenadas exactas de donde apunta la mira central
  marcarVerticeEnMira() {
    if (!this.mapInstance) return;
    const centro = this.mapInstance.getCenter();
    this.agregarVerticeCoordenadas(centro.lat, centro.lng);
  },

  agregarVerticeCoordenadas(lat, lon) {
    const orden = this.puntosEnCurso.length + 1;
    const utm = window.UTILS ? window.UTILS.latLonToUtm(lat, lon) : { este: Math.round(lon), norte: Math.round(lat), zona: "19N" };
    
    const altGps = (this.ultimaPosicionGps && typeof this.ultimaPosicionGps.altitude === "number" && isFinite(this.ultimaPosicionGps.altitude))
      ? Math.round(this.ultimaPosicionGps.altitude)
      : null;

    const punto = {
      orden,
      lat,
      lon,
      utm_este: utm.este,
      utm_norte: utm.norte,
      altitud: altGps
    };

    this.puntosEnCurso.push(punto);

    if (navigator.vibrate) {
      navigator.vibrate(35);
    }

    this.crearMarcadorVerticeEnCurso(punto, this.puntosEnCurso.length - 1);
    this.redibujarPoligonoTemporal();
    this.actualizarPanelMetricas();
    this.actualizarBotoneraFlotante();
  },

  crearMarcadorVerticeEnCurso(punto, idx) {
    const icon = L.divIcon({
      className: "vertex-marker",
      html: `<div style="background:#1B5E20; color:#fff; border:2px solid #FFC107; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:12px; box-shadow:0 2px 8px rgba(0,0,0,0.5); cursor:${this.modoEdicionVertices ? 'move' : 'pointer'};">${punto.orden}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const marker = L.marker([punto.lat, punto.lon], {
      icon,
      draggable: this.modoEdicionVertices,
      zIndexOffset: 200
    }).addTo(this.capaMarcadores);

    marker.on("drag", (e) => {
      const pos = e.target.getLatLng();
      punto.lat = pos.lat;
      punto.lon = pos.lng;
      const utm = window.UTILS ? window.UTILS.latLonToUtm(pos.lat, pos.lng) : { este: Math.round(pos.lng), norte: Math.round(pos.lat), zona: "19N" };
      punto.utm_este = utm.este;
      punto.utm_norte = utm.norte;
      this.redibujarPoligonoTemporal();
      this.actualizarPanelMetricas();
    });

    marker.on("click", () => {
      if (this.modoEdicionVertices) {
        if (confirm(`¿Desea eliminar el Vértice #${punto.orden}?`)) {
          this.eliminarVerticePorIndice(idx);
        }
      }
    });

    this.marcadoresVertices.push(marker);
  },

  // EDICIÓN DE VÉRTICES: En curso y de lotes ya cerrados
  alternarEdicionVertices() {
    this.modoEdicionVertices = !this.modoEdicionVertices;

    // 1. Alternar arrastre en puntos en curso
    this.marcadoresVertices.forEach(m => {
      if (this.modoEdicionVertices) m.dragging.enable();
      else m.dragging.disable();
    });

    // 2. Alternar edición de vértices en lotes ya cerrados
    this.actualizarEdicionLotesCerrados();
    this.actualizarBotoneraFlotante();
  },

  actualizarEdicionLotesCerrados() {
    // Limpiar marcadores de lotes cerrados previos
    this.marcadoresLotesCerrados.forEach(m => {
      if (this.mapInstance) this.mapInstance.removeLayer(m);
    });
    this.marcadoresLotesCerrados = [];

    if (!this.modoEdicionVertices) {
      // Guardar cambios en el formulario si se modificaron lotes cerrados
      this.actualizarFormularioConSuperficie();
      return;
    }

    // Crear marcadores interactivos para cada vértice de los lotes cerrados
    this.lotes.forEach((lote, lIdx) => {
      if (!lote.vertices || !lote.vertices.length) return;

      lote.vertices.forEach((v, vIdx) => {
        const iconLote = L.divIcon({
          className: "vertex-marker-closed",
          html: `<div style="background:#E65100; color:#fff; border:2px solid #FFC107; border-radius:50%; width:26px; height:26px; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:11px; box-shadow:0 2px 6px rgba(0,0,0,0.5); cursor:move;">${v.orden || (vIdx + 1)}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13]
        });

        const mClosed = L.marker([v.lat, v.lon], { icon: iconLote, draggable: true, zIndexOffset: 200 }).addTo(this.capaMarcadores);

        // Arrastrar vértice de lote cerrado: recalcula polígono y superficie al vuelo
        mClosed.on("drag", (e) => {
          const pos = e.target.getLatLng();
          v.lat = pos.lat;
          v.lon = pos.lng;
          const utm = window.UTILS ? window.UTILS.latLonToUtm(v.lat, v.lon) : { este: Math.round(v.lon), norte: Math.round(v.lat) };
          v.utm_este = utm.este;
          v.utm_norte = utm.norte;

          const coords = lote.vertices.map(p => [p.lat, p.lon]);
          const area = window.UTILS ? window.UTILS.calcularAreaPoligono(coords) : { m2: 0, ha: 0 };
          lote.area_m2 = area.m2;
          lote.area_ha = area.ha;

          this.dibujarLotesExistentes();
          this.actualizarPanelMetricas();
        });

        // Tocar vértice para eliminarlo
        mClosed.on("click", () => {
          if (confirm(`¿Desea eliminar el vértice #${v.orden || (vIdx + 1)} de '${lote.nombre}'?`)) {
            if (lote.vertices.length <= 4) {
              alert("⚠️ Un polígono cerrado no puede tener menos de 4 vértices según la norma técnica.");
              return;
            }
            lote.vertices.splice(vIdx, 1);
            lote.vertices.forEach((pt, i) => pt.orden = i + 1);

            const coords = lote.vertices.map(p => [p.lat, p.lon]);
            const area = window.UTILS ? window.UTILS.calcularAreaPoligono(coords) : { m2: 0, ha: 0 };
            lote.area_m2 = area.m2;
            lote.area_ha = area.ha;

            this.dibujarLotesExistentes();
            this.actualizarFormularioConSuperficie();
            this.actualizarEdicionLotesCerrados();
          }
        });

        this.marcadoresLotesCerrados.push(mClosed);
      });
    });
  },

  eliminarVerticePorIndice(idx) {
    if (idx < 0 || idx >= this.puntosEnCurso.length) return;
    this.puntosEnCurso.splice(idx, 1);
    this.redibujarTodosLosVerticesEnCurso();
    this.actualizarPanelMetricas();
    this.actualizarBotoneraFlotante();
  },

  deshacerUltimoPunto() {
    if (!this.puntosEnCurso.length) return;
    this.puntosEnCurso.pop();
    this.redibujarTodosLosVerticesEnCurso();
    this.actualizarPanelMetricas();
    this.actualizarBotoneraFlotante();
  },

  redibujarTodosLosVerticesEnCurso() {
    this.capaMarcadores.clearLayers();
    this.marcadoresVertices = [];

    this.puntosEnCurso.forEach((p, idx) => {
      p.orden = idx + 1;
      this.crearMarcadorVerticeEnCurso(p, idx);
    });

    this.redibujarPoligonoTemporal();
  },

  reiniciarPoligonoActual() {
    if (this.puntosEnCurso.length > 0) {
      if (!confirm("¿Desea borrar los vértices en curso del polígono actual?")) return;
    }
    this.puntosEnCurso = [];
    this.capaMarcadores.clearLayers();
    this.marcadoresVertices = [];
    if (this.poligonoTemporal) {
      this.mapInstance.removeLayer(this.poligonoTemporal);
      this.poligonoTemporal = null;
    }
    this.actualizarPanelMetricas();
    this.actualizarBotoneraFlotante();
  },

  // GEOLOCALIZACIÓN SATELITAL CONTINUA (Controlada desde badge superior)
  iniciarGpsContinuo() {
    if (!navigator.geolocation) {
      this.actualizarBadgeGps("⚠️ GPS no soportado", "badge-red");
      return;
    }

    this.actualizarBadgeGps("🛰️ Conectando...", "badge-yellow");

    const opcionesGps = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 1000
    };

    const exitoGps = (pos) => {
      const { latitude, longitude, accuracy, altitude } = pos.coords;
      const altVal = (typeof altitude === "number" && isFinite(altitude)) ? Math.round(altitude) : null;
      this.ultimaPosicionGps = { lat: latitude, lon: longitude, accuracy, altitude: altVal };

      this.actualizarMarcadorUsuario(latitude, longitude, accuracy);

      if (this.autoCentrarGps && this.mapInstance) {
        this.mapInstance.panTo([latitude, longitude]);
      }
    };

    const errorGps = (err) => {
      console.warn("Aviso GPS:", err.code, err.message);
      let mensaje = "⚠️ Señal GPS débil";
      if (err.code === 1) mensaje = "🚫 Permiso denegado";
      else if (err.code === 2) mensaje = "⚠️ Sin posición";
      else if (err.code === 3) mensaje = "⏳ Esperando GPS...";
      this.actualizarBadgeGps(mensaje, "badge-red");
    };

    navigator.geolocation.getCurrentPosition(exitoGps, errorGps, opcionesGps);

    if (this.watchGpsId) {
      navigator.geolocation.clearWatch(this.watchGpsId);
    }
    this.watchGpsId = navigator.geolocation.watchPosition(exitoGps, errorGps, opcionesGps);
  },

  detenerGpsContinuo() {
    if (this.watchGpsId) {
      navigator.geolocation.clearWatch(this.watchGpsId);
      this.watchGpsId = null;
    }
  },

  actualizarMarcadorUsuario(lat, lon, accuracy) {
    if (!this.mapInstance || !this.capaGps) return;

    if (!this.marcadorUsuario) {
      const icon = L.divIcon({
        className: "gps-user-wrapper",
        html: '<div class="gps-pulse-marker"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });
      this.marcadorUsuario = L.marker([lat, lon], { icon, zIndexOffset: 1000 }).addTo(this.capaGps);
    } else {
      this.marcadorUsuario.setLatLng([lat, lon]);
    }

    if (!this.circuloPrecision) {
      this.circuloPrecision = L.circle([lat, lon], {
        radius: accuracy,
        color: "#1976D2",
        weight: 1.5,
        fillColor: "#1976D2",
        fillOpacity: 0.12
      }).addTo(this.capaGps);
    } else {
      this.circuloPrecision.setLatLng([lat, lon]);
      this.circuloPrecision.setRadius(accuracy);
    }

    const accRedondeada = Math.round(accuracy);
    let claseBadge = "badge-green";
    let icono = "📍";
    if (accuracy > 20) {
      claseBadge = "badge-red";
      icono = "⚠️";
    } else if (accuracy > 10) {
      claseBadge = "badge-yellow";
      icono = "🛰️";
    }

    this.actualizarBadgeGps(`${icono} GPS: ±${accRedondeada} m`, claseBadge);

    const elsAcc = document.querySelectorAll("#metric-gps-acc, #metric-gps-acc-full");
    elsAcc.forEach(el => {
      el.textContent = `📍 ±${accRedondeada} m`;
    });
  },

  actualizarBadgeGps(texto, clase) {
    const badges = document.querySelectorAll(".map-gps-badge");
    badges.forEach(b => {
      b.innerHTML = `<span class="badge ${clase}" style="cursor:pointer;" onclick="window.MAPA.centrarEnGps()">${texto}</span>`;
    });
  },

  centrarEnGps() {
    if (this.ultimaPosicionGps && this.mapInstance) {
      this.autoCentrarGps = true;
      this.mapInstance.flyTo([this.ultimaPosicionGps.lat, this.ultimaPosicionGps.lon], 18, {
        animate: true,
        duration: 0.8
      });
    } else {
      this.iniciarGpsContinuo();
    }
  },

  // POLÍGONO TEMPORAL Y CIERRE DE LOTE (MÍNIMO 4 VÉRTICES)
  redibujarPoligonoTemporal() {
    if (!this.mapInstance) return;

    if (this.poligonoTemporal) {
      this.mapInstance.removeLayer(this.poligonoTemporal);
      this.poligonoTemporal = null;
    }

    if (this.puntosEnCurso.length >= 3) {
      const latlngs = this.puntosEnCurso.map(p => [p.lat, p.lon]);
      this.poligonoTemporal = L.polygon(latlngs, {
        color: "#FFC107",
        weight: 3,
        dashArray: "6, 6",
        fillColor: "#1B5E20",
        fillOpacity: 0.25
      }).addTo(this.mapInstance);
    } else if (this.puntosEnCurso.length === 2) {
      const latlngs = this.puntosEnCurso.map(p => [p.lat, p.lon]);
      this.poligonoTemporal = L.polyline(latlngs, {
        color: "#FFC107",
        weight: 3,
        dashArray: "6, 6"
      }).addTo(this.mapInstance);
    }
  },

  cerrarPoligonoActual() {
    if (this.puntosEnCurso.length < 4) {
      alert("⚠️ Un polígono de predio necesita al menos 4 vértices para cerrarse según la norma técnica.");
      return;
    }

    const coords = this.puntosEnCurso.map(p => [p.lat, p.lon]);
    const area = window.UTILS ? window.UTILS.calcularAreaPoligono(coords) : { m2: 10000, ha: 1.0000 };
    const numLote = this.lotes.length + 1;
    const utmCentro = window.UTILS ? window.UTILS.latLonToUtm(coords[0][0], coords[0][1]) : { zona: "19N" };

    const nuevoLote = {
      id_lote: window.UTILS ? window.UTILS.uuidv4() : String(Date.now()),
      nombre: `Lote ${numLote}`,
      vertices: [...this.puntosEnCurso],
      area_m2: area.m2,
      area_ha: area.ha,
      zona_utm: utmCentro.zona,
      geojson: {
        type: "Polygon",
        coordinates: [this.puntosEnCurso.map(p => [p.lon, p.lat])]
      },
      timestamp_creacion: new Date().toISOString()
    };

    this.lotes.push(nuevoLote);
    this.puntosEnCurso = [];
    this.capaMarcadores.clearLayers();
    this.marcadoresVertices = [];
    if (this.poligonoTemporal) {
      this.mapInstance.removeLayer(this.poligonoTemporal);
      this.poligonoTemporal = null;
    }

    this.dibujarLotesExistentes();
    this.actualizarFormularioConSuperficie();
    this.actualizarBotoneraFlotante();
    this.refrescarMapa();

    setTimeout(() => {
      // AJUSTE 6: Calcular altura promedio GPS de los vértices si el campo 1.21 está vacío
      const altsValidas = (nuevoLote.vertices || [])
        .map(v => v.altitud)
        .filter(a => typeof a === "number" && isFinite(a) && a >= -100 && a <= 6000);
      const s1 = window.FORMULARIO?.datos?.seccion1;
      const alturaActual = s1 ? s1.altura_promedio_msnm : "";
      const sinAltura = alturaActual === "" || alturaActual === null || alturaActual === undefined;
      if (altsValidas.length > 0 && s1 && sinAltura) {
        const altProm = Math.round(altsValidas.reduce((acc, v) => acc + v, 0) / altsValidas.length);
        if (altProm >= -100 && altProm <= 6000) {
          if (confirm(`⛰️ Se detectó una altura promedio de ${altProm} m s. n. m. en los puntos del predio. ¿Desea usarla en el campo 1.21?`)) {
            s1.altura_promedio_msnm = altProm;
            const inpAlt = document.getElementById("input-s1-altura-msnm");
            if (inpAlt) inpAlt.value = String(altProm);
          }
        }
      }

      confirm(`✅ Polígono de 'Lote ${numLote}' cerrado con éxito:\n${area.ha.toFixed(4)} ha (${area.m2} m²).\n\n¿Desea trazar otro lote adicional dentro de este mismo predio?`);
      this.refrescarMapa();
    }, 150);
  },

  dibujarLotesExistentes() {
    if (!this.capaPoligonos) return;
    this.capaPoligonos.clearLayers();
    if (!this.lotes || !this.lotes.length) return;

    this.lotes.forEach((lote, idx) => {
      if (!lote.vertices || lote.vertices.length < 3) return;
      const latlngs = lote.vertices.map(v => [v.lat, v.lon]);
      const poly = L.polygon(latlngs, {
        color: "#FFC107",
        weight: 3,
        fillColor: "#1B5E20",
        fillOpacity: 0.35
      }).addTo(this.capaPoligonos);

      poly.bindTooltip(`<strong>${lote.nombre || ('Lote ' + (idx + 1))}</strong><br>${parseFloat(lote.area_ha || 0).toFixed(4)} ha`, {
        permanent: true,
        direction: "center",
        className: "polygon-metric-label"
      });
    });

    if (this.lotes.length > 0 && this.capaPoligonos.getBounds().isValid()) {
      this.mapInstance.fitBounds(this.capaPoligonos.getBounds(), { padding: [30, 30] });
    }
  },

  // BUG 2: Marcadores de fotos en ubicación UTM (20x20 px azul, z-index menor que vértices, popup y clustering > 10)
  _obtenerLatLonDeFoto(foto) {
    if (typeof foto.lat === "number" && typeof foto.lon === "number" && !isNaN(foto.lat) && !isNaN(foto.lon)) {
      return { lat: foto.lat, lon: foto.lon };
    }
    if (foto.utm_este && foto.utm_norte && window.UTILS?.utmToLatLon) {
      const conv = window.UTILS.utmToLatLon(foto.utm_este, foto.utm_norte, foto.zona_utm || "19N");
      if (conv && !isNaN(conv.lat) && !isNaN(conv.lon)) {
        return conv;
      }
    }
    // Respaldo: si pertenece a un lote con vértices, ubicar en su primer vértice
    if (foto.id_lote) {
      const lote = this.lotes.find(l => l.id_lote === foto.id_lote);
      if (lote?.vertices?.length) {
        return { lat: lote.vertices[0].lat, lon: lote.vertices[0].lon };
      }
    }
    return null;
  },

  dibujarMarcadoresFotos() {
    if (!this.capaFotos || !this.mapInstance) return;
    this.capaFotos.clearLayers();

    if (!this.mostrarFotosEnMapa) return;

    const fotos = window.CAMARA?.fotos || [];
    if (!fotos.length) return;

    const puntosFoto = [];
    fotos.forEach(foto => {
      const ll = this._obtenerLatLonDeFoto(foto);
      if (ll) {
        puntosFoto.push({ foto, lat: ll.lat, lon: ll.lon });
      }
    });

    if (!puntosFoto.length) return;

    const usarClustering = puntosFoto.length > (this.UMBRAL_CLUSTERING_FOTOS || 10) && this.mapInstance.getZoom() < 20;

    if (!usarClustering) {
      puntosFoto.forEach(item => this._crearMarcadorFotoIndividual(item.foto, item.lat, item.lon));
      return;
    }

    // Clustering espacial por proximidad en píxeles (radio 36 px)
    const grupos = [];
    const radioPx = 36;

    puntosFoto.forEach(item => {
      const px = this.mapInstance.latLngToLayerPoint([item.lat, item.lon]);
      let asignado = false;
      for (const g of grupos) {
        const dx = px.x - g.px.x;
        const dy = px.y - g.px.y;
        if (Math.hypot(dx, dy) <= radioPx) {
          g.items.push(item);
          asignado = true;
          break;
        }
      }
      if (!asignado) {
        grupos.push({ px, items: [item] });
      }
    });

    grupos.forEach(g => {
      if (g.items.length === 1) {
        const item = g.items[0];
        this._crearMarcadorFotoIndividual(item.foto, item.lat, item.lon);
      } else {
        let sumLat = 0;
        let sumLon = 0;
        g.items.forEach(it => {
          sumLat += it.lat;
          sumLon += it.lon;
        });
        const cLat = sumLat / g.items.length;
        const cLon = sumLon / g.items.length;

        const clusterIcon = L.divIcon({
          className: "photo-cluster-wrapper",
          html: `<div class="photo-cluster-marker">📷 ${g.items.length}</div>`,
          iconSize: [42, 26],
          iconAnchor: [21, 13]
        });

        const clusterMarker = L.marker([cLat, cLon], {
          icon: clusterIcon,
          zIndexOffset: -90
        }).addTo(this.capaFotos);

        clusterMarker.on("click", () => {
          const nextZoom = Math.min(22, this.mapInstance.getZoom() + 2);
          this.mapInstance.setView([cLat, cLon], nextZoom, { animate: true });
        });
      }
    });
  },

  _crearMarcadorFotoIndividual(foto, lat, lon) {
    const svgCamara = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
    const icon = L.divIcon({
      className: "photo-marker-wrapper",
      html: `<div class="photo-map-marker" title="Foto ${foto.nombre_lote || ''}">${svgCamara}</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    const marker = L.marker([lat, lon], {
      icon,
      zIndexOffset: -100 // Menor prioridad visual que los vértices del polígono
    }).addTo(this.capaFotos);

    const imgSrc = foto.dataUrl || foto.contenido_base64 || "";
    const fechaHora = window.UTILS?.formatearFechaHoraVE(foto.timestamp_foto) || "-";
    const origen = foto.origen_foto || "CAMPO";
    const loteNombre = foto.nombre_lote || "Predio General";

    const popupHtml = `
      <div class="photo-map-popup">
        <div style="display:flex; gap:10px; align-items:flex-start;">
          <img src="${imgSrc}" alt="Miniatura" style="width:80px; height:80px; object-fit:cover; border-radius:6px; border:1px solid #ddd; flex-shrink:0;">
          <div style="font-size:0.75rem; line-height:1.35;">
            <div style="font-weight:700; color:#0D47A1; margin-bottom:2px;">📍 ${loteNombre}</div>
            <div>🕒 ${fechaHora}</div>
            <div>🧭 E ${foto.utm_este || 0} / N ${foto.utm_norte || 0} (${foto.zona_utm || "19N"})</div>
            <div>🏷️ Origen: <strong>${origen}</strong></div>
          </div>
        </div>
        <div style="display:flex; gap:6px; margin-top:8px;">
          <button type="button" class="btn btn-sm btn-primary" style="flex:1; min-height:32px; font-size:0.74rem; padding:4px 8px;" onclick="window.CAMARA.abrirFotoCompleta('${foto.id_foto}')">
            🔍 Ver foto completa
          </button>
          <button type="button" class="btn btn-sm btn-danger" style="min-height:32px; font-size:0.74rem; padding:4px 8px;" onclick="window.CAMARA.eliminarFoto('${foto.id_foto}')">
            🗑️
          </button>
        </div>
      </div>
    `;

    marker.bindPopup(popupHtml, { maxWidth: 280 });
  },

  actualizarFormularioConSuperficie() {
    let totalHa = 0;
    this.lotes.forEach(l => totalHa += (parseFloat(l.area_ha) || 0));
    totalHa = parseFloat(totalHa.toFixed(window.CONFIG?.DECIMALES_HECTAREAS || 4));

    if (window.FORMULARIO) {
      window.FORMULARIO.actualizarSuperficieDesdeMapa(totalHa, this.lotes);
    }
    this.actualizarPanelMetricas();
  },

  actualizarPanelMetricas() {
    let totalHa = 0;
    let totalM2 = 0;
    this.lotes.forEach(l => {
      totalHa += (parseFloat(l.area_ha) || 0);
      totalM2 += (parseInt(l.area_m2) || 0);
    });

    const elsTotal = document.querySelectorAll("#metric-total-predio, #metric-total-predio-full");
    elsTotal.forEach(el => {
      el.textContent = `Total: ${totalHa.toFixed(4)} ha (${totalM2} m²)`;
    });

    const elsLotesCount = document.querySelectorAll("#metric-lotes-count, #metric-lotes-count-full");
    elsLotesCount.forEach(el => {
      el.textContent = `Lotes: ${this.lotes.length}`;
    });
  },

  // Modal de pantalla completa
  abrirPantallaCompleta() {
    this.esPantallaCompleta = true;
    const modal = document.createElement("div");
    modal.id = "mapa-modal-fullscreen";
    modal.className = "modal-overlay";
    modal.style.padding = "0";
    modal.style.zIndex = "3000";

    modal.innerHTML = `
      <div style="width:100%; height:100%; display:flex; flex-direction:column; background:var(--bg);">
        <div class="app-header" style="height:54px;">
          <button class="btn btn-sm btn-secondary" onclick="window.MAPA.cerrarPantallaCompleta()">⬅ Volver a Ficha</button>
          <div style="font-weight:700; color:var(--primary); font-size:0.95rem;">Mapa de Campo — Inspecciones ARQ 3D</div>
          <button class="btn btn-sm btn-secondary" onclick="window.MAPA.abrirPanelLotes()">📋 Lotes (${this.lotes.length})</button>
        </div>

        <div style="flex:1; position:relative; overflow:hidden;" id="contenedor-mapa-fullscreen">
          <div id="mapa-full" style="width:100%; height:100%;"></div>
          
          <div class="map-crosshair">
            <div class="map-crosshair-line-h"></div>
            <div class="map-crosshair-line-v"></div>
            <div class="map-crosshair-circle"></div>
            <div class="map-crosshair-center-dot"></div>
          </div>

          <div class="map-floating-toolbar" id="map-floating-toolbar-full"></div>

          <div class="map-metrics-panel">
            <span id="metric-total-predio-full" style="font-weight:bold; color:var(--primary);">Total: 0.0000 ha</span>
            <span id="metric-lotes-count-full">Lotes: ${this.lotes.length}</span>
            <span id="metric-utm-full">UTM: - / -</span>
            <span id="metric-zona-full">Zona: 19N</span>
            <span id="metric-gps-acc-full">📍 GPS: -</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.initEnContenedor("mapa-full");
  },

  cerrarPantallaCompleta() {
    const modal = document.getElementById("mapa-modal-fullscreen");
    if (modal) modal.remove();
    this.esPantallaCompleta = false;
    if (window.FORMULARIO && window.FORMULARIO.seccionActiva === 6) {
      this.initEnContenedor("mapa-formulario");
      this.refrescarMapa();
    }
  },

  // BUG 3 Acceso 1: Panel de lotes con contador de fotos y botón "📸 Ver fotos"
  abrirPanelLotes() {
    const todasFotos = window.CAMARA?.fotos || [];
    const htmlLotes = this.lotes.map((l, idx) => {
      const fotosLote = todasFotos.filter(f => f.id_lote === l.id_lote);
      const nombreEsc = String(l.nombre || `Lote ${idx + 1}`).replace(/'/g, "\\'");
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; border-bottom:1px solid var(--border); gap:8px; flex-wrap:wrap;">
          <div>
            <strong>${l.nombre}</strong> — ${parseFloat(l.area_ha||0).toFixed(4)} ha (${l.area_m2||0} m²)<br>
            <small style="color:var(--text-secondary);">${l.vertices?.length || 0} vértices &bull; 📷 ${fotosLote.length} foto(s)</small>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('panel-lotes-modal')?.remove(); window.CAMARA?.abrirGaleria('${l.id_lote}', '${nombreEsc}')">📸 Ver fotos</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="window.MAPA.eliminarLote(${idx})">🗑️</button>
          </div>
        </div>
      `;
    }).join('') || '<p style="padding:20px; text-align:center; color:var(--text-secondary);">No hay lotes trazados todavía.</p>';

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "panel-lotes-modal";
    modal.style.zIndex = "3400";
    modal.innerHTML = `
      <div class="modal-content">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <h3 style="color:var(--primary);">📋 Lotes del Predio</h3>
          <button class="btn btn-sm btn-secondary" onclick="document.getElementById('panel-lotes-modal').remove(); window.MAPA.refrescarMapa();">✕</button>
        </div>
        <div style="max-height:320px; overflow-y:auto; margin-bottom:16px;">
          ${htmlLotes}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" style="flex:1;" onclick="document.getElementById('panel-lotes-modal').remove(); window.CAMARA?.abrirGaleria();">
            📸 Ver todas (${todasFotos.length}/20)
          </button>
          <button type="button" class="btn btn-primary" style="flex:1;" onclick="document.getElementById('panel-lotes-modal').remove(); window.MAPA.refrescarMapa(); window.MAPA.marcarVerticeEnMira();">
            + Trazar Otro Lote
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  eliminarLote(idx) {
    if (!confirm(`¿Desea eliminar el '${this.lotes[idx].nombre}'?`)) return;
    this.lotes.splice(idx, 1);
    this.dibujarLotesExistentes();
    this.actualizarFormularioConSuperficie();
    this.dibujarMarcadoresFotos();
    this.refrescarMapa();
    const m = document.getElementById("panel-lotes-modal");
    if (m) m.remove();
    this.abrirPanelLotes();
  }
};
