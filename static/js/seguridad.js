const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!user) {
  window.location.href = "/login";
}

async function cargarSeguridad() {
  try {
    const response = await fetch(`/api/perfil/${user.cedula}`);
    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "No se pudo cargar la seguridad.");
      return;
    }

    let metodos = 0;

    const previewFirma = document.getElementById("previewFirma");
    const previewRostro = document.getElementById("previewRostro");
    const previewVoz = document.getElementById("previewVoz");

    const estadoFirma = document.getElementById("estadoFirma");
    const estadoRostro = document.getElementById("estadoRostro");
    const estadoVoz = document.getElementById("estadoVoz");

    if (data.firma) {
      previewFirma.src = data.firma;
      previewFirma.style.display = "block";
      estadoFirma.textContent = "Registrado";
      estadoFirma.classList.add("ok");
      document.getElementById("progressFirma").classList.add("filled");
      metodos++;
    }

    if (data.rostro) {
      previewRostro.src = data.rostro;
      previewRostro.style.display = "block";
      estadoRostro.textContent = "Registrado";
      estadoRostro.classList.add("ok");
      document.getElementById("progressRostro").classList.add("filled");
      metodos++;
    }

    if (data.voz) {
      previewVoz.src = data.voz;
      previewVoz.style.display = "block";
      estadoVoz.textContent = "Registrado";
      estadoVoz.classList.add("ok");
      document.getElementById("progressVoz").classList.add("filled");
      metodos++;
    }

    const securityDescription = document.getElementById("securityDescription");
    const securityBadge = document.getElementById("securityBadge");

    if (metodos === 0) {
      securityDescription.textContent = "No tiene métodos biométricos registrados.";
      securityBadge.textContent = "Bajo";
      securityBadge.style.background = "rgba(239, 68, 68, 0.18)";
      securityBadge.style.color = "#f87171";
    } else if (metodos === 1) {
      securityDescription.textContent = "Tiene un método biométrico registrado.";
      securityBadge.textContent = "Medio";
      securityBadge.style.background = "rgba(245, 158, 11, 0.18)";
      securityBadge.style.color = "#fbbf24";
    } else {
      securityDescription.textContent = "Cuenta con múltiples métodos biométricos registrados.";
      securityBadge.textContent = "Alto";
      securityBadge.style.background = "rgba(34, 197, 94, 0.18)";
      securityBadge.style.color = "#4ade80";
    }

  } catch (error) {
    console.error("Error cargando seguridad:", error);
    alert("Error conectando con el servidor.");
  }
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedUser");
  });
}

cargarSeguridad();


const requestButtons = document.querySelectorAll(".request-btn");
const requestMessage = document.getElementById("requestMessage");

requestButtons.forEach(button => {
  button.addEventListener("click", async () => {

    const tipo = button.dataset.type;

    try {

      const response = await fetch("/api/solicitar-biometria", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          cedula: user.cedula,
          tipo: tipo
        })
      });

      const data = await response.json();

      if (!response.ok) {
        requestMessage.textContent = data.error || "Error al enviar solicitud.";
        return;
      }

      requestMessage.textContent =
        `Solicitud enviada para actualizar ${tipo}. Pendiente de aprobación del administrador.`;

    } catch (error) {
      console.error(error);
      requestMessage.textContent = "Error conectando con el servidor.";
    }

  });
});

const floatingLogout = document.getElementById("floatingLogout");

if (floatingLogout) {
  floatingLogout.addEventListener("click", () => {

    const confirmLogout = confirm("¿Desea cerrar sesión?");

    if (!confirmLogout) return;

    localStorage.removeItem("loggedUser");

    window.location.href = "/";
  });
}
