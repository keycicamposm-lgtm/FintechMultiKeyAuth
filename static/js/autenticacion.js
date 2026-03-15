const transaction = JSON.parse(localStorage.getItem("currentTransaction"));
const user = JSON.parse(localStorage.getItem("loggedUser"));

if (!transaction || !user) {
  window.location.href = "perfil.html";
}

const authInfo = document.getElementById("authInfo");
const voiceSection = document.getElementById("voiceSection");

authInfo.innerHTML = `
  <p><strong>Usuario:</strong> ${user.nombre}</p>
  <p><strong>Monto:</strong> ₡${transaction.monto}</p>
  <p><strong>Tipo autenticación:</strong> ${transaction.tipoAutenticacion}</p>
`;

if (transaction.tipoAutenticacion === "ESTANDAR") {
  voiceSection.style.display = "none";
}

async function loadFaceApiModels() {
  await faceapi.nets.tinyFaceDetector.loadFromUri("./models");
  await faceapi.nets.faceLandmark68Net.loadFromUri("./models");
  await faceapi.nets.faceRecognitionNet.loadFromUri("./models");
}

async function verifyFace(liveFaceDataUrl, storedDescriptor, expectedLabel) {
  const img = await faceapi.fetchImage(liveFaceDataUrl);

  const detection = await faceapi
    .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    throw new Error("No se detectó un rostro en la validación.");
  }

  const liveDescriptor = detection.descriptor;

  const labeledDescriptor = new faceapi.LabeledFaceDescriptors(expectedLabel, [
    new Float32Array(storedDescriptor)
  ]);

  const faceMatcher = new faceapi.FaceMatcher([labeledDescriptor], 0.6);
  const bestMatch = faceMatcher.findBestMatch(liveDescriptor);

  return {
    label: bestMatch.label,
    distance: bestMatch.distance,
    matched: bestMatch.label === expectedLabel
  };
}

const canvas = document.getElementById("authSignatureCanvas");
const ctx = canvas.getContext("2d");
let drawing = false;
let hasAuthSignature = false;

ctx.fillStyle = "white";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.strokeStyle = "black";
ctx.lineWidth = 2;
ctx.lineCap = "round";

function getMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height)
  };
}

canvas.addEventListener("mousedown", (e) => {
  drawing = true;
  const pos = getMousePosition(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
});

canvas.addEventListener("mousemove", (e) => {
  if (!drawing) return;
  const pos = getMousePosition(e);
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  hasAuthSignature = true;
});

canvas.addEventListener("mouseup", () => {
  drawing = false;
});

canvas.addEventListener("mouseleave", () => {
  drawing = false;
});

document.getElementById("clearAuthSignature").onclick = () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  hasAuthSignature = false;
};

let cameraStream = null;
let capturedAuthFaceData = null;

const video = document.getElementById("authVideo");
const facePreview = document.getElementById("authFacePreview");

document.getElementById("startAuthCamera").onclick = async () => {
  try {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = cameraStream;
  } catch (error) {
    alert("No se pudo acceder a la cámara.");
    console.error(error);
  }
};

document.getElementById("captureAuthFace").onclick = () => {
  if (!cameraStream) {
    alert("Primero debe activar la cámara.");
    return;
  }

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = 500;
  tempCanvas.height = 300;
  const tempCtx = tempCanvas.getContext("2d");
  tempCtx.drawImage(video, 0, 0, 500, 300);

  capturedAuthFaceData = tempCanvas.toDataURL("image/png");
  facePreview.src = capturedAuthFaceData;
  facePreview.style.display = "block";
};

let recorder = null;
let chunks = [];
let recordedAuthVoice = null;
let authAudioStream = null;

document.getElementById("startAuthVoice").onclick = async () => {
  try {
    authAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunks = [];
    recorder = new MediaRecorder(authAudioStream);

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      const reader = new FileReader();

      reader.onloadend = () => {
        recordedAuthVoice = reader.result;
        document.getElementById("authVoicePreview").src = recordedAuthVoice;
      };

      reader.readAsDataURL(blob);

      if (authAudioStream) {
        authAudioStream.getTracks().forEach(track => track.stop());
      }
    };

    recorder.start();
    alert("Grabación iniciada.");
  } catch (error) {
    alert("No se pudo acceder al micrófono.");
    console.error(error);
  }
};

document.getElementById("stopAuthVoice").onclick = () => {
  if (!recorder || recorder.state === "inactive") {
    alert("No hay grabación en curso.");
    return;
  }

  recorder.stop();
  alert("Grabación detenida.");
};

document.getElementById("validateAuth").onclick = async () => {
  try {
    if (!hasAuthSignature) {
      alert("Debe confirmar la firma.");
      return;
    }

    if (!capturedAuthFaceData) {
      alert("Debe capturar el rostro para validar.");
      return;
    }

    if (transaction.tipoAutenticacion === "REFORZADA" && !recordedAuthVoice) {
      alert("Debe grabar la voz para esta transacción reforzada.");
      return;
    }

    await loadFaceApiModels();

    const resultadoRostro = await verifyFace(
      capturedAuthFaceData,
      user.rostroDescriptor,
      user.cedula
    );

    if (!resultadoRostro.matched) {
      let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
      const index = transactions.findIndex(t => t.id === transaction.id);

      if (index !== -1) {
        transactions[index].estado = "RECHAZADA";
        transactions[index].resultadoRostro = `No coincidente (${resultadoRostro.distance.toFixed(4)})`;
      }

      localStorage.setItem("transactions", JSON.stringify(transactions));

      alert(`Rostro no válido. Distancia detectada: ${resultadoRostro.distance.toFixed(4)}`);
      window.location.href = "perfil.html";
      return;
    }

    let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
    const index = transactions.findIndex(t => t.id === transaction.id);

    if (index !== -1) {
      transactions[index].estado = "APROBADA";
      transactions[index].resultadoRostro = `Coincidente (${resultadoRostro.distance.toFixed(4)})`;
      transactions[index].firmaConfirmada = true;
      transactions[index].vozConfirmada = transaction.tipoAutenticacion === "REFORZADA";
    }

    localStorage.setItem("transactions", JSON.stringify(transactions));

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    alert("Rostro validado correctamente. Transacción aprobada.");
    window.location.href = "perfil.html";
  } catch (error) {
    console.error(error);
    alert(error.message || "Error al validar la autenticación.");
  }
};
const floatingLogout = document.getElementById("floatingLogout");

if (floatingLogout) {
  floatingLogout.addEventListener("click", () => {

    const confirmLogout = confirm("¿Desea cerrar sesión?");

    if (!confirmLogout) return;

    localStorage.removeItem("loggedUser");

    window.location.href = "/";
  });
}
