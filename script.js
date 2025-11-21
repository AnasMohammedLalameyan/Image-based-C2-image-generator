////////////////////////////////////////////////////////////
// TAB LOGIC
////////////////////////////////////////////////////////////
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));

    btn.classList.add('active');
    document.getElementById(btn.dataset.target).classList.remove('hidden');
  });
});

// Modal Toggle
function toggleModal(id) {
    document.getElementById(id).classList.toggle('hidden');
}

////////////////////////////////////////////////////////////
// HELPER: LOAD IMAGE INTO CANVAS
////////////////////////////////////////////////////////////
function loadImageToCanvas(file, canvasId, callback = null) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");

  const reader = new FileReader();
  const img = new Image();

  reader.onload = () => {
    img.src = reader.result;
  };
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    if (callback) callback();
  };

  reader.readAsDataURL(file);
}

////////////////////////////////////////////////////////////
// CLASSIC ENCODE — Preview Input Image
////////////////////////////////////////////////////////////
function previewEncodeImage() {
  const file = document.getElementById("baseFile").files[0];
  if (!file) return;

  loadImageToCanvas(file, "original-canvas", () => {
    document.getElementById("encode-results").classList.remove("hidden");
  });
}

////////////////////////////////////////////////////////////
// DECODE — Preview Input Image
////////////////////////////////////////////////////////////
function previewDecodeImage() {
  const file = document.getElementById("decodeFile").files[0];
  if (!file) return;

  loadImageToCanvas(file, "decode-canvas", () => {
    document.getElementById("decode-results").classList.remove("hidden");
  });
}

////////////////////////////////////////////////////////////
// LSB ENCODER — Updated to match provided technique
////////////////////////////////////////////////////////////
function classicLSBEncode(originalCtx, nulledCtx, finalCtx, message, width, height) {

  // Normalize LSBs (match provided: if odd, subtract 1)
  const original = originalCtx.getImageData(0, 0, width, height);
  let pixel = original.data;

  for (let i = 0, n = pixel.length; i < n; i += 4) {
    for (let offset = 0; offset < 3; offset++) {
      if (pixel[i + offset] % 2 != 0) {
        pixel[i + offset]--;
      }
    }
  }
  nulledCtx.putImageData(original, 0, 0);

  // Convert to binary (match provided: pad with leading zeros)
  let binaryMessage = "";
  for (let i = 0; i < message.length; i++) {
    let binaryChar = message[i].charCodeAt(0).toString(2);
    while (binaryChar.length < 8) {
      binaryChar = "0" + binaryChar;
    }
    binaryMessage += binaryChar;
  }

  // Apply binary into image (match provided: += parseInt(bit))
  const msgImg = nulledCtx.getImageData(0, 0, width, height);
  pixel = msgImg.data;

  let counter = 0;
  for (let i = 0, n = pixel.length; i < n; i += 4) {
    for (let offset = 0; offset < 3; offset++) {
      if (counter < binaryMessage.length) {
        pixel[i + offset] += parseInt(binaryMessage[counter]);
        counter++;
      } else {
        break;
      }
    }
  }

  finalCtx.putImageData(msgImg, 0, 0);
  return binaryMessage;
}

////////////////////////////////////////////////////////////
// CLASSIC ENCODE (Triggered by UI)
////////////////////////////////////////////////////////////
function encodeMessage() {
  const message = document.getElementById("message").value.trim();
  const err = document.getElementById("encode-error");

  if (!message) {
    err.textContent = "Message cannot be empty.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");

  const origCanvas = document.getElementById("original-canvas");
  const nullCanvas = document.getElementById("nulled-canvas");
  const encCanvas  = document.getElementById("encoded-canvas");

  if (origCanvas.width === 0 || origCanvas.height === 0) {
    err.textContent = "Please select an image first.";
    err.classList.remove("hidden");
    return;
  }

  const origCtx = origCanvas.getContext("2d");
  const nullCtx = nullCanvas.getContext("2d");
  const encCtx  = encCanvas.getContext("2d");

  nullCanvas.width = encCanvas.width = origCanvas.width;
  nullCanvas.height = encCanvas.height = origCanvas.height;

  const capacity = origCanvas.width * origCanvas.height * 3;
  const needed = message.length * 8;

  if (needed > capacity) {
    err.textContent = "Message too large for this image.";
    err.classList.remove("hidden");
    return;
  }

  const binary = classicLSBEncode(
    origCtx, nullCtx, encCtx,
    message,
    origCanvas.width, origCanvas.height
  );

  document.getElementById("binary-output").value = binary;
  document.getElementById("encode-results").classList.remove("hidden");
}

