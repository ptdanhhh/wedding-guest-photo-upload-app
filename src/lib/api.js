// Talking to the Worker: adds the upload key and the guest id to every request.

// Upload key from the link (?k=...). Remembered on this device so it still
// works if the guest reopens the page without the ?k= part.
export const UPLOAD_KEY = (() => {
  const fromUrl = new URLSearchParams(location.search).get("k");
  try {
    if (fromUrl) localStorage.setItem("uploadKey", fromUrl);
    return fromUrl || localStorage.getItem("uploadKey") || "";
  } catch {
    return fromUrl || "";
  }
})();

export function forgetKey() {
  try {
    localStorage.removeItem("uploadKey");
  } catch {}
}

// ---- guest identity (this device) ----
const GUEST_KEY = "guest";

export function loadGuest() {
  try {
    const g = JSON.parse(localStorage.getItem(GUEST_KEY) || "null");
    return g?.id && g?.name ? g : null;
  } catch {
    return null;
  }
}

export function saveGuest(guest) {
  try {
    if (guest) localStorage.setItem(GUEST_KEY, JSON.stringify(guest));
    else localStorage.removeItem(GUEST_KEY);
  } catch {}
}

export function guestId() {
  return loadGuest()?.id || "";
}

export function authHeaders(extra = {}) {
  return { "x-upload-key": UPLOAD_KEY, "x-guest-id": guestId(), ...extra };
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const r = await fetch(path, {
    method,
    headers: authHeaders(body !== undefined ? { "content-type": "application/json" } : {}),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, data.error || "HTTP " + r.status);
  return data;
}

// URL for <img>/<video>: those can't send headers, so the key goes in the query string
export function mediaUrl(id, { thumb = false, download = false } = {}) {
  const q = new URLSearchParams({ k: UPLOAD_KEY });
  if (thumb) q.set("thumb", "1");
  if (download) q.set("download", "1");
  return `/api/media/${id}?${q}`;
}
