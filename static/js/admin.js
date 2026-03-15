const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

if (user.rol !== "admin") {
  window.location.href = "/perfil";
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("es-CR");
}

async function activarUsuario(cedula) {
  try {
    const response = await fetch(`/api/admin/usuarios/${cedula}/activar`, {
      method: "POST"
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo activar el usuario.");
      return;
    }

    cargarUsuarios();
  } catch (error) {
    console.error("Error activando usuario:", error);
  }
}

async function desactivarUsuario(cedula) {
  try {
    const response = await fetch(`/api/admin/usuarios/${cedula}/desactivar`, {
      method: "POST"
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo desactivar el usuario.");
      return;
    }

    cargarUsuarios();
  } catch (error) {
    console.error("Error desactivando usuario:", error);
  }
}

async function aprobarSolicitud(id) {
  try {
    const response = await fetch(`/api/admin/solicitudes/${id}/aprobar`, {
      method: "POST"
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo aprobar la solicitud.");
      return;
    }

    cargarSolicitudes();
  } catch (error) {
    console.error("Error aprobando solicitud:", error);
  }
}

async function rechazarSolicitud(id) {
  try {
    const response = await fetch(`/api/admin/solicitudes/${id}/rechazar`, {
      method: "POST"
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo rechazar la solicitud.");
      return;
    }

    cargarSolicitudes();
  } catch (error) {
    console.error("Error rechazando solicitud:", error);
  }
}

async function cargarUsuarios() {
  try {
    const response = await fetch("/api/admin/usuarios");
    const usuarios = await response.json();

    const tbody = document.getElementById("adminUsuariosBody");
    if (!tbody) return;

    if (!response.ok || !Array.isArray(usuarios)) {
      tbody.innerHTML = `<tr><td colspan="8">No se pudieron cargar los usuarios.</td></tr>`;
      return;
    }

    document.getElementById("adminTotalUsuarios").textContent = usuarios.length;
    document.getElementById("adminUsuariosActivos").textContent =
      usuarios.filter(u => Number(u.activo) === 1).length;

    tbody.innerHTML = usuarios.map(u => `
      <tr>
        <td>${u.cedula}</td>
        <td>${u.nombre}</td>
        <td>${u.correo}</td>
        <td>${u.numero_cuenta || "-"}</td>
        <td>₡${formatMoney(u.saldo)}</td>
        <td>${u.rol}</td>
        <td class="${Number(u.activo) === 1 ? 'admin-status-active' : 'admin-status-inactive'}">
          ${Number(u.activo) === 1 ? "Sí" : "No"}
        </td>
        <td>
          <div class="admin-actions">
            ${
              Number(u.activo) === 1
                ? `<button class="admin-btn deactivate" onclick="desactivarUsuario('${u.cedula}')">Desactivar</button>`
                : `<button class="admin-btn activate" onclick="activarUsuario('${u.cedula}')">Activar</button>`
            }
          </div>
        </td>
      </tr>
    `).join("");

  } catch (error) {
    console.error("Error cargando usuarios:", error);
  }
}

async function cargarSolicitudes() {
  try {
    const response = await fetch("/api/admin/solicitudes");
    const solicitudes = await response.json();

    const tbody = document.getElementById("adminSolicitudesBody");
    if (!tbody) return;

    if (!response.ok || !Array.isArray(solicitudes)) {
      tbody.innerHTML = `<tr><td colspan="7">No se pudieron cargar las solicitudes.</td></tr>`;
      return;
    }

    document.getElementById("adminSolicitudesPendientes").textContent =
      solicitudes.filter(s => (s.estado || "").toLowerCase() === "pendiente").length;

    tbody.innerHTML = solicitudes.map(s => {
      let estadoClass = "admin-badge-pendiente";
      if ((s.estado || "").toLowerCase() === "aprobada") estadoClass = "admin-badge-aprobada";
      if ((s.estado || "").toLowerCase() === "rechazada") estadoClass = "admin-badge-rechazada";

      const acciones = (s.estado || "").toLowerCase() === "pendiente"
        ? `
          <div class="admin-actions">
            <button class="admin-btn approve" onclick="aprobarSolicitud(${s.id})">Aprobar</button>
            <button class="admin-btn reject" onclick="rechazarSolicitud(${s.id})">Rechazar</button>
          </div>
        `
        : "-";

      return `
        <tr>
          <td>${s.id}</td>
          <td>${s.cedula}</td>
          <td>${s.nombre || "-"}</td>
          <td>${s.tipo}</td>
          <td class="${estadoClass}">${s.estado}</td>
          <td>${s.fecha}</td>
          <td>${acciones}</td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error("Error cargando solicitudes:", error);
  }
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedUser");
  });
}

const floatingLogout = document.getElementById("floatingLogout");
if (floatingLogout) {
  floatingLogout.addEventListener("click", () => {
    const confirmLogout = confirm("¿Desea cerrar sesión?");
    if (!confirmLogout) return;

    localStorage.removeItem("loggedUser");
    window.location.href = "/";
  });
}

cargarUsuarios();
cargarSolicitudes();