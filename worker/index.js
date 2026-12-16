// Cloudflare Worker: API for the wedding photo app.
// Files live in R2 (BUCKET); guests, photo records and reactions live in D1 (DB).
// The React UI is built by Vite and served as static assets (see wrangler.toml).
//
// The app is open to anyone with the URL. Routes that act as a guest need header x-guest-id.
// Admin routes need header x-admin-key matching the ADMIN_KEY secret
// (`wrangler secret put ADMIN_KEY`). Without that secret, admin is switched off.
//
//   GET    /api/config                -> { title, emojis, points, challenges }
//   POST   /api/guest                 -> sign in by name { name } -> { id, name, returning }
//                                        (names are unique: an existing name signs in as that guest)
//   GET    /api/guest                 -> current guest { id, name }
//   PUT    /api/guest                 -> rename { name }
//   PUT    /api/upload                -> small file (single request) -> { id }
//   POST   /api/mpu/create            -> start multipart upload (large videos)
//   PUT    /api/mpu/part              -> upload one part
//   POST   /api/mpu/complete          -> finish multipart upload -> { id }
//   POST   /api/mpu/abort             -> cancel multipart upload
//   PUT    /api/photos/:id/thumb      -> small preview image for the gallery (owner only)
//   GET    /api/photos?mine=1&cursor= -> gallery page
//   POST   /api/photos/:id/react      -> toggle a reaction { emoji }
//   DELETE /api/photos/:id            -> delete own photo
//   GET    /api/challenges/done       -> { done: [challenge ids this guest has uploaded for] }
//   GET    /api/leaderboard           -> ranked guests
//   GET    /api/media/:id[?thumb=1]   -> the file itself (supports video seeking)
//
//   Admin (x-admin-key):
//   GET    /api/admin/check           -> { ok: true } if the key is right
//   GET    /api/admin/guests          -> all guests with photo/video counts
//   PUT    /api/admin/guests/:id      -> rename { name }
//   DELETE /api/admin/guests/:id      -> delete guest + all their photos and reactions
//   POST   /api/admin/reset-points    -> everyone back to 0 points (photos, messages, reactions are kept)
//   POST   /api/admin/reset-reactions -> delete every emoji reaction on every photo
//   DELETE /api/photos/:id            -> admins may delete any photo

const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB per file
const MAX_THUMB_BYTES = 600 * 1024;
const ALLOWED = /^image\//; // photos only
const EMOJIS = ["❤️", "😂"];

// Preset photo challenges guests can pick when uploading (shown on the gallery cards).
// Empty: guests only add their own message (stored as "custom:<text>", same +10 bonus).
// To bring presets back, add { id, emoji, vi, en } entries; never reuse an old id for a different challenge.
const CHALLENGES = [];
const CHALLENGE_IDS = new Set(CHALLENGES.map((c) => c.id));
const PAGE_SIZE = 30;

// Leaderboard points
// A photo earns points only when tagged with a challenge (photo: 0, challenge: +10).
const POINTS = { photo: 0, video: 20, reaction: 2, challenge: 10 };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/config") {
      return json({
        title: env.PAGE_TITLE || "Share your photos",
        emojis: EMOJIS,
        points: POINTS,
        challenges: CHALLENGES,
      });
    }

    if (url.pathname.startsWith("/api/")) {
      try {
        await ensureSchema(env);
        return await api(request, env, url, ctx);
      } catch (err) {
        if (err instanceof HttpError)
          return json({ error: err.message }, err.status);
        console.error(err); // visible in `wrangler tail` / dashboard logs, not to visitors
        return json({ error: "Server error, please try again" }, 500);
      }
    }

    // Home page: chat apps (Messenger, Zalo, ...) need full https:// addresses in the link-preview tags
    if (url.pathname === "/" && env.ASSETS) return withFullPreviewUrls(await env.ASSETS.fetch(request), url);

    // Anything else is handled by static assets; this is only reached if no asset matched.
    return new Response("Not found", { status: 404 });
  },
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// "/og-image.jpg" -> "https://<this domain>/og-image.jpg" in the og:/twitter: tags, so it works on any domain
function withFullPreviewUrls(res, url) {
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const absolute = {
    element(el) {
      const v = el.getAttribute("content");
      if (v && v.startsWith("/")) el.setAttribute("content", url.origin + v);
    },
  };
  return new HTMLRewriter()
    .on('meta[property="og:image"], meta[property="og:url"], meta[name="twitter:image"]', absolute)
    .transform(res);
}

