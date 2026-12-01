// listado.js — Listado maestro de inspecciones, filtros avanzados y buscador de sujetos por cédula

window.PANEL_LISTADO = {
  inspeccionesCache: [],
  filtroEstado: "TODOS",
  filtroAtancha: "TODOS",
  textoBusqueda: "",

  async render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (window.DB) {
      this.inspeccionesCache = await window.DB.getAll("inspecciones");
    }

    // Filtrar según el rol del usuario autenticado
    const usuario = window.AUTH?.usuarioActual;
    let itemsVisibles = [...this.inspeccionesCache];

    if (usuario && usuario.rol === "tecnico") {
      const estadosPermitidos = [
        ...(usuario.estados_autorizados || []),
        ...(usuario.estados_autorizados_manual || [])
      ];
      itemsVisibles = itemsVisibles.filter(i => 
        i.correo_creador === usuario.correo || estadosPermitidos.includes(i.estado)
      );
    }

    // Aplicar filtros de búsqueda
    if (this.filtroEstado !== "TODOS") {
      itemsVisibles = itemsVisibles.filter(i => i.estado === this.filtroEstado);
    }

    if (this.filtroAtancha !== "TODOS") {
      itemsVisibles = itemsVisibles.filter(i => i.estado_atancha === this.filtroAtancha);
    }

    if (this.textoBusqueda.trim()) {
      const q = this.textoBusqueda.toLowerCase();
      itemsVisibles = itemsVisibles.filter(i => 
        (i.seccion1?.nombre_apellidos || "").toLowerCase().includes(q) ||
        (i.seccion1?.cedula_rif || "").toLowerCase().includes(q) ||
        (i.id_inspeccion || "").toLowerCase().includes(q)
      );
    }

    const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];

    el.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
        <div>
          <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Inspecciones Registradas</h2>
          <p style="color: var(--text-secondary); font-size: 0.85rem;">Listado general de expedientes técnicos y estado administrativo</p>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-secondary btn-sm" onclick="window.PANEL_LISTADO.abrirBuscadorCedula()">🔍 Buscar por Cédula</button>
          <button class="btn btn-primary btn-sm" onclick="window.APP.iniciarNuevaInspeccion()">➕ Nueva Inspección</button>
        </div>
      </div>

      <!-- Barra de Filtros -->
      <div class="card" style="padding: 14px; margin-bottom: 16px;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px;">
          <div>
            <label style="font-size: 0.8rem; font-weight: 600;">Buscar</label>
            <input type="text" class="form-control" style="min-height: 40px;" placeholder="Nombre, cédula o ID..." 
                   value="${this.textoBusqueda}" oninput="window.PANEL_LISTADO.textoBusqueda = this.value; window.PANEL_LISTADO.render('${containerId}')">
          </div>
          <div>
            <label style="font-size: 0.8rem; font-weight: 600;">Estado de Venezuela</label>
            <select class="form-control" style="min-height: 40px;" onchange="window.PANEL_LISTADO.filtroEstado = this.value; window.PANEL_LISTADO.render('${containerId}')">
              <option value="TODOS">Todos los estados</option>
              ${estados.map(e => `<option value="${e.estado}" ${this.filtroEstado === e.estado ? 'selected' : ''}>${e.estado}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size: 0.8rem; font-weight: 600;">Estado ATANCHA</label>
            <select class="form-control" style="min-height: 40px;" onchange="window.PANEL_LISTADO.filtroAtancha = this.value; window.PANEL_LISTADO.render('${containerId}')">
              <option value="TODOS" ${this.filtroAtancha === 'TODOS' ? 'selected' : ''}>Todos</option>
              <option value="SI" ${this.filtroAtancha === 'SI' ? 'selected' : ''}>Cargada en ATANCHA</option>
              <option value="NO" ${this.filtroAtancha === 'NO' ? 'selected' : ''}>Pendiente de carga</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Tabla de Inspecciones -->
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha Inspección</th>
                <th>Nombre del Fichado</th>
                <th>Cédula / RIF</th>
                <th>Estado</th>
                <th>Municipio</th>
                <th>Técnico</th>
                <th>Sync</th>
                <th>ATANCHA</th>
                <th>CSV</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${itemsVisibles.map(i => {
                const esPropia = usuario && i.correo_creador === usuario.correo;
                const puedeEditar = esPropia || usuario?.rol === "clave_maestra";
                return `
                  <tr>
                    <td><strong>${window.UTILS?.shortId(i.id_inspeccion)}</strong></td>
                    <td style="white-space: nowrap;">${window.UTILS?.formatearFechaHoraVE(i.timestamp_inspeccion)}</td>
                    <td>${i.seccion1?.nombre_apellidos || 'Sin Nombre'}</td>
                    <td>${i.seccion1?.cedula_rif || '-'}</td>
                    <td>${i.estado || '-'}</td>
                    <td>${i.seccion1?.municipio || '-'}</td>
                    <td style="font-size: 0.8rem; color: var(--text-secondary);">${i.correo_creador}</td>
                    <td>
                      <span class="badge ${i.estado_sync === 'sincronizada' ? 'badge-green' : 'badge-yellow'}">
                        ${i.estado_sync === 'sincronizada' ? '🟢 Sinc.' : '🟡 Local'}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${i.estado_atancha === 'SI' ? 'badge-green' : 'badge-yellow'}">
                        ${i.estado_atancha === 'SI' ? '✓ Cargada' : '⏳ Pendiente'}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${i.csv_generado === 'SI' ? 'badge-green' : 'badge-yellow'}">
                        ${i.csv_generado === 'SI' ? '✓ Listo' : 'No'}
                      </span>
                    </td>
                    <td style="white-space: nowrap;">
                      <button class="btn btn-sm btn-secondary" onclick="window.PANEL_VISOR.abrir('${i.id_inspeccion}')" title="Ver Ficha">👁️</button>
                      <button class="btn btn-sm btn-secondary" onclick="window.PANEL_VISOR.abrir('${i.id_inspeccion}', true)" title="Imprimir / Guardar PDF">🖨️</button>
                      <button class="btn btn-sm btn-secondary" onclick="window.PANEL_LISTADO.descargarCsv('${i.id_inspeccion}')" title="Descargar CSV ATANCHA">📄</button>
                      <button class="btn btn-sm btn-primary" onclick="window.PANEL_LISTADO.marcarAtanchaModal('${i.id_inspeccion}')" title="Marcar ATANCHA">✅</button>
                      ${puedeEditar ? `
                        <button class="btn btn-sm btn-secondary" onclick="window.PANEL_LISTADO.editar('${i.id_inspeccion}')" title="Editar Ficha">✏️</button>
                      ` : ''}
                    </td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="11" style="text-align:center; padding:30px; color:var(--text-secondary);">No se encontraron inspecciones con los filtros seleccionados.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async descargarCsv(idInspeccion) {
    if (!window.DB) return;
    const insp = await window.DB.get("inspecciones", idInspeccion);
    if (!insp) return;

    if (window.CSV) {
      window.CSV.descargarCsv(insp, insp.seccion8?.lotes || []);
    }
  },

  async marcarAtanchaModal(idInspeccion) {
    if (!window.DB) return;
    const insp = await window.DB.get("inspecciones", idInspeccion);
    if (!insp) return;

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "marcar-atancha-modal";
    modal.innerHTML = `
      <div class="modal-content">
        <h3 style="color:var(--primary); margin-bottom:12px;">✅ Marcar Carga en ATANCHA</h3>
        <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:16px;">
          Fichado: <strong>${insp.seccion1?.nombre_apellidos}</strong> (${insp.seccion1?.cedula_rif})
        </p>

        <div class="form-group">
          <label>Folio / Número de Referencia ATANCHA (Opcional)</label>
          <input type="text" id="folio-atancha-input" class="form-control" placeholder="Ej. FOLIO-2026-9812">
        </div>

        <div class="form-group">
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
            <input type="checkbox" id="check-confirmacion-atancha">
            <span>Confirmo que he realizado la carga manual en el sistema ATANCHA.</span>
          </label>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
          <button class="btn btn-secondary" onclick="document.getElementById('marcar-atancha-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="window.PANEL_LISTADO.confirmarCargaAtancha('${idInspeccion}')">Confirmar Carga</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  async confirmarCargaAtancha(idInspeccion) {
    const check = document.getElementById("check-confirmacion-atancha");
    if (!check || !check.checked) {
      alert("⚠️ Debe marcar la casilla de confirmación para registrar la carga.");
      return;
    }

    const folio = document.getElementById("folio-atancha-input")?.value || "";
    const insp = await window.DB.get("inspecciones", idInspeccion);
    const usuarioAtancha = window.AUTH?.usuarioActual?.correo || "institucional@arq3d.com";
    if (insp) {
      insp.estado_atancha = "SI";
      insp.fecha_carga_atancha = new Date().toISOString();
      insp.usuario_carga_atancha = usuarioAtancha;
      insp.folio_atancha = folio;
      await window.DB.put("inspecciones", insp);
      if (window.SYNC?.encolarAccion) {
        await window.SYNC.encolarAccion("marcar_atancha", idInspeccion, {
          usuario_carga_atancha: usuarioAtancha,
          folio_atancha: folio
        });
      }
    }

    document.getElementById("marcar-atancha-modal")?.remove();
    alert("✅ Inspección marcada como cargada en ATANCHA exitosamente.");
    this.render("main-content-view");
  },

  async editar(idInspeccion) {
    const insp = await window.DB.get("inspecciones", idInspeccion);
    if (!insp) return;

    const copia = JSON.parse(JSON.stringify(insp));
    if (window.CAMARA) {
      await window.CAMARA.cargarFotosDeInspeccion(idInspeccion);
    }

    if (window.FORMULARIO) {
      window.FORMULARIO.init(copia, { editar: true });
      window.APP.navegarA("nueva_inspeccion");
    }
  },

  abrirBuscadorCedula() {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "buscador-cedula-modal";

    const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];

    modal.innerHTML = `
      <div class="modal-content">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <h3 style="color:var(--primary);">🔍 Búsqueda por Cédula con Filtro de Estado</h3>
          <button class="btn btn-sm btn-secondary" onclick="document.getElementById('buscador-cedula-modal').remove()">✕</button>
        </div>

        <div class="form-group">
          <label>Estado de Consulta</label>
          <select id="buscar-cedula-estado" class="form-control">
            <option value="TODOS">Todos mis estados autorizados</option>
            ${estados.map(e => `<option value="${e.estado}">${e.estado}</option>`).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="required">Cédula del Fichado (VE)</label>
          <input type="text" id="buscar-cedula-input" class="form-control" placeholder="Ej. 12345678">
        </div>

        <button class="btn btn-primary btn-block" onclick="window.PANEL_LISTADO.ejecutarBusquedaCedula()">Buscar Coincidencias</button>

        <div id="resultados-busqueda-cedula" style="margin-top:16px;"></div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  async ejecutarBusquedaCedula() {
    const estadoSel = document.getElementById("buscar-cedula-estado")?.value || "TODOS";
    const cedula = (document.getElementById("buscar-cedula-input")?.value || "").trim().toLowerCase();
    const resDiv = document.getElementById("resultados-busqueda-cedula");
    if (!resDiv) return;

    if (!cedula) {
      resDiv.innerHTML = `<p style="color:var(--danger);">Ingrese un número de cédula para buscar.</p>`;
      return;
    }

    const items = await window.DB.getAll("inspecciones");
    const coincidencias = items.filter(i => {
      const matchCed = (i.seccion1?.cedula_rif || "").toLowerCase().includes(cedula);
      const matchEst = estadoSel === "TODOS" || i.estado === estadoSel;
      return matchCed && matchEst;
    });

    const usuario = window.AUTH?.usuarioActual;

    if (!coincidencias.length) {
      resDiv.innerHTML = `<p style="color:var(--text-secondary); text-align:center; padding:10px;">No se encontraron coincidencias para esa cédula en el estado seleccionado.</p>`;
      return;
    }

    resDiv.innerHTML = `
      <div style="border-top:1px solid var(--border); padding-top:12px;">
        <strong>${coincidencias.length} coincidencia(s) encontrada(s):</strong>
        <div style="margin-top:10px;">
          ${coincidencias.map(c => {
            const esPropia = usuario && c.correo_creador === usuario.correo;
            return `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:var(--surface); border-radius:8px; margin-bottom:8px;">
                <div>
                  <strong>${c.seccion1?.nombre_apellidos}</strong> (${c.seccion1?.cedula_rif})<br>
                  <small style="color:var(--text-secondary);">${c.estado} - ${c.seccion1?.municipio || ''} | ${window.UTILS?.formatearFechaVE(new Date(c.timestamp_inspeccion))}</small>
                  ${!esPropia ? '<span class="badge badge-gray" style="margin-left:6px;">Solo lectura</span>' : ''}
                </div>
                <button class="btn btn-sm btn-primary" onclick="document.getElementById('buscador-cedula-modal').remove(); window.PANEL_VISOR.abrir('${c.id_inspeccion}')">Ver Ficha</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }
};
