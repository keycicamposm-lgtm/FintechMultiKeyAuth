const canvas = document.getElementById("signatureCanvas");
const ctx = canvas.getContext("2d");
const clearBtn = document.getElementById("clearSignature");
const form = document.getElementById("registerForm");

const video = document.getElementById("video");
const faceCanvas = document.getElementById("faceCanvas");
const faceCtx = faceCanvas.getContext("2d");
const facePreview = document.getElementById("facePreview");

const startCameraBtn = document.getElementById("startCameraBtn");
const captureFaceBtn = document.getElementById("captureFaceBtn");

const startRecordingBtn = document.getElementById("startRecordingBtn");
const stopRecordingBtn = document.getElementById("stopRecordingBtn");
const audioPreview = document.getElementById("audioPreview");

let drawing = false;
let hasSignature = false;

let cameraStream = null;
let capturedFaceData = null;
let capturedFaceDescriptor = null;

let mediaRecorder = null;
let audioChunks = [];
let recordedVoiceData = null;
let currentAudioStream = null;

ctx.fillStyle = "white";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.strokeStyle = "black";
ctx.lineWidth = 2;
ctx.lineCap = "round";

async function loadFaceApiModels() {
  await faceapi.nets.tinyFaceDetector.loadFromUri("./models");
  await faceapi.nets.faceLandmark68Net.loadFromUri("./models");
  await faceapi.nets.faceRecognitionNet.loadFromUri("./models");
}

async function getFaceDescriptorFromDataUrl(dataUrl) {
  const img = await faceapi.fetchImage(dataUrl);

  const detection = await faceapi
    .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    throw new Error("No se detectó un rostro válido en la captura.");
  }

  return Array.from(detection.descriptor);
}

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
  hasSignature = true;
});

canvas.addEventListener("mouseup", () => {
  drawing = false;
});

canvas.addEventListener("mouseleave", () => {
  drawing = false;
});

clearBtn.addEventListener("click", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  hasSignature = false;
});

startCameraBtn.addEventListener("click", async () => {
  try {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    video.srcObject = cameraStream;
  } catch (error) {
    alert("No se pudo acceder a la cámara.");
    console.error(error);
  }
});

captureFaceBtn.addEventListener("click", async () => {
  try {
    if (!cameraStream) {
      alert("Primero debe activar la cámara.");
      return;
    }

    faceCtx.drawImage(video, 0, 0, faceCanvas.width, faceCanvas.height);
    capturedFaceData = faceCanvas.toDataURL("image/png");

    facePreview.src = capturedFaceData;
    facePreview.style.display = "block";

    await loadFaceApiModels();
    capturedFaceDescriptor = await getFaceDescriptorFromDataUrl(capturedFaceData);

    alert("Rostro capturado y descriptor facial generado correctamente.");
  } catch (error) {
    capturedFaceData = null;
    capturedFaceDescriptor = null;
    alert(error.message || "No se pudo procesar el rostro.");
    console.error(error);
  }
});

startRecordingBtn.addEventListener("click", async () => {
  try {
    currentAudioStream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    audioChunks = [];
    mediaRecorder = new MediaRecorder(currentAudioStream);

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
      const reader = new FileReader();

      reader.onloadend = () => {
        recordedVoiceData = reader.result;
        audioPreview.src = recordedVoiceData;
        audioPreview.style.display = "block";
      };

      reader.readAsDataURL(audioBlob);

      if (currentAudioStream) {
        currentAudioStream.getTracks().forEach(track => track.stop());
      }
    };

    mediaRecorder.start();
    alert("Grabación iniciada.");
  } catch (error) {
    alert("No se pudo acceder al micrófono.");
    console.error(error);
  }
});

stopRecordingBtn.addEventListener("click", () => {
  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    alert("No hay grabación en curso.");
    return;
  }

  mediaRecorder.stop();
  alert("Grabación detenida.");
});

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const cedula = document.getElementById("cedula").value.trim();
  const nombre = document.getElementById("nombre").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!cedula || !nombre || !correo || !password || !confirmPassword) {
    alert("Debe completar todos los campos.");
    return;
  }

  if (password !== confirmPassword) {
    alert("Las contraseñas no coinciden.");
    return;
  }

  if (!hasSignature) {
    alert("Debe registrar la firma.");
    return;
  }

  if (!capturedFaceData || !capturedFaceDescriptor) {
    alert("Debe capturar el rostro correctamente.");
    return;
  }

  if (!recordedVoiceData) {
    alert("Debe grabar la voz.");
    return;
  }

  const users = JSON.parse(localStorage.getItem("users")) || [];
  const existeCedula = users.some(user => user.cedula === cedula);

  if (existeCedula) {
    alert("Ya existe un usuario registrado con esa cédula.");
    return;
  }

  const firmaData = canvas.toDataURL("image/png");

  const nuevoUsuario = {
    cedula: cedula,
    nombre: nombre,
    correo: correo,
    password: password,
    firma: firmaData,
    rostro: capturedFaceData,
    rostroDescriptor: capturedFaceDescriptor,
    voz: recordedVoiceData
  };

  users.push(nuevoUsuario);
  localStorage.setItem("users", JSON.stringify(users));
  localStorage.setItem("loggedUser", JSON.stringify(nuevoUsuario));

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
  }

  alert("Usuario registrado correctamente.");
  window.location.href = "perfil.html";
});