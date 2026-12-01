// mapa_general.js — Mapa general de polígonos con filtrado por rol y popups informativos

window.PANEL_MAPA_GENERAL = {
  mapInstance: null,
  capaPoligonos: null,
  inspecciones: [],

  async render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (window.DB) {
      this.inspecciones = await window.DB.getAll("inspecciones");
    }

    const usuario = window.AUTH?.usuarioActual;

    el.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
        <div>
          <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Mapa General de Predios</h2>
          <p style="color: var(--text-secondary); font-size: 0.85rem;">Visualización de predios georreferenciados y polígonos de lotes</p>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          ${usuario?.rol === 'clave_maestra' ? `
            <label style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; cursor: pointer; background: var(--surface); padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border);">
              <input type="checkbox" id="toggle-ver-todas" onchange="window.PANEL_MAPA_GENERAL.toggleVerTodas(this.checked)">
              <span>Ver todas las de la nube</span>
            </label>
          ` : ''}
          <button class="btn btn-sm btn-secondary" onclick="window.PANEL_MAPA_GENERAL.centrarVenezuela()">🎯 Centrar Venezuela</button>
        </div>
      </div>

      <div style="position: relative; height: calc(100vh - 200px); min-height: 480px; border-radius: var(--radius); overflow: hidden; border: 1px solid var(--border);">
        <div id="mapa-general-view" style="width: 100%; height: 100%;"></div>
      </div>
    `;

    setTimeout(() => this.initMap(), 100);
  },

  initMap() {
    if (this.mapInstance) {
      this.mapInstance.remove();
      this.mapInstance = null;
    }

    this.mapInstance = L.map("mapa-general-view", {
      center: [8.5, -66.0], // Centro de Venezuela
      zoom: 6,
      zoomControl: true
    });

    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri &mdash; Inspecciones ARQ 3D",
      maxZoom: 19
    }).addTo(this.mapInstance);

    this.capaPoligonos = L.featureGroup().addTo(this.mapInstance);
    this.cargarPoligonosSegunRol();
  },

  cargarPoligonosSegunRol(forzarTodas = false) {
    this.capaPoligonos.clearLayers();
    const usuario = window.AUTH?.usuarioActual;

    let items = [...this.inspecciones];

    if (!forzarTodas && usuario && usuario.rol === "tecnico") {
      const estadosPermitidos = [
        ...(usuario.estados_autorizados || []),
        ...(usuario.estados_autorizados_manual || [])
      ];
      items = items.filter(i => 
        i.correo_creador === usuario.correo || estadosPermitidos.includes(i.estado)
      );
    }

    let hayPoligonos = false;

    items.forEach(insp => {
      const lotes = insp.seccion8?.lotes || [];
      lotes.forEach((lote, idxLote) => {
        if (!lote.vertices || lote.vertices.length < 3) return;
        hayPoligonos = true;
        const latlngs = lote.vertices.map(v => [v.lat, v.lon]);

        const poly = L.polygon(latlngs, {
          color: insp.es_correccion_no_oficial === "SI" ? "#C62828" : "#FFC107",
          weight: 2,
          fillColor: "#1B5E20",
          fillOpacity: 0.4
        }).addTo(this.capaPoligonos);

        // Popup con información detallada
        const s1 = insp.seccion1 || {};
        poly.bindPopup(`
          <div style="font-family: sans-serif; font-size: 13px; line-height: 1.4;">
            <div style="background:#1B5E20; color:#fff; padding:6px 10px; border-radius:4px 4px 0 0; font-weight:bold;">
              ${s1.nombre_apellidos || 'Predio'}
            </div>
            <div style="padding:10px; background:#fff; color:#1A1A1A;">
              <strong>Cédula/RIF:</strong> ${s1.cedula_rif || '-'}<br>
              <strong>Ubicación:</strong> ${insp.estado || '-'}, ${s1.municipio || '-'}<br>
              <strong>Superficie Lote:</strong> ${parseFloat(lote.area_ha || 0).toFixed(4)} ha<br>
              <strong>Técnico:</strong> ${insp.correo_creador || '-'}<br>
              <div style="margin-top:10px; text-align:right;">
                <button style="background:#1B5E20; color:#fff; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-weight:bold; font-size:12px;" 
                        onclick="window.PANEL_VISOR.abrir('${insp.id_inspeccion}')">
                  📋 Ver Ficha Técnica
                </button>
              </div>
            </div>
          </div>
        `);
      });
    });

    if (hayPoligonos && this.capaPoligonos.getBounds().isValid()) {
      this.mapInstance.fitBounds(this.capaPoligonos.getBounds(), { padding: [40, 40] });
    }
  },

  toggleVerTodas(activo) {
    if (activo) {
      alert("⚠️ Cargando todos los polígonos registrados en la institución.");
    }
    this.cargarPoligonosSegunRol(activo);
  },

  centrarVenezuela() {
    if (this.mapInstance) {
      this.mapInstance.setView([8.5, -66.0], 6);
    }
  }
};
