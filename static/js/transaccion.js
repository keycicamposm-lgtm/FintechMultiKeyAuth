const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

document.getElementById("txNombreUsuario").textContent = user.nombre || "";
document.getElementById("txCedulaUsuario").textContent = user.cedula || "";
document.getElementById("txCuentaOrigen").textContent = user.numero_cuenta || "";
document.getElementById("txSaldoDisponible").textContent =
  Number(user.saldo || 0).toLocaleString("es-CR");

const form = document.getElementById("transactionForm");
const transactionMessage = document.getElementById("transactionMessage");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const cuentaDestino = document.getElementById("cuentaDestino").value.trim();
  const monto = parseFloat(document.getElementById("monto").value);
  const descripcion = document.getElementById("descripcion").value.trim();

  if (!cuentaDestino || !descripcion || isNaN(monto) || monto <= 0) {
    transactionMessage.textContent = "Complete correctamente todos los campos.";
    return;
  }

  if (cuentaDestino === user.numero_cuenta) {
    transactionMessage.textContent = "No puede transferirse dinero a su misma cuenta.";
    return;
  }

  const pendingTransaction = {
    cuenta_origen: user.numero_cuenta,
    cuenta_destino: cuentaDestino,
    monto: monto,
    descripcion: descripcion
  };

  localStorage.setItem("currentTransaction", JSON.stringify(pendingTransaction));
  window.location.href = "/autenticacion";
});

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedUser");
  });
}