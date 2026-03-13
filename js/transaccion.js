const loggedUser = JSON.parse(localStorage.getItem("loggedUser"));

if (!loggedUser) {
  window.location.href = "login.html";
}

document.getElementById("txNombreUsuario").textContent = loggedUser.nombre;
document.getElementById("txCedulaUsuario").textContent = loggedUser.cedula;

const form = document.getElementById("transactionForm");

form.addEventListener("submit", function (e) {
  e.preventDefault();

  const cuentaDestino = document.getElementById("cuentaDestino").value.trim();
  const monto = parseFloat(document.getElementById("monto").value);
  const descripcion = document.getElementById("descripcion").value.trim();

  if (!cuentaDestino || !descripcion || isNaN(monto) || monto <= 0) {
    alert("Debe completar correctamente todos los campos de la transacción.");
    return;
  }

  const tipoAutenticacion = monto > 100000 ? "REFORZADA" : "ESTANDAR";

  const transactions = JSON.parse(localStorage.getItem("transactions")) || [];

  const nuevaTransaccion = {
    id: `TX-${Date.now()}`,
    cedula: loggedUser.cedula,
    nombre: loggedUser.nombre,
    cuentaDestino: cuentaDestino,
    monto: monto,
    descripcion: descripcion,
    tipoAutenticacion: tipoAutenticacion,
    estado: "PENDIENTE",
    fecha: new Date().toLocaleString()
  };

  transactions.push(nuevaTransaccion);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  localStorage.setItem("currentTransaction", JSON.stringify(nuevaTransaccion));

  if (tipoAutenticacion === "REFORZADA") {
    alert("Transacción crítica detectada. En el siguiente paso se solicitará autenticación reforzada.");
  } else {
    alert("Transacción registrada. En el siguiente paso se solicitará autenticación estándar.");
  }

  window.location.href = "autenticacion.html";
});