// ---------- database ----------

let schemaReady = null;
function ensureSchema(env) {
  schemaReady ??= env.DB.batch(
    [
      `CREATE TABLE IF NOT EXISTS guests (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY,
        guest_id TEXT NOT NULL,
        key TEXT NOT NULL,
        thumb_key TEXT,
        kind TEXT NOT NULL,
        type TEXT NOT NULL,
        size INTEGER NOT NULL,
        original_name TEXT,
        created_at INTEGER NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS photos_created ON photos (created_at DESC, id DESC)`,
      `CREATE INDEX IF NOT EXISTS photos_guest ON photos (guest_id)`,
      `CREATE TABLE IF NOT EXISTS reactions (
        photo_id TEXT NOT NULL,
        guest_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (photo_id, guest_id, emoji))`,
      // Small key/value store; "points_reset_at" = time of the last points reset (ms)
      `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
    ].map((sql) => env.DB.prepare(sql)),
  )
    .then(() =>
      // Added later: which challenge a photo was uploaded for. Fails harmlessly if it exists.
      env.DB.prepare("ALTER TABLE photos ADD COLUMN challenge TEXT").run().catch(() => {}),
    )
    .then(() =>
      // Added later: normalized name, so each name belongs to one guest. Fails harmlessly if it exists.
      env.DB.prepare("ALTER TABLE guests ADD COLUMN name_key TEXT").run().catch(() => {}),
    )
    .then(async () => {
      // Fill name_key for guests created before it existed
      const { results } = await env.DB.prepare(
        "SELECT id, name FROM guests WHERE name_key IS NULL",
      ).all();
      const stmts = results.map((g) =>
        env.DB.prepare("UPDATE guests SET name_key = ? WHERE id = ?").bind(nameKey(g.name), g.id),
      );
      for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
      await env.DB.prepare(
        "CREATE INDEX IF NOT EXISTS guests_name_key ON guests (name_key)",
      ).run();
    })
    .catch((e) => {
      schemaReady = null;
      throw e;
    });
  return schemaReady;
}

async function currentGuest(request, env) {
  const id = request.headers.get("x-guest-id");
  if (!id) return null;
  return env.DB.prepare("SELECT id, name FROM guests WHERE id = ?")
    .bind(id)
    .first();
}

async function requireGuest(request, env) {
  const g = await currentGuest(request, env);
  if (!g) throw new HttpError(401, "Please enter your name again");
  return g;
}

function cleanName(name) {
  const n = String(name || "")
    .normalize("NFC") // phones may send Vietnamese accents in either form
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 40);
  if (!n) throw new HttpError(400, "Please enter your name");
  return n;
}

// Names are unique ignoring upper/lower case, so typing the same name again signs in as that guest.
function nameKey(name) {
  return String(name).normalize("NFC").toLocaleLowerCase();
}

// The guest with this name (the oldest, if the same name was used twice before names were unique)
function guestByName(env, name) {
  return env.DB.prepare(
    "SELECT id, name FROM guests WHERE name_key = ? ORDER BY created_at LIMIT 1",
  )
    .bind(nameKey(name))
    .first();
}

// For renames: refuse a name another guest already has
async function assertNameFree(env, name, id) {
  const other = await env.DB.prepare(
    "SELECT id FROM guests WHERE name_key = ? AND id <> ? LIMIT 1",
  )
    .bind(nameKey(name), id)
    .first();
  if (other) throw new HttpError(409, "That name is already taken");
}

async function setGuestName(env, guest, name) {
  guest.name = cleanName(name);
  await assertNameFree(env, guest.name, guest.id);
  await env.DB.prepare("UPDATE guests SET name = ?, name_key = ? WHERE id = ?")
    .bind(guest.name, nameKey(guest.name), guest.id)
    .run();
  return guest;
}

async function recordPhoto(env, guest, obj) {
  const type = obj.httpMetadata?.contentType || "";
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO photos (id, guest_id, key, kind, type, size, original_name, challenge, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      guest.id,
      obj.key,
      type.startsWith("video/") ? "video" : "photo",
      type,
      obj.size,
      obj.customMetadata?.originalName || null,
      cleanChallenge(obj.customMetadata?.challenge),
      Date.now(),
    )
    .run();
  return id;
}

// ---------- routes ----------

async function api(request, env, url, ctx) {
  const p = url.pathname;
  const m = request.method;
  let match;

  // ---- guests ----
  if (p === "/api/guest" && m === "POST") {
    const { name } = await request.json();
    const clean = cleanName(name);
    // Name already used: sign in as that guest (e.g. on a new phone, or after "Not you?")
    const existing = await guestByName(env, clean);
    if (existing) return json({ ...existing, returning: true });
    const guest = { id: crypto.randomUUID(), name: clean };
    await env.DB.prepare(
      "INSERT INTO guests (id, name, name_key, created_at) VALUES (?, ?, ?, ?)",
    )
      .bind(guest.id, guest.name, nameKey(guest.name), Date.now())
      .run();
    return json({ ...guest, returning: false });
  }

  if (p === "/api/guest" && m === "GET") {
    return json(await requireGuest(request, env));
  }

  if (p === "/api/guest" && m === "PUT") {
    const guest = await requireGuest(request, env);
    const { name } = await request.json();
    return json(await setGuestName(env, guest, name));
  }

  // ---- challenges this guest has completed ----
  if (p === "/api/challenges/done" && m === "GET") {
    const guest = await requireGuest(request, env);
    const { results } = await env.DB.prepare(
      "SELECT DISTINCT challenge FROM photos WHERE guest_id = ? AND challenge IS NOT NULL",
    )
      .bind(guest.id)
      .all();
    return json({ done: results.map((r) => r.challenge).filter((id) => CHALLENGE_IDS.has(id)) });
  }

  // ---- single upload (smaller files) ----
  if (p === "/api/upload" && m === "PUT") {
    const guest = await requireGuest(request, env);
    const { name, type, size, challenge } = fileMeta(request);
    const check = validate(type, size);
    if (check) return json({ error: check }, 400);

    const obj = await env.BUCKET.put(makeKey(name, guest.name), request.body, {
      httpMetadata: { contentType: type },
      customMetadata: metadata(name, guest, challenge),
    });
    const id = await recordPhoto(env, guest, obj);
    return json({ ok: true, id });
  }

  // ---- multipart upload (large videos) ----
  if (p === "/api/mpu/create" && m === "POST") {
    const guest = await requireGuest(request, env);
    const { name, type, size, challenge } = await request.json();
    const check = validate(type, size);
    if (check) return json({ error: check }, 400);

    const mpu = await env.BUCKET.createMultipartUpload(
      makeKey(name, guest.name),
      {
        httpMetadata: { contentType: type },
        customMetadata: metadata(name, guest, cleanChallenge(challenge)),
      },
    );
    return json({ key: mpu.key, uploadId: mpu.uploadId });
  }

  if (p === "/api/mpu/part" && m === "PUT") {
    const key = url.searchParams.get("key");
    const uploadId = url.searchParams.get("uploadId");
    const partNumber = parseInt(url.searchParams.get("partNumber"), 10);
    if (
      !ownKey(key) ||
      !uploadId ||
      !(partNumber >= 1 && partNumber <= 10000)
    ) {
      return json({ error: "Bad request" }, 400);
    }
    const mpu = env.BUCKET.resumeMultipartUpload(key, uploadId);
    const part = await mpu.uploadPart(partNumber, request.body);
    return json(part); // { partNumber, etag }
  }

  if (p === "/api/mpu/complete" && m === "POST") {
    const guest = await requireGuest(request, env);
    const { key, uploadId, parts } = await request.json();
    if (!ownKey(key) || !uploadId || !Array.isArray(parts))
      return json({ error: "Bad request" }, 400);
    const obj = await env.BUCKET.resumeMultipartUpload(key, uploadId).complete(
      parts,
    );
    const id = await recordPhoto(env, guest, obj);
    return json({ ok: true, id });
  }

  if (p === "/api/mpu/abort" && m === "POST") {
    const { key, uploadId } = await request.json();
    if (!ownKey(key) || !uploadId) return json({ error: "Bad request" }, 400);
    await env.BUCKET.resumeMultipartUpload(key, uploadId).abort();
    return json({ ok: true });
  }

  // ---- gallery ----
  if (p === "/api/photos" && m === "GET") {
    const guest = await currentGuest(request, env);
    const admin = isAdmin(request, env);
    const mine = url.searchParams.get("mine") === "1";
    if (mine && !guest)
      throw new HttpError(401, "Please enter your name again");

    // cursor = "<created_at>_<id>" of the last item on the previous page
    const [cAt, cId] = (url.searchParams.get("cursor") || "").split("_");
    const since = await pointsResetAt(env);
    const { results } = await env.DB.prepare(
      `SELECT p.id, p.guest_id, p.kind, p.thumb_key, p.challenge, p.created_at, g.name,
         (SELECT COUNT(*) FROM reactions r WHERE r.photo_id = p.id AND r.guest_id = p.guest_id) AS self_reactions,
         (SELECT COUNT(*) FROM reactions r WHERE r.photo_id = p.id AND r.guest_id <> p.guest_id
            AND r.created_at <= ?5) AS old_reactions
       FROM photos p JOIN guests g ON g.id = p.guest_id
       WHERE (?1 IS NULL OR p.guest_id = ?1)
         AND (?2 IS NULL OR p.created_at < ?2 OR (p.created_at = ?2 AND p.id < ?3))
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ?4`,
    )
      .bind(
        mine ? guest.id : null,
        cAt ? Number(cAt) : null,
        cId || "",
        PAGE_SIZE + 1,
        since,
      )
      .all();

    const page = results.slice(0, PAGE_SIZE);
    const reactions = await reactionsFor(
      env,
      page.map((r) => r.id),
      guest?.id,
    );
    const last = page[page.length - 1];

    return json({
      photos: page.map((r) => ({
        id: r.id,
        kind: r.kind,
        name: r.name,
        createdAt: r.created_at,
        hasThumb: !!r.thumb_key,
        challenge: r.challenge,
        // Points = upload points + challenge bonus + reactions from others (same rule as the leaderboard);
        // a photo from before the last points reset keeps only reactions given after it
        basePoints:
          r.created_at > since
            ? (r.kind === "video" ? POINTS.video : POINTS.photo) + (r.challenge ? POINTS.challenge : 0)
            : 0,
        selfReactions: r.self_reactions,
        oldReactions: r.old_reactions,
        mine: !!guest && r.guest_id === guest.id, // guest ids are never sent to other guests
        canDelete: admin || (!!guest && r.guest_id === guest.id),
        reactions: reactions[r.id] || {},
      })),
      cursor:
        results.length > PAGE_SIZE ? `${last.created_at}_${last.id}` : null,
    });
  }

  if ((match = p.match(/^\/api\/photos\/([\w-]+)\/thumb$/)) && m === "PUT") {
    const guest = await requireGuest(request, env);
    const photo = await ownPhoto(env, match[1], guest);
    const size = parseInt(request.headers.get("content-length") || "0", 10);
    if (
      request.headers.get("content-type") !== "image/jpeg" ||
      !size ||
      size > MAX_THUMB_BYTES
    ) {
      return json({ error: "Bad thumbnail" }, 400);
    }
    const thumbKey = `thumbs/${photo.id}.jpg`;
    await env.BUCKET.put(thumbKey, request.body, {
      httpMetadata: { contentType: "image/jpeg" },
    });
    await env.DB.prepare("UPDATE photos SET thumb_key = ? WHERE id = ?")
      .bind(thumbKey, photo.id)
      .run();
    return json({ ok: true });
  }

  if ((match = p.match(/^\/api\/photos\/([\w-]+)\/react$/)) && m === "POST") {
    const guest = await requireGuest(request, env);
    const { emoji } = await request.json();
    if (!EMOJIS.includes(emoji)) return json({ error: "Bad reaction" }, 400);
    const exists = await env.DB.prepare("SELECT 1 FROM photos WHERE id = ?")
      .bind(match[1])
      .first();
    if (!exists) return json({ error: "Photo not found" }, 404);

    const del = await env.DB.prepare(
      "DELETE FROM reactions WHERE photo_id = ? AND guest_id = ? AND emoji = ?",
    )
      .bind(match[1], guest.id, emoji)
      .run();
    if (!del.meta.changes) {
      await env.DB.prepare(
        "INSERT OR IGNORE INTO reactions (photo_id, guest_id, emoji, created_at) VALUES (?, ?, ?, ?)",
      )
        .bind(match[1], guest.id, emoji, Date.now())
        .run();
    }
    const r = await reactionsFor(env, [match[1]], guest.id);
    return json({ reactions: r[match[1]] || {} });
  }

  if ((match = p.match(/^\/api\/photos\/([\w-]+)$/)) && m === "DELETE") {
    let photo;
    if (isAdmin(request, env)) {
      photo = await env.DB.prepare(
        "SELECT id, key, thumb_key FROM photos WHERE id = ?",
      )
        .bind(match[1])
        .first();
      if (!photo) throw new HttpError(404, "Photo not found");
    } else {
      photo = await ownPhoto(env, match[1], await requireGuest(request, env));
    }
    await deletePhotos(env, [photo], url.origin);
    return json({ ok: true });
  }

  // ---- admin ----
  if (p.startsWith("/api/admin/")) {
    if (!isAdmin(request, env)) throw new HttpError(403, "Wrong admin key");

    if (p === "/api/admin/check" && m === "GET") return json({ ok: true });

    if (p === "/api/admin/reset-points" && m === "POST") {
      const at = Date.now();
      await env.DB.prepare(
        "INSERT INTO settings (key, value) VALUES ('points_reset_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      )
        .bind(String(at))
        .run();
      return json({ ok: true, resetAt: at });
    }

    if (p === "/api/admin/reset-reactions" && m === "POST") {
      const { meta } = await env.DB.prepare("DELETE FROM reactions").run();
      return json({ ok: true, deleted: meta?.changes ?? 0 });
    }

    if (p === "/api/admin/guests" && m === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT g.id, g.name, g.created_at,
           (SELECT COUNT(*) FROM photos p WHERE p.guest_id = g.id AND p.kind = 'photo') AS photos,
           (SELECT COUNT(*) FROM photos p WHERE p.guest_id = g.id AND p.kind = 'video') AS videos
         FROM guests g ORDER BY g.created_at DESC`,
      ).all();
      return json({
        guests: results.map((r) => ({
          id: r.id,
          name: r.name,
          createdAt: r.created_at,
          photos: r.photos,
          videos: r.videos,
        })),
      });
    }

    if ((match = p.match(/^\/api\/admin\/guests\/([\w-]+)$/))) {
      const g = await env.DB.prepare("SELECT id, name FROM guests WHERE id = ?")
        .bind(match[1])
        .first();
      if (!g) throw new HttpError(404, "Guest not found");

      if (m === "PUT") {
        const { name } = await request.json();
        return json(await setGuestName(env, g, name));
      }

      if (m === "DELETE") {
        const { results: photos } = await env.DB.prepare(
          "SELECT id, key, thumb_key FROM photos WHERE guest_id = ?",
        )
          .bind(g.id)
          .all();
        await deletePhotos(env, photos, url.origin);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM reactions WHERE guest_id = ?").bind(g.id),
          env.DB.prepare("DELETE FROM guests WHERE id = ?").bind(g.id),
        ]);
        return json({ ok: true, deletedPhotos: photos.length });
      }
    }
  }

  // ---- leaderboard ----
  if (p === "/api/leaderboard" && m === "GET") {
    const guest = await currentGuest(request, env);
    // Only what happened since the last points reset counts
    const since = await pointsResetAt(env);
    const { results } = await env.DB.prepare(
      `SELECT g.id, g.name,
         (SELECT COUNT(*) FROM photos p WHERE p.guest_id = g.id AND p.kind = 'photo' AND p.created_at > ?1) AS photos,
         (SELECT COUNT(*) FROM photos p WHERE p.guest_id = g.id AND p.kind = 'video' AND p.created_at > ?1) AS videos,
         (SELECT COUNT(*) FROM photos p WHERE p.guest_id = g.id AND p.challenge IS NOT NULL AND p.created_at > ?1) AS challenges,
         (SELECT COUNT(*) FROM reactions r JOIN photos p ON p.id = r.photo_id
            WHERE p.guest_id = g.id AND r.guest_id <> g.id AND r.created_at > ?1) AS reactions
       FROM guests g`,
    )
      .bind(since)
      .all();

    const rows = results
      .map((r) => ({
        name: r.name,
        me: !!guest && r.id === guest.id,
        photos: r.photos,
        videos: r.videos,
        reactions: r.reactions,
        points:
          r.photos * POINTS.photo +
          r.videos * POINTS.video +
          r.challenges * POINTS.challenge +
          r.reactions * POINTS.reaction,
      }))
      .filter((r) => r.points > 0)
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
      .slice(0, 100);
    return json({ rows, points: POINTS });
  }

  // ---- media ----
  if (
    (match = p.match(/^\/api\/media\/([\w-]+)$/)) &&
    (m === "GET" || m === "HEAD")
  ) {
    // Files never change once uploaded, so whole-file requests are kept in Cloudflare's edge cache
    // (skips the database and storage). Video seeking (Range) and downloads go straight to storage.
    // Note: the Cache API only works on a custom domain; on *.workers.dev it quietly does nothing.
    const askThumb = url.searchParams.get("thumb") === "1";
    const [fullKey, thumbKey] = mediaCacheKeys(url.origin, match[1]);
    const cacheKey = askThumb ? thumbKey : fullKey;
    const cacheable =
      m === "GET" &&
      !request.headers.has("range") &&
      url.searchParams.get("download") !== "1";
    if (cacheable) {
      const hit = await caches.default.match(cacheKey).catch(() => null);
      if (hit) return hit;
    }

    const photo = await env.DB.prepare(
      "SELECT key, thumb_key FROM photos WHERE id = ?",
    )
      .bind(match[1])
      .first();
    if (!photo) return json({ error: "Not found" }, 404);
    // Thumbnail asked for but not uploaded yet: send the original, but don't let anyone cache it
    // as the thumbnail, or the small preview would never replace it.
    const fallback = askThumb && !photo.thumb_key;
    const res = await serveObject(
      request,
      env,
      askThumb && !fallback ? photo.thumb_key : photo.key,
      url,
    );
    if (fallback) {
      res.headers.set("cache-control", "no-store");
    } else if (cacheable && res.status === 200) {
      ctx.waitUntil(caches.default.put(cacheKey, res.clone()).catch(() => {}));
    }
    return res;
  }

  return json({ error: "Not found" }, 404);
}

