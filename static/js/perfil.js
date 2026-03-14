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
    document.getElementById("perfilSaldo").textContent = data.saldo ?? "";

    const firmaImg = document.getElementById("perfilFirma");
    const rostroImg = document.getElementById("perfilRostro");
    const vozAudio = document.getElementById("perfilVoz");

    if (data.firma) firmaImg.src = data.firma;
    if (data.rostro) rostroImg.src = data.rostro;
    if (data.voz) vozAudio.src = data.voz;

    // actualiza también loggedUser
    localStorage.setItem("loggedUser", JSON.stringify({
      ...user,
      numero_cuenta: data.cuenta,
      saldo: data.saldo,
      firma: data.firma,
      rostro: data.rostro,
      voz: data.voz
    }));

  } catch (error) {
    console.error("Error cargando perfil:", error);
    alert("Error conectando con el servidor.");
  }
}

cargarPerfil();

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("loggedUser");
});