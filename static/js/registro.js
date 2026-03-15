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

let faceModelsLoaded = false;

ctx.fillStyle = "white";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.strokeStyle = "black";
ctx.lineWidth = 2;
ctx.lineCap = "round";

async function loadFaceApiModels() {
  if (faceModelsLoaded) return;

  await faceapi.nets.tinyFaceDetector.loadFromUri("/static/models");
  await faceapi.nets.faceLandmark68Net.loadFromUri("/static/models");
  await faceapi.nets.faceRecognitionNet.loadFromUri("/static/models");

  faceModelsLoaded = true;
  console.log("Modelos faciales cargados correctamente.");
}

async function getFaceDescriptorFromCanvas(canvasElement) {
  const attempts = [
    new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.1 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.1 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.1 })
  ];

  for (const options of attempts) {
    console.log("Intentando detección con:", options);

    const detection = await faceapi
      .detectSingleFace(canvasElement, options)
      .withFaceLandmarks()
      .withFaceDescriptor();

    console.log("Resultado detection:", detection);

    if (detection) {
      return Array.from(detection.descriptor);
    }
  }

  throw new Error("No se detectó un rostro válido en la captura. Verifique iluminación, encuadre y distancia.");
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
    console.log("Cámara activada correctamente.");
  } catch (error) {
    alert("No se pudo acceder a la cámara.");
    console.error("Error al activar cámara:", error);
  }
});

captureFaceBtn.addEventListener("click", async () => {
  try {
    if (!cameraStream) {
      alert("Primero debe activar la cámara.");
      return;
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      alert("La cámara aún no está lista. Espere un momento e inténtelo de nuevo.");
      return;
    }

    // Usa el tamaño real del video
    faceCanvas.width = video.videoWidth;
    faceCanvas.height = video.videoHeight;

    faceCtx.drawImage(video, 0, 0, faceCanvas.width, faceCanvas.height);
    capturedFaceData = faceCanvas.toDataURL("image/png");

    facePreview.src = capturedFaceData;
    facePreview.style.display = "block";

    console.log("Imagen capturada correctamente");

    await loadFaceApiModels();
    console.log("Modelos cargados correctamente");

    capturedFaceDescriptor = await getFaceDescriptorFromCanvas(faceCanvas);
    console.log("Descriptor facial generado:", capturedFaceDescriptor);

    alert("Rostro capturado correctamente.");
  } catch (error) {
    capturedFaceData = null;
    capturedFaceDescriptor = null;
    console.error("Error real al capturar rostro:", error);
    alert("Error al procesar el rostro. Revise la consola.");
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
        console.log("Voz grabada correctamente.");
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
    console.error("Error al activar micrófono:", error);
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

  if (!capturedFaceData) {
    alert("Debe capturar el rostro.");
    return;
  }

  if (!capturedFaceDescriptor) {
    console.log("capturedFaceData existe:", !!capturedFaceData);
    console.log("capturedFaceDescriptor existe:", capturedFaceDescriptor);
    alert("Se capturó la imagen, pero no se generó el descriptor facial. Revise la consola.");
    return;
  }

  if (!recordedVoiceData) {
    alert("Debe grabar la voz.");
    return;
  }

  const firmaData = canvas.toDataURL("image/png");

  const payload = {
    cedula: cedula,
    nombre: nombre,
    correo: correo,
    password: password,
    firma: firmaData,
    rostro: capturedFaceData,
    voz: recordedVoiceData
  };

  try {
    const response = await fetch("/api/registro", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "No se pudo registrar el usuario.");
      return;
    }

    localStorage.setItem("loggedUser", JSON.stringify(result.usuario));

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    alert("Usuario registrado correctamente.");
    window.location.href = "/perfil";
  } catch (error) {
    console.error("Error conectando con el servidor:", error);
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