// ---------- helpers ----------

// Admin = header x-admin-key matches the ADMIN_KEY secret. No secret -> nobody is admin.
// Compared in constant time so the key can't be guessed by timing responses.
function isAdmin(request, env) {
  if (!env.ADMIN_KEY) return false;
  const enc = new TextEncoder();
  const given = enc.encode(request.headers.get("x-admin-key") || "");
  const want = enc.encode(env.ADMIN_KEY);
  if (given.byteLength !== want.byteLength) return false;
  return crypto.subtle.timingSafeEqual(given, want);
}

// Removes files from R2 and rows from D1 (with their reactions), and drops them from the edge cache
async function deletePhotos(env, photos, origin) {
  await Promise.all(
    photos.flatMap((ph) =>
      mediaCacheKeys(origin, ph.id).map((k) => caches.default.delete(k).catch(() => {})),
    ),
  );
  const keys = photos.flatMap((ph) => [ph.key, ph.thumb_key]).filter(Boolean);
  for (let i = 0; i < keys.length; i += 1000)
    await env.BUCKET.delete(keys.slice(i, i + 1000));
  const stmts = photos.flatMap((ph) => [
    env.DB.prepare("DELETE FROM reactions WHERE photo_id = ?").bind(ph.id),
    env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(ph.id),
  ]);
  for (let i = 0; i < stmts.length; i += 100)
    await env.DB.batch(stmts.slice(i, i + 100));
}

