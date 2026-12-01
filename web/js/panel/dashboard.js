// dashboard.js — Panel de inicio institucional con contadores en tiempo real y monitoreo de carga a Drive

window.PANEL_DASHBOARD = {
  lastContainerId: "main-content-view",

  async calcularMetricas() {
    let total = 0;
    let delMes = 0;
    let pendientesAtancha = 0;
    let csvDescargados = 0;
    let correccionesNoOficiales = 0;
    let pendientesDrive = 0;
    let inspecciones = [];

    if (window.DB) {
      inspecciones = await window.DB.getAll("inspecciones");
      inspecciones.sort((a, b) => new Date(b.timestamp_inspeccion) - new Date(a.timestamp_inspeccion));
      total = inspecciones.length;

      const ahora = new Date();
      const mesActual = ahora.getMonth();
      const anioActual = ahora.getFullYear();

      const idsPendientesDrive = new Set();

      inspecciones.forEach(i => {
        const f = new Date(i.timestamp_inspeccion);
        if (f.getMonth() === mesActual && f.getFullYear() === anioActual) delMes++;
        if (i.estado_atancha !== "SI") pendientesAtancha++;
        if (i.csv_generado === "SI") csvDescargados++;
        if (i.es_correccion_no_oficial === "SI") correccionesNoOficiales++;
        if (i.estado_sync !== "sincronizada") {
          idsPendientesDrive.add(i.id_inspeccion);
        }
      });

      try {
        const cola = await window.DB.getAll("cola_sync");
        cola.forEach(item => {
          if (item.estado !== "ok" && item.tipo === "inspeccion") {
            idsPendientesDrive.add(item.id_referencia);
          }
        });
      } catch (e) {}

      pendientesDrive = idsPendientesDrive.size;
    }

    return {
      total,
      delMes,
      pendientesAtancha,
      csvDescargados,
      correccionesNoOficiales,
      pendientesDrive,
      inspecciones
    };
  },

  async actualizarContadoresTiempoReal() {
    if (window.APP?.pantallaActual !== "inicio") return;
    const m = await this.calcularMetricas();
    const mapIds = {
      "dash-metric-total": m.total,
      "dash-metric-mes": m.delMes,
      "dash-metric-drive": m.pendientesDrive,
      "dash-metric-atancha": m.pendientesAtancha,
      "dash-metric-csv": m.csvDescargados,
      "dash-metric-corr": m.correccionesNoOficiales
    };
    Object.entries(mapIds).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    });
  },

  async render(containerId) {
    this.lastContainerId = containerId;
    const el = document.getElementById(containerId);
    if (!el) return;

    const m = await this.calcularMetricas();
    const usr = window.AUTH?.usuarioActual;

    el.innerHTML = `
      <div style="margin-bottom: 24px;">
        <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Dashboard Institucional</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Resumen de actividad y control del sistema Inspecciones ARQ 3D</p>
      </div>

      <!-- Tarjetas de contadores en tiempo real -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 16px; margin-bottom: 24px;">
        <div class="card" style="border-left: 4px solid var(--primary);">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Total Inspecciones</div>
          <div id="dash-metric-total" style="font-size: 1.8rem; font-weight: 700; color: var(--primary); margin: 6px 0;">${m.total}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Registradas en sistema</div>
        </div>

        <div class="card" style="border-left: 4px solid #2E7D32;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Inspecciones del Mes</div>
          <div id="dash-metric-mes" style="font-size: 1.8rem; font-weight: 700; color: #2E7D32; margin: 6px 0;">${m.delMes}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Mes en curso</div>
        </div>

        <div class="card" style="border-left: 4px solid #E65100; cursor: pointer;" onclick="window.APP.navegarA('pendientes')" title="Ver cola de sincronización">
          <div style="font-size: 0.8rem; color: var(--text-secondary); font-weight: 600;">Pendientes por cargar a Drive</div>
          <div id="dash-metric-drive" style="font-size: 1.8rem; font-weight: 700; color: #E65100; margin: 6px 0;">${m.pendientesDrive}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">En cola local sin confirmar</div>
        </div>

        <div class="card" style="border-left: 4px solid var(--accent);">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Pendientes ATANCHA</div>
          <div id="dash-metric-atancha" style="font-size: 1.8rem; font-weight: 700; color: #B78103; margin: 6px 0;">${m.pendientesAtancha}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Por cargar manualmente</div>
        </div>

        <div class="card" style="border-left: 4px solid var(--info);">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">CSV Exportados</div>
          <div id="dash-metric-csv" style="font-size: 1.8rem; font-weight: 700; color: var(--info); margin: 6px 0;">${m.csvDescargados}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Para carga en oficina</div>
        </div>

        <div class="card" style="border-left: 4px solid var(--danger);">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Correcciones No Oficiales</div>
          <div id="dash-metric-corr" style="font-size: 1.8rem; font-weight: 700; color: var(--danger); margin: 6px 0;">${m.correccionesNoOficiales}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Supervisión Clave Maestra</div>
        </div>
      </div>

      <!-- Acciones rápidas -->
      <div class="card" style="margin-bottom: 24px;">
        <h3 style="font-size: 1.1rem; color: var(--primary); margin-bottom: 12px;">Acciones Rápidas</h3>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <button class="btn btn-primary" onclick="window.APP.iniciarNuevaInspeccion()">➕ Nueva Inspección (Campo / Oficina)</button>
          <button class="btn btn-secondary" onclick="window.APP.navegarA('listado')">📋 Ver Listado Completo</button>
          <button class="btn btn-secondary" onclick="window.APP.navegarA('mapa_general')">🗺️ Consultar Mapa General</button>
          ${usr?.rol === 'clave_maestra' ? `
            <button class="btn btn-secondary" onclick="window.APP.navegarA('usuarios')">👥 Gestión de Usuarios</button>
          ` : ''}
        </div>
      </div>

      <!-- Actividad reciente -->
      <div class="card">
        <h3 style="font-size: 1.1rem; color: var(--primary); margin-bottom: 14px;">Inspecciones Recientes</h3>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Nombre del Fichado</th>
                <th>Cédula</th>
                <th>Estado</th>
                <th>Sync</th>
                <th>ATANCHA</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${m.inspecciones.slice(0, 5).map(i => `
                <tr>
                  <td><strong>${window.UTILS?.shortId(i.id_inspeccion)}</strong></td>
                  <td>${window.UTILS?.formatearFechaHoraVE(i.timestamp_inspeccion)}</td>
                  <td>${i.seccion1?.nombre_apellidos || 'Sin Nombre'}</td>
                  <td>${i.seccion1?.cedula_rif || '-'}</td>
                  <td>${i.estado || '-'}</td>
                  <td>
                    <span class="badge ${i.estado_sync === 'sincronizada' ? 'badge-green' : 'badge-yellow'}">
                      ${i.estado_sync === 'sincronizada' ? '☁️ Drive' : '⏳ Local'}
                    </span>
                  </td>
                  <td>
                    <span class="badge ${i.estado_atancha === 'SI' ? 'badge-green' : 'badge-yellow'}">
                      ${i.estado_atancha === 'SI' ? '✓ Cargada' : '⏳ Pendiente'}
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-sm btn-secondary" onclick="window.PANEL_VISOR.abrir('${i.id_inspeccion}')">👁️ Ver Ficha</button>
                  </td>
                </tr>
              `).join('') || '<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--text-secondary);">No hay inspecciones registradas.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};
