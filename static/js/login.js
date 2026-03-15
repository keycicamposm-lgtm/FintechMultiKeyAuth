document.getElementById("loginForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const cedula = document.getElementById("cedula").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!cedula || !password) {
    alert("Debe ingresar cédula y contraseña.");
    return;
  }

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        cedula: cedula,
        password: password
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "No se pudo iniciar sesión.");
      return;
    }

    localStorage.setItem("loggedUser", JSON.stringify(result.usuario));

    if (result.usuario.rol === "admin") {
      window.location.href = "/admin";
    } else {
      window.location.href = "/perfil";
    }

  } catch (error) {
    console.error("Error en login:", error);
    alert("Error conectando con el servidor.");
  }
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
