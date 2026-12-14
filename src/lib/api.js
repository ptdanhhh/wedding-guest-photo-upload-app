// Talking to the Worker: adds the guest id to every request.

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

// ---- admin key (only on the device where you logged in at /admin) ----
const ADMIN_KEY = "adminKey";

export function getAdminKey() {
  try {
    return localStorage.getItem(ADMIN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAdminKey(key) {
  try {
    if (key) localStorage.setItem(ADMIN_KEY, key);
    else localStorage.removeItem(ADMIN_KEY);
  } catch {}
}

// The admin key is only sent from the /admin page. On the guest pages an admin's
// device behaves like any other guest: Delete only shows on their own photos.
function onAdminPage() {
  return location.pathname.replace(/\/+$/, "") === "/admin";
}

export function authHeaders(extra = {}) {
  const h = { "x-guest-id": guestId(), ...extra };
  const admin = onAdminPage() && getAdminKey();
  if (admin) h["x-admin-key"] = admin;
  return h;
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

// URL for <img>/<video>
export function mediaUrl(id, { thumb = false, download = false } = {}) {
  const q = new URLSearchParams();
  if (thumb) q.set("thumb", "1");
  if (download) q.set("download", "1");
  const qs = q.toString();
  return qs ? `/api/media/${id}?${qs}` : `/api/media/${id}`;
}
