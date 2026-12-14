// Small preview image for the gallery grid (the original is uploaded untouched).
// Photos: scaled-down copy. Videos: a frame from the start of the clip.
// Returns a JPEG Blob, or null if the browser can't make one.

const EDGE = 480;
const QUALITY = 0.75;

export async function makeThumbnail(file) {
  try {
    if (file.type.startsWith("image/")) return await imageThumb(file);
    if (file.type.startsWith("video/")) return await videoThumb(file);
  } catch {}
  return null;
}

async function imageThumb(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return await draw(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close?.();
  }
}

function videoThumb(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    let settled = false;
    const done = (blob) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      v.removeAttribute("src");
      v.load();
      resolve(blob);
    };
    const timer = setTimeout(() => done(null), 8000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onloadeddata = () => {
      v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
    };
    v.onseeked = () => {
      draw(v, v.videoWidth, v.videoHeight).then(done, () => done(null));
    };
    v.onerror = () => done(null);
    v.src = url;
  });
}

function draw(source, sw, sh) {
  if (!sw || !sh) return Promise.resolve(null);
  const scale = Math.min(1, EDGE / Math.max(sw, sh));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(source, 0, 0, w, h);
  return new Promise((res) => canvas.toBlob(res, "image/jpeg", QUALITY));
}
