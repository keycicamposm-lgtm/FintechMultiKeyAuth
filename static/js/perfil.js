const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

async function cargarPerfil() {
  try {
    const response = await fetch(`/api/perfil/${user.cedula}`);
    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo cargar el perfil.");
      return;
    }

    document.getElementById("perfilCedula").textContent = data.cedula || "";
    document.getElementById("perfilNombre").textContent = data.nombre || "";
    document.getElementById("perfilCorreo").textContent = data.correo || "";
    document.getElementById("perfilCuenta").textContent = data.cuenta || "";
    document.getElementById("perfilSaldo").textContent =
      Number(data.saldo).toLocaleString("es-CR");

    localStorage.setItem("loggedUser", JSON.stringify({
      ...user,
      numero_cuenta: data.cuenta,
      saldo: data.saldo,
      firma: data.firma,
      rostro: data.rostro,
      voz: data.voz
    }));

    await cargarTransacciones(data.cuenta);

  } catch (error) {
    console.error("Error cargando perfil:", error);
    alert("Error conectando con el servidor.");
  }
}

async function cargarTransacciones(numeroCuenta) {
  try {
    const response = await fetch(`/api/transacciones/${numeroCuenta}`);
    const transacciones = await response.json();

    const transactionsContainer = document.getElementById("transactionsContainer");

    if (!transactionsContainer) return;

    if (!Array.isArray(transacciones) || transacciones.length === 0) {
      transactionsContainer.innerHTML = `
        <div class="empty-transactions">
          No hay transacciones registradas para esta cuenta.
        </div>
      `;
      return;
    }

    const ultimasTres = transacciones.slice(0, 3);

    transactionsContainer.innerHTML = ultimasTres.map(tx => `
      <div class="transaction-item">
        <p><strong>Origen:</strong> ${tx.origen}</p>
        <p><strong>Destino:</strong> ${tx.destino}</p>
        <p><strong>Monto:</strong> ₡${Number(tx.monto).toLocaleString("es-CR")}</p>
        <p><strong>Descripción:</strong> ${tx.descripcion || "Sin descripción"}</p>
        <p><strong>Estado:</strong> ${tx.estado}</p>
        <p><strong>Fecha:</strong> ${tx.fecha}</p>
      </div>
    `).join("");

  } catch (error) {
    console.error("Error cargando transacciones:", error);
  }
}

async function renderNotifications() {
  const notificationBell = document.getElementById("notificationBell");
  const notificationPanel = document.getElementById("notificationPanel");
  const notificationList = document.getElementById("notificationList");
  const notificationCount = document.getElementById("notificationCount");
  const clearNotificationsBtn = document.getElementById("clearNotifications");

  if (!notificationBell || !notificationPanel || !notificationList || !notificationCount) return;

  try {
    const response = await fetch(`/api/notificaciones/${user.cedula}`);
    const notifications = await response.json();

    if (!response.ok || !Array.isArray(notifications)) {
      notificationList.innerHTML = `<div class="notification-empty">No se pudieron cargar las notificaciones.</div>`;
      notificationCount.textContent = "0";
      return;
    }

    notificationCount.textContent = notifications.length;

    if (notifications.length === 0) {
      notificationList.innerHTML = `<div class="notification-empty">No hay notificaciones.</div>`;
    } else {
      notificationList.innerHTML = notifications.map(n => `
        <div class="notification-item">
          <div class="notification-item-title">${n.title}</div>
          <div class="notification-item-text">${n.text}</div>
          <div class="notification-item-time">${n.time}</div>
        </div>
      `).join("");
    }

  } catch (error) {
    console.error("Error cargando notificaciones:", error);
    notificationList.innerHTML = `<div class="notification-empty">Error conectando con el servidor.</div>`;
    notificationCount.textContent = "0";
  }

  notificationBell.onclick = () => {
    notificationPanel.classList.toggle("hidden");
  };

  if (clearNotificationsBtn) {
    clearNotificationsBtn.onclick = async () => {
      try {
        const response = await fetch(`/api/notificaciones/limpiar/${user.cedula}`, {
          method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
          alert(data.error || "No se pudieron limpiar las notificaciones.");
          return;
        }

        renderNotifications();
      } catch (error) {
        console.error("Error limpiando notificaciones:", error);
      }
    };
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

cargarPerfil();
renderNotifications();