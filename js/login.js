document.getElementById("loginForm").addEventListener("submit", function(e){

    e.preventDefault();

    const cedula = document.getElementById("cedula").value;
    const password = document.getElementById("password").value;

    const users = JSON.parse(localStorage.getItem("users")) || [];

    const user = users.find(u => 
        u.cedula === cedula && u.password === password
    );

    if(user){

        localStorage.setItem("loggedUser", JSON.stringify(user));

        window.location.href = "perfil.html";

    } else {

        alert("Cédula o contraseña incorrecta");

    }

});