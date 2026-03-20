const user = JSON.parse(localStorage.getItem("loggedUser"));
const currentTransaction = JSON.parse(localStorage.getItem("currentTransaction"));

if (!user) {
  window.location.href = "/login";
}

if (!currentTransaction) {
  window.location.href = "/transaccion";
}

const authVideo = document.getElementById("authVideo");
const authFaceCanvas = document.getElementById("authFaceCanvas");
const authFacePreview = document.getElementById("authFacePreview");
const authMessage = document.getElementById("authMessage");
const authTransactionInfo = document.getElementById("authTransactionInfo");

const startAuthCameraBtn = document.getElementById("startAuthCamera");
const captureAuthFaceBtn = document.getElementById("captureAuthFace");

let authCameraStream = null;
let faceModelsLoaded = false;

authTransactionInfo.textContent =
  `Se transferirán ₡${Number(currentTransaction.monto).toLocaleString("es-CR")} a la cuenta ${currentTransaction.cuenta_destino}.`;

async function loadFaceApiModels() {
  if (faceModelsLoaded) return;

  await faceapi.nets.tinyFaceDetector.loadFromUri("/static/models");
  await faceapi.nets.faceLandmark68Net.loadFromUri("/static/models");
  await faceapi.nets.faceRecognitionNet.loadFromUri("/static/models");

  faceModelsLoaded = true;
  console.log("Modelos faciales cargados.");
}

async function getDescriptorFromImage(input) {
  const attempts = [
    new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.1 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.1 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.1 })
  ];

  for (const options of attempts) {
    const detection = await faceapi
      .detectSingleFace(input, options)
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (detection) {
      return detection.descriptor;
    }
  }

  throw new Error("No se detectó un rostro válido.");
}

async function getStoredUserFace() {
  const response = await fetch(`/api/perfil/${user.cedula}`);
  const data = await response.json();

  if (!response.ok || !data.rostro) {
    throw new Error("No se pudo cargar el rostro registrado del usuario.");
  }

  const img = await faceapi.fetchImage(data.rostro);
  return img;
}

startAuthCameraBtn.addEventListener("click", async () => {
  try {
    if (authCameraStream) {
      authCameraStream.getTracks().forEach(track => track.stop());
    }

    authCameraStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    authVideo.srcObject = authCameraStream;
    authMessage.textContent = "Cámara activada correctamente.";
  } catch (error) {
    console.error(error);
    authMessage.textContent = "No se pudo acceder a la cámara.";
  }
});

captureAuthFaceBtn.addEventListener("click", async () => {
  try {
    authMessage.textContent = "Validando rostro...";

    if (!authCameraStream) {
      authMessage.textContent = "Primero debe activar la cámara.";
      return;
    }

    if (authVideo.videoWidth === 0 || authVideo.videoHeight === 0) {
      authMessage.textContent = "La cámara aún no está lista. Inténtelo de nuevo.";
      return;
    }

    await loadFaceApiModels();

    // Captura rostro en vivo
    authFaceCanvas.width = authVideo.videoWidth;
    authFaceCanvas.height = authVideo.videoHeight;
    const authCtx = authFaceCanvas.getContext("2d");
    authCtx.drawImage(authVideo, 0, 0, authFaceCanvas.width, authFaceCanvas.height);

    const liveFaceData = authFaceCanvas.toDataURL("image/png");
    authFacePreview.src = liveFaceData;
    authFacePreview.style.display = "block";

    const registeredImage = await getStoredUserFace();

    const registeredDescriptor = await getDescriptorFromImage(registeredImage);
    const liveDescriptor = await getDescriptorFromImage(authFaceCanvas);

    const distance = faceapi.euclideanDistance(registeredDescriptor, liveDescriptor);
    console.log("Distancia facial:", distance);

    const threshold = 0.55;

    if (distance > threshold) {
      authMessage.textContent = `Rostro no validado. Distancia detectada: ${distance.toFixed(4)}`;
      return;
    }

    authMessage.textContent = "Rostro validado. Ejecutando transferencia...";

    const response = await fetch("/api/transaccion", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(currentTransaction)
    });

    const data = await response.json();

    if (!response.ok) {
      authMessage.textContent = data.error || "No se pudo ejecutar la transferencia.";
      return;
    }

    const updatedUser = {
      ...user,
      saldo: data.saldo_actual
    };

    localStorage.setItem("loggedUser", JSON.stringify(updatedUser));
    localStorage.removeItem("currentTransaction");

    authMessage.textContent = "Transferencia ejecutada correctamente.";

    if (authCameraStream) {
      authCameraStream.getTracks().forEach(track => track.stop());
    }

    setTimeout(() => {
      window.location.href = "/perfil";
    }, 1200);

  } catch (error) {
    console.error("Error en autenticación facial:", error);
    authMessage.textContent = error.message || "Error al validar el rostro.";
  }
});

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedUser");
    localStorage.removeItem("currentTransaction");
  });
}