// Multipart calls may only touch objects this app created
function ownKey(key) {
  return (
    typeof key === "string" && key.startsWith("uploads/") && !key.includes("..")
  );
}

async function ownPhoto(env, id, guest) {
  const photo = await env.DB.prepare(
    "SELECT id, guest_id, key, thumb_key FROM photos WHERE id = ?",
  )
    .bind(id)
    .first();
  if (!photo) throw new HttpError(404, "Photo not found");
  if (photo.guest_id !== guest.id)
    throw new HttpError(403, "You can only change your own photos");
  return photo;
}

// { [photoId]: { [emoji]: { count, mine } } }
// Points only count photos and reactions made after the last admin reset (0 = never reset).
// Nothing is deleted by a reset: photos, messages and reactions stay, they just stop earning points.
async function pointsResetAt(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'points_reset_at'").first();
  return row ? Number(row.value) || 0 : 0;
}

async function reactionsFor(env, ids, guestId) {
  const out = {};
  if (!ids.length) return out;
  const marks = ids.map(() => "?").join(",");
  const { results } = await env.DB.prepare(
    `SELECT photo_id, emoji, COUNT(*) AS count, SUM(guest_id = ?) AS mine
     FROM reactions WHERE photo_id IN (${marks}) GROUP BY photo_id, emoji`,
  )
    .bind(guestId || "", ...ids)
    .all();
  for (const r of results) {
    (out[r.photo_id] ??= {})[r.emoji] = { count: r.count, mine: !!r.mine };
  }
  return out;
}

