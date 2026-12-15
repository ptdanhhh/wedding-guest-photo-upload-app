// Upload logic (framework-agnostic). Files are sent untouched (full size).
// Small files go in one PUT; large ones use R2 multipart with parallel parts and per-part retry.
import { api, authHeaders } from "./api.js";
import { makeThumbnail } from "./thumbnail.js";

export const SINGLE_LIMIT = 20 * 1024 * 1024; // above this -> multipart (parallel parts)
export const PART_SIZE = 10 * 1024 * 1024; // 10 MB parts (R2 minimum is 5 MB)
export const PARALLEL_PARTS = 4; // parts in flight at once per file

// XHR so we get upload progress
function xhrPut(url, body, hdrs, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    for (const [k, v] of Object.entries(hdrs)) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded);
    x.onload = () => {
      let data = {};
      try {
        data = JSON.parse(x.responseText);
      } catch {}
      x.status < 300 ? resolve(data) : reject(new Error(data.error || "HTTP " + x.status));
    };
    x.onerror = () => reject(new Error("Network error"));
    x.send(body);
  });
}

function single(file, onProgress, challenge) {
  const hdrs = { "content-type": file.type, "x-file-name": encodeURIComponent(file.name) };
  if (challenge) hdrs["x-challenge"] = encodeURIComponent(challenge);
  return xhrPut("/api/upload", file, authHeaders(hdrs), onProgress);
}

async function multipart(file, onProgress, onStatus, challenge) {
  const { key, uploadId } = await api("/api/mpu/create", {
    method: "POST",
    body: { name: file.name, type: file.type, size: file.size, challenge },
  });
  const count = Math.ceil(file.size / PART_SIZE);
  const parts = new Array(count);
  const loaded = new Array(count).fill(0); // bytes sent per part, for progress
  const report = () => onProgress(loaded.reduce((a, b) => a + b, 0));
  let next = 0;
  let failed = false;

  async function sendPart(i) {
    const chunk = file.slice(i * PART_SIZE, (i + 1) * PART_SIZE);
    const url = "/api/mpu/part?" + new URLSearchParams({ key, uploadId, partNumber: i + 1 });
    for (let tries = 1; ; tries++) {
      try {
        const part = await xhrPut(url, chunk, authHeaders(), (n) => {
          loaded[i] = n;
          report();
        });
        loaded[i] = chunk.size;
        report();
        parts[i] = { partNumber: part.partNumber, etag: part.etag };
        return;
      } catch (e) {
        loaded[i] = 0;
        if (tries >= 3 || failed) throw e;
        await new Promise((r) => setTimeout(r, 1500 * tries));
      }
    }
  }

  // PARALLEL_PARTS workers pull part numbers until all are sent
  async function worker() {
    while (!failed && next < count) {
      const i = next++;
      try {
        await sendPart(i);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.min(PARALLEL_PARTS, count) }, worker));
    onStatus("finishing");
    return await api("/api/mpu/complete", { method: "POST", body: { key, uploadId, parts } });
  } catch (err) {
    api("/api/mpu/abort", { method: "POST", body: { key, uploadId } }).catch(() => {});
    throw err;
  }
}

// Gallery preview; best effort, the upload counts even if this fails
async function sendThumbnail(id, file) {
  const blob = await makeThumbnail(file);
  if (!blob) return;
  await xhrPut(`/api/photos/${id}/thumb`, blob, authHeaders({ "content-type": "image/jpeg" })).catch(
    () => {},
  );
}

/**
 * Upload one file as the current guest.
 * @param {File} file
 * @param {(loadedBytes:number)=>void} onProgress
 * @param {(status:string)=>void} onStatus
 * @param {string|null} challenge  challenge id the guest picked, or null
 * @returns {Promise<string>} photo id
 */
export async function uploadFile(file, onProgress, onStatus, challenge = null) {
  if (!file.type.startsWith("image/")) throw new Error("Only photos can be uploaded");
  const res =
    file.size <= SINGLE_LIMIT
      ? await single(file, onProgress, challenge)
      : await multipart(file, onProgress, onStatus, challenge);
  onStatus("finishing");
  await sendThumbnail(res.id, file);
  return res.id;
}

export function pct(n, total) {
  return total ? Math.min(100, Math.round((n / total) * 100)) : 0;
}

export function fmtSize(b) {
  return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB";
}
