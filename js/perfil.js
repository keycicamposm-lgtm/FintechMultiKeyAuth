const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "login.html";
}

document.getElementById("perfilCedula").textContent = user.cedula;
document.getElementById("perfilNombre").textContent = user.nombre;
document.getElementById("perfilCorreo").textContent = user.correo;

document.getElementById("perfilFirma").src = user.firma;
document.getElementById("perfilRostro").src = user.rostro;
document.getElementById("perfilVoz").src = user.voz;

const transactionsContainer = document.getElementById("transactionsContainer");
const transactions = JSON.parse(localStorage.getItem("transactions")) || [];

const userTransactions = transactions.filter(
  tx => tx.cedula === user.cedula
);

if (userTransactions.length === 0) {
  transactionsContainer.innerHTML = `
    <div class="empty-transactions">
      No hay transacciones registradas para este usuario.
    </div>
  `;
} else {
  transactionsContainer.innerHTML = userTransactions
    .map(tx => `
      <div class="transaction-item">
        <p><strong>ID:</strong> ${tx.id}</p>
        <p><strong>Cuenta destino:</strong> ${tx.cuentaDestino}</p>
        <p><strong>Monto:</strong> ₡${tx.monto}</p>
        <p><strong>Descripción:</strong> ${tx.descripcion}</p>
        <p><strong>Tipo de autenticación:</strong> ${tx.tipoAutenticacion}</p>
        <p><strong>Estado:</strong> ${tx.estado}</p>
        <p><strong>Fecha:</strong> ${tx.fecha}</p>
      </div>
    `)
    .join("");
}

document.getElementById("logoutBtn").addEventListener("click", function () {
  localStorage.removeItem("loggedUser");
});