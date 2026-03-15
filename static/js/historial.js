const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

const historyContainer = document.getElementById("historyContainer");
const searchInput = document.getElementById("searchInput");
const estadoFilter = document.getElementById("estadoFilter");

let transaccionesGlobales = [];

function formatMoney(value) {
  return Number(value).toLocaleString("es-CR");
}

function renderTransacciones(transacciones) {
  if (!Array.isArray(transacciones) || transacciones.length === 0) {
    historyContainer.innerHTML = `
      <div class="empty-transactions">
        No hay transacciones registradas para esta cuenta.
      </div>
    `;
    return;
  }

  historyContainer.innerHTML = transacciones.map(tx => {
    const esSalida = tx.origen === user.numero_cuenta;
    const direccion = esSalida ? "Salida" : "Ingreso";
    const directionClass = esSalida ? "out" : "in";

    let estadoClass = "pendiente";
    if ((tx.estado || "").toUpperCase() === "APROBADA") estadoClass = "aprobada";
    if ((tx.estado || "").toUpperCase() === "RECHAZADA") estadoClass = "rechazada";

    return `
      <div class="transaction-item">
        <p><strong>Tipo:</strong> <span class="transaction-direction ${directionClass}">${direccion}</span></p>
        <p><strong>Origen:</strong> ${tx.origen}</p>
        <p><strong>Destino:</strong> ${tx.destino}</p>
        <p><strong>Monto:</strong> ₡${formatMoney(tx.monto)}</p>
        <p><strong>Descripción:</strong> ${tx.descripcion || "Sin descripción"}</p>
        <p><strong>Estado:</strong> <span class="transaction-badge ${estadoClass}">${tx.estado}</span></p>
        <p><strong>Fecha:</strong> ${tx.fecha}</p>
      </div>
    `;
  }).join("");
}

function aplicarFiltros() {
  const search = searchInput.value.trim().toLowerCase();
  const estado = estadoFilter.value.trim().toUpperCase();

  const filtradas = transaccionesGlobales.filter(tx => {
    const matchSearch =
      !search ||
      (tx.origen && tx.origen.toLowerCase().includes(search)) ||
      (tx.destino && tx.destino.toLowerCase().includes(search)) ||
      (tx.descripcion && tx.descripcion.toLowerCase().includes(search));

    const matchEstado =
      !estado || (tx.estado && tx.estado.toUpperCase() === estado);

    return matchSearch && matchEstado;
  });

  renderTransacciones(filtradas);
}

async function cargarHistorial() {
  try {
    const response = await fetch(`/api/transacciones/${user.numero_cuenta}`);
    const data = await response.json();

    if (!response.ok) {
      historyContainer.innerHTML = `
        <div class="empty-transactions">
          No se pudo cargar el historial.
        </div>
      `;
      return;
    }

    transaccionesGlobales = Array.isArray(data) ? data : [];
    renderTransacciones(transaccionesGlobales);

  } catch (error) {
    console.error("Error cargando historial:", error);
    historyContainer.innerHTML = `
      <div class="empty-transactions">
        Error conectando con el servidor.
      </div>
    `;
  }
}

searchInput.addEventListener("input", aplicarFiltros);
estadoFilter.addEventListener("change", aplicarFiltros);

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedUser");
  });
}

cargarHistorial();
const floatingLogout = document.getElementById("floatingLogout");

if (floatingLogout) {
  floatingLogout.addEventListener("click", () => {

    const confirmLogout = confirm("¿Desea cerrar sesión?");

    if (!confirmLogout) return;

    localStorage.removeItem("loggedUser");

    window.location.href = "/";
  });
}
