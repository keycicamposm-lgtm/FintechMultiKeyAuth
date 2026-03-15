const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

document.getElementById("txNombreUsuario").textContent = user.nombre || "";
document.getElementById("txCedulaUsuario").textContent = user.cedula || "";
document.getElementById("txCuentaOrigen").textContent = user.numero_cuenta || "";
document.getElementById("txSaldoDisponible").textContent =
  Number(user.saldo).toLocaleString("es-CR");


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


  try {
    const response = await fetch("/api/transaccion", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        cuenta_origen: user.numero_cuenta,
        cuenta_destino: cuentaDestino,
        monto: monto,
        descripcion: descripcion

      })
    
    });

    const data = await response.json();
    

    if (!response.ok) {
  transactionMessage.textContent = data.error || "No se pudo realizar la transferencia.";
  return;
}

transactionMessage.textContent = "Transferencia realizada correctamente.";

const updatedUser = {
  ...user,
  saldo: data.saldo_actual
};

localStorage.setItem("loggedUser", JSON.stringify(updatedUser));

const notificationKey = `notifications_${user.cedula}`;
const existingNotifications = JSON.parse(localStorage.getItem(notificationKey)) || [];

existingNotifications.unshift({
  title: "Transferencia realizada",
  text: `Se realizó una transferencia por ₡${Number(monto).toLocaleString("es-CR")} a la cuenta ${cuentaDestino}.`,
  time: "Reciente"
});

localStorage.setItem(notificationKey, JSON.stringify(existingNotifications));

setTimeout(() => {
  window.location.href = "/perfil";
}, 1200);

  } catch (error) {
    console.error("Error en transferencia:", error);
    transactionMessage.textContent = "Error conectando con el servidor.";
  }
});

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