////////////////////////////////////////////////////////////
// DECODE MESSAGE (New, matching provided technique)
////////////////////////////////////////////////////////////
function decodeMessage() {
  const err = document.getElementById("decode-error");
  const decodeCanvas = document.getElementById("decode-canvas");

  if (decodeCanvas.width === 0 || decodeCanvas.height === 0) {
    err.textContent = "Please select an image first.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");

  const ctx = decodeCanvas.getContext("2d");
  const original = ctx.getImageData(0, 0, decodeCanvas.width, decodeCanvas.height());
  const pixel = original.data;
  let binaryMessage = "";

  // Extract bits (match provided: %2 != 0 ? 1 : 0)
  for (let i = 0, n = pixel.length; i < n; i += 4) {
    for (let offset = 0; offset < 3; offset++) {
      let value = 0;
      if (pixel[i + offset] % 2 != 0) {
        value = 1;
      }
      binaryMessage += value;
    }
  }

  // Convert binary to text (match provided: shift and OR)
  let output = "";
  for (let i = 0; i < binaryMessage.length; i += 8) {
    let c = 0;
    for (let j = 0; j < 8; j++) {
      c <<= 1;
      c |= parseInt(binaryMessage[i + j]);
    }
    output += String.fromCharCode(c);
  }

  document.getElementById("decoded-output").value = output;
  document.getElementById("decode-results").classList.remove("hidden");
}

////////////////////////////////////////////////////////////
// AI ENCODE — POLLINATIONS IMAGE GENERATION
////////////////////////////////////////////////////////////
async function generateAIImage(prompt, canvasId) {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;

  return new Promise((resolve, reject) => {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      resolve(true);
    };

    img.onerror = () => resolve(false);
    img.src = url;
  });
}

////////////////////////////////////////////////////////////
// AI ENCODE — Controller
////////////////////////////////////////////////////////////
async function startAIGenerationAndEncode(event) {
  const prompt = document.getElementById("promptInput").value.trim();
  const message = document.getElementById("secretMessage").value.trim();
  const err = document.getElementById("encode-error-ai");

  if (!prompt || !message) {
    err.textContent = "Prompt and secret message required.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");

  const generateButton = event.target.closest('button');
  generateButton.disabled = true;
  generateButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Generating Artifact...';

  const ok = await generateAIImage(prompt, "generatedCanvas");
  if (!ok) {
    err.textContent = "AI failed to generate image.";
    err.classList.remove("hidden");
    generateButton.disabled = false;
    generateButton.innerHTML = '<i class="fas fa-magic mr-2"></i>GENERATE & SECURE';
    return;
  }

  const genCanvas = document.getElementById("generatedCanvas");
  const aiCanvas  = document.getElementById("aiEncodedCanvas");

  const genCtx = genCanvas.getContext("2d");
  const aiCtx  = aiCanvas.getContext("2d");

  aiCanvas.width  = genCanvas.width;
  aiCanvas.height = genCanvas.height;

  const capacity = genCanvas.width * genCanvas.height * 3;
  const needed = message.length * 8;

  if (needed > capacity) {
    err.textContent = "Message too large for generated image.";
    err.classList.remove("hidden");
    generateButton.disabled = false;
    generateButton.innerHTML = '<i class="fas fa-magic mr-2"></i>GENERATE & SECURE';
    return;
  }

  classicLSBEncode(
    genCtx, genCtx, aiCtx,
    message,
    genCanvas.width, genCanvas.height
  );

  document.getElementById("genai-results").classList.remove("hidden");

  generateButton.disabled = false;
  generateButton.innerHTML = '<i class="fas fa-magic mr-2"></i>GENERATE & SECURE';

  document.getElementById("genai-results").scrollIntoView({ behavior: 'smooth' });
}

////////////////////////////////////////////////////////////
// DOWNLOAD FUNCTION
////////////////////////////////////////////////////////////
function downloadImage(canvasId, filename) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || canvas.width === 0) {
    document.getElementById('encode-error').textContent = 'Cannot download: Canvas is empty.';
    document.getElementById('encode-error').classList.remove('hidden');
    return;
  }
  document.getElementById('encode-error').classList.add('hidden');
  const link = document.createElement('a');
  link.download = `${filename}-${new Date().getTime()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// Initial setup
document.addEventListener('DOMContentLoaded', () => {
  // Ensure the Synopsis tab is active by default
  document.getElementById('synopsis-tab').click();
});