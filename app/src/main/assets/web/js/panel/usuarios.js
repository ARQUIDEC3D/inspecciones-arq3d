// usuarios.js — Módulo de gestión de usuarios y roles (Exclusivo Clave Maestra)

window.PANEL_USUARIOS = {
  async render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const usuario = window.AUTH?.usuarioActual;
    if (usuario?.rol !== "clave_maestra") {
      el.innerHTML = `
        <div class="card" style="text-align: center; padding: 40px;">
          <h3 style="color: var(--danger);">⛔ Acceso Restringido</h3>
          <p style="color: var(--text-secondary); margin-top: 8px;">
            El módulo de gestión de usuarios está reservado exclusivamente para cuentas con rol de <strong>Clave Maestra</strong>.
          </p>
        </div>
      `;
      return;
    }

    let usuarios = [];
    if (window.DB) {
      usuarios = await window.DB.getAll("usuarios_cache");
    }

    el.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
        <div>
          <h2 style="color: var(--primary); font-size: 1.4rem; font-weight: 700;">Gestión de Usuarios</h2>
          <p style="color: var(--text-secondary); font-size: 0.85rem;">Control de acceso, roles institucionales y autorización de estados</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="window.PANEL_USUARIOS.abrirModalNuevoUsuario()">➕ Nuevo Usuario</button>
      </div>

      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Cédula</th>
                <th>Rol</th>
                <th>Estados Autorizados</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${usuarios.map(u => `
                <tr>
                  <td><strong>${u.nombre || '-'}</strong></td>
                  <td>${u.correo}</td>
                  <td>${u.cedula || '-'}</td>
                  <td>
                    <span class="badge ${u.rol === 'clave_maestra' ? 'badge-red' : (u.rol === 'institucional' ? 'badge-blue' : 'badge-green')}">
                      ${u.rol === 'clave_maestra' ? 'Clave Maestra' : (u.rol === 'institucional' ? 'Institucional' : 'Técnico de Campo')}
                    </span>
                  </td>
                  <td style="font-size: 0.85rem;">
                    ${(u.estados_autorizados || []).join(', ') || 'Nacional'}
                    ${(u.estados_autorizados_manual || []).length ? `<br><small style="color:var(--primary); font-weight:600;">+ Extra: ${(u.estados_autorizados_manual).join(', ')}</small>` : ''}
                  </td>
                  <td>
                    <span class="badge ${u.inactivo ? 'badge-red' : 'badge-green'}">
                      ${u.inactivo ? '🔴 Inactivo' : '🟢 Activo'}
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-sm btn-secondary" onclick="window.PANEL_USUARIOS.abrirModalAutorizarEstados('${u.correo}')" title="Autorizar Estados Extra">🌎 Estados</button>
                    <button class="btn btn-sm btn-secondary" onclick="window.PANEL_USUARIOS.resetearClave('${u.correo}')" title="Resetear Clave">🔑</button>
                    <button class="btn btn-sm btn-secondary" onclick="window.PANEL_USUARIOS.resetearPin('${u.correo}')" title="Resetear PIN">🔒</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  abrirModalNuevoUsuario() {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "nuevo-usuario-modal";

    modal.innerHTML = `
      <div class="modal-content">
        <h3 style="color:var(--primary); margin-bottom:16px;">➕ Registrar Nuevo Usuario</h3>
        
        <div class="form-group">
          <label class="required">Nombre y Apellido</label>
          <input type="text" id="usr-nombre" class="form-control" placeholder="Ej. Roberto Gómez">
        </div>

        <div class="form-group">
          <label class="required">Cédula</label>
          <input type="text" id="usr-cedula" class="form-control" placeholder="V-12345678">
        </div>

        <div class="form-group">
          <label class="required">Correo Electrónico</label>
          <input type="email" id="usr-correo" class="form-control" placeholder="usuario@correo.com">
        </div>

        <div class="form-group">
          <label class="required">Rol del Sistema</label>
          <select id="usr-rol" class="form-control">
            <option value="tecnico">Técnico de Campo</option>
            <option value="institucional">Usuario Institucional</option>
            <option value="clave_maestra">Clave Maestra</option>
          </select>
        </div>

        <div class="form-group">
          <label class="required">Contraseña Inicial</label>
          <input type="password" id="usr-clave" class="form-control" placeholder="Mínimo 6 caracteres">
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
          <button class="btn btn-secondary" onclick="document.getElementById('nuevo-usuario-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="window.PANEL_USUARIOS.guardarNuevoUsuario()">Crear Usuario</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  async guardarNuevoUsuario() {
    const nombre = document.getElementById("usr-nombre")?.value.trim();
    const cedula = document.getElementById("usr-cedula")?.value.trim();
    const correo = document.getElementById("usr-correo")?.value.trim().toLowerCase();
    const rol = document.getElementById("usr-rol")?.value;
    const clave = document.getElementById("usr-clave")?.value.trim() || "";

    if (!nombre || !cedula || !correo || !clave) {
      alert("Complete todos los campos obligatorios, incluyendo la contraseña.");
      return;
    }

    const res = await window.AUTH.registrarUsuarioBackend({
      correo,
      clave,
      nombre,
      cedula,
      rol,
      estados_autorizados_manual: []
    });

    if (!res || !res.ok) {
      alert(`⚠️ No se pudo registrar el usuario en el servidor: ${res?.mensaje || res?.error || "Error de conexión"}`);
      return;
    }

    const nuevo = {
      correo,
      nombre,
      cedula,
      rol,
      estados_autorizados: rol === "tecnico" ? [] : ["Todos"],
      estados_autorizados_manual: [],
      fecha_registro: new Date().toISOString()
    };

    if (window.DB) {
      await window.DB.put("usuarios_cache", nuevo);
    }

    document.getElementById("nuevo-usuario-modal")?.remove();
    alert(`✅ Usuario ${nombre} (${correo}) registrado en la hoja SEGURIDAD.`);
    this.render("main-content-view");
  },

  async abrirModalAutorizarEstados(correo) {
    if (!window.DB) return;
    const user = await window.DB.get("usuarios_cache", correo);
    if (!user) return;

    const estados = window.CATALOGOS_DEFAULT?.geografia_venezuela || [];
    const manuales = user.estados_autorizados_manual || [];

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "autorizar-estados-modal";

    modal.innerHTML = `
      <div class="modal-content">
        <h3 style="color:var(--primary); margin-bottom:12px;">🌎 Autorizar Estados Adicionales</h3>
        <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:16px;">
          Técnico: <strong>${user.nombre}</strong> (${user.correo})<br>
          Marque los estados adicionales que este técnico podrá consultar y buscar por cédula:
        </p>

        <div style="max-height:280px; overflow-y:auto; display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:16px;">
          ${estados.map(e => `
            <label style="display:flex; align-items:center; gap:6px; font-size:0.85rem; cursor:pointer;">
              <input type="checkbox" value="${e.estado}" class="chk-estado-manual" ${manuales.includes(e.estado) ? 'checked' : ''}>
              <span>${e.estado}</span>
            </label>
          `).join('')}
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button class="btn btn-secondary" onclick="document.getElementById('autorizar-estados-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="window.PANEL_USUARIOS.guardarEstadosManuales('${correo}')">Guardar Autorizaciones</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  async guardarEstadosManuales(correo) {
    const checkboxes = document.querySelectorAll(".chk-estado-manual:checked");
    const seleccionados = Array.from(checkboxes).map(c => c.value);

    if (window.DB) {
      const user = await window.DB.get("usuarios_cache", correo);
      if (user) {
        user.estados_autorizados_manual = seleccionados;
        await window.DB.put("usuarios_cache", user);
      }
    }

    document.getElementById("autorizar-estados-modal")?.remove();
    alert("✅ Estados autorizados actualizados exitosamente.");
    this.render("main-content-view");
  },

  async resetearClave(correo) {
    if (!confirm(`¿Restablecer contraseña para ${correo} a '1234'?`)) return;
    if (window.DB) {
      const user = await window.DB.get("usuarios_cache", correo);
      if (user) {
        user.clave = "1234";
        await window.DB.put("usuarios_cache", user);
        alert(`Clave de ${correo} restablecida a '1234'.`);
      }
    }
  },

  async resetearPin(correo) {
    if (!confirm(`¿Restablecer PIN de acceso rápido para ${correo} a '1234'?`)) return;
    if (window.DB) {
      const user = await window.DB.get("usuarios_cache", correo);
      if (user) {
        user.pin = "1234";
        await window.DB.put("usuarios_cache", user);
        alert(`PIN de ${correo} restablecido a '1234'.`);
      }
    }
  }
};