// Edge-cache keys for a photo: [full file, thumbnail]
function mediaCacheKeys(origin, id) {
  return [`${origin}/api/media/${id}`, `${origin}/api/media/${id}?thumb=1`];
}

async function serveObject(request, env, key, url) {
  const obj = await env.BUCKET.get(key, {
    range: request.headers,
    onlyIf: request.headers,
  });
  if (!obj) return json({ error: "Not found" }, 404);

  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set("etag", obj.httpEtag);
  h.set("accept-ranges", "bytes");
  // public: lets the edge cache store it (media URLs need no login anyway)
  h.set("cache-control", "public, max-age=31536000, immutable");
  if (url.searchParams.get("download") === "1") {
    const name = obj.customMetadata?.originalName || key.split("/").pop();
    h.set(
      "content-disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    );
  }

  if (!("body" in obj)) return new Response(null, { status: 304, headers: h });

  if (request.headers.has("range") && obj.range) {
    let { offset, length, suffix } = obj.range;
    if (suffix !== undefined) {
      offset = obj.size - suffix;
      length = suffix;
    }
    offset ??= 0;
    length ??= obj.size - offset;
    h.set(
      "content-range",
      `bytes ${offset}-${offset + length - 1}/${obj.size}`,
    );
    h.set("content-length", String(length));
    return new Response(request.method === "HEAD" ? null : obj.body, {
      status: 206,
      headers: h,
    });
  }
  h.set("content-length", String(obj.size));
  return new Response(request.method === "HEAD" ? null : obj.body, {
    headers: h,
  });
}

// Saved with the file in R2 (also how the challenge reaches recordPhoto for multipart uploads)
function metadata(name, guest, challenge) {
  const m = { originalName: name, uploader: guest.name };
  if (challenge) m.challenge = encodeURIComponent(challenge);
  return m;
}

// A guest's own challenge is stored as "custom:<their text>" and earns the same bonus.
const CUSTOM_PREFIX = "custom:";
const CUSTOM_MAX = 80;

// Known id or "custom:<text>"; unknown / empty -> null (photo without a challenge)
function cleanChallenge(id) {
  if (typeof id !== "string") return null;
  try {
    id = decodeURIComponent(id); // header and R2 metadata carry it URI-encoded (custom text may be non-ASCII)
  } catch {}
  if (CHALLENGE_IDS.has(id)) return id;
  if (id.startsWith(CUSTOM_PREFIX)) {
    const text = id.slice(CUSTOM_PREFIX.length).replace(/\s+/g, " ").trim().slice(0, CUSTOM_MAX);
    return text ? CUSTOM_PREFIX + text : null;
  }
  return null;
}

function fileMeta(request) {
  return {
    name: decodeURIComponent(request.headers.get("x-file-name") || "file"),
    type: request.headers.get("content-type") || "",
    size: parseInt(request.headers.get("content-length") || "0", 10),
    challenge: cleanChallenge(request.headers.get("x-challenge")),
  };
}

function validate(type, size) {
  if (!ALLOWED.test(type || "")) return "Only photos are allowed";
  if (size > MAX_FILE_BYTES) return "File is too large (max 2 GB)";
  return null;
}

// "Nguyễn Văn Đức" -> "Nguyen-Van-Duc" (safe for file names, keeps it readable)
function slug(text, max) {
  return (text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, max);
}

// uploads/<Name>/<Name>_<YYYY-MM-DD_HHMMSS>_<id>_<original name>
function makeKey(name, uploader) {
  const who = slug(uploader, 40) || "No-name";
  const d = new Date().toISOString(); // UTC, e.g. 2026-12-20T15:30:12.345Z
  const stamp = d.slice(0, 10) + "_" + d.slice(11, 19).replace(/:/g, "");
  const file = slug(name, 80) || "file";
  return `uploads/${who}/${who}_${stamp}_${crypto.randomUUID().slice(0, 4)}_${file}`;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}
