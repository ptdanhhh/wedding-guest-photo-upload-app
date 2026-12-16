# R2 Photo & Video Uploader

A React + Vite app served by one Cloudflare Worker. People open the URL and can:
- **Take photo** (opens the rear camera on phones)
- **Record video**
- **Upload photos/videos** from their gallery (multiple at once)

Each file goes straight into your R2 bucket under `uploads/YYYY-MM-DD/...`. The original filename and the uploader's name (optional field) are saved as R2 custom metadata.

- Files under 90 MB: one request.
- Larger files (long phone videos): sent in 20 MB multipart chunks, with automatic retry per chunk. Max 2 GB per file.
- Only `image/*` and `video/*` files are accepted.

## Deploy (about 5 minutes)

```bash
pnpm install
pnpm wrangler login
pnpm wrangler r2 bucket create my-uploads   # skip if you already have a bucket
```

Edit `wrangler.toml`:
- `bucket_name` → your bucket name
- `PAGE_TITLE` → the heading shown on the page

```bash
pnpm run deploy        # vite build && wrangler deploy
```

You'll get a URL like `https://wedding-photo-upload-app.<your-subdomain>.workers.dev`.

### Custom domain (optional)
Cloudflare dashboard → Workers & Pages → wedding-photo-upload-app → Settings → Domains & Routes → Add → Custom domain (e.g. `upload.yourdomain.com`).

## Access

The app is open to anyone who has the URL: guests just open the domain (or scan a QR code of it).

## Admin

Set an admin key once (pick a long random value and keep it private):

```bash
pnpm wrangler secret put ADMIN_KEY
```

Then open `https://<your-domain>/admin` and log in with that key. There you can:
- rename or delete guests (deleting a guest also deletes all their photos and reactions)
- open any photo and delete it

The key is remembered on that device until you tap **Log out**. Without an `ADMIN_KEY` secret, admin is switched off.
To test locally, put `ADMIN_KEY=yourkey` in a `.dev.vars` file.

## Changing the texts

Every word shown in the app (Upload, Gallery, Leaderboard, My photos, welcome screen, viewer, admin) is in
**`src/content.js`**, grouped by page, with the Vietnamese (`vi`) and English (`en`) text side by side.
Edit the text between the quotes, keep the key names and any `{words in braces}`, then `pnpm run deploy`.

## Getting the files out

- Dashboard: R2 → your bucket → `uploads/`
- Or download everything with rclone / `aws s3 sync` using an R2 API token.

## Local development

```bash
pnpm dev                 # Vite dev server with hot reload; the Worker + a simulated R2 bucket run locally
```

## Project layout

```
index.html                  Vite entry
src/                        React app
  App.jsx                   welcome screen + tabs (Upload, Gallery, Leaderboard, My photos)
  components/               Welcome, TabBar, UploadPage, Gallery, Viewer, Reactions, Leaderboard, ...
  hooks/useUploadQueue.js   upload queue (3 at a time, retry)
  hooks/usePhotos.js        gallery data, reactions, delete
  lib/api.js                API calls, guest identity
  lib/upload.js             single + multipart upload (XHR for progress)
  lib/thumbnail.js          small gallery previews (originals stay full size)
  styles.css
worker/index.js             Cloudflare Worker: /api/* routes -> R2 (files) + D1 (guests, photos, reactions)
vite.config.js              React + @cloudflare/vite-plugin
wrangler.toml               Worker, static assets, R2 + D1 bindings, PAGE_TITLE
```

Database tables are created automatically on first use. Points: photo 10, video 20,
each reaction received from someone else 2 (change `POINTS` in `worker/index.js`).

The Worker handles `/api/*`; everything else is served from the built React app (`dist/client`). The page heading comes from `PAGE_TITLE` via `GET /api/config`.

Note: camera capture only works over HTTPS (or localhost), which workers.dev already gives you.
