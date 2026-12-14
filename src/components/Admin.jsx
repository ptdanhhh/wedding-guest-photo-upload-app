import { useCallback, useEffect, useState } from "react";
import { api, getAdminKey, setAdminKey } from "../lib/api.js";
import Gallery from "./Gallery.jsx";

const EMOJIS = ["❤️", "😂", "😍", "🎉"];

// /admin: log in with the ADMIN_KEY secret, then manage guests and delete any photo.
export default function Admin() {
  const [ok, setOk] = useState(null); // null = checking
  const [error, setError] = useState(null);

  const check = useCallback(async () => {
    if (!getAdminKey()) return setOk(false);
    try {
      await api("/api/admin/check");
      setOk(true);
      setError(null);
    } catch (e) {
      setAdminKey(null);
      setOk(false);
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    document.title = "Admin";
    check();
  }, [check]);

  if (ok === null) return <main><p className="empty">Checking…</p></main>;
  if (!ok) return <Login error={error} onKey={(k) => (setAdminKey(k), check())} />;

  return (
    <main className="admin">
      <div className="admin-head">
        <h1>Admin</h1>
        <button className="link" onClick={() => (setAdminKey(null), setOk(false), setError(null))}>
          Log out
        </button>
      </div>
      <Guests />
      <h2>All photos</h2>
      <p className="points-note center">Open a photo and tap Delete to remove it.</p>
      <Gallery emojis={EMOJIS} reload={0} emptyText="No photos yet." />
    </main>
  );
}

function Login({ error, onKey }) {
  const [key, setKey] = useState("");
  return (
    <main className="welcome">
      <h1>Admin</h1>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (key.trim()) onKey(key.trim());
        }}
      >
        {error && <p className="banner">{error}</p>}
        <label className="name" htmlFor="admin-key">Admin key</label>
        <input id="admin-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoFocus />
        <button className="btn primary wide" type="submit">Log in</button>
      </form>
    </main>
  );
}

function Guests() {
  const [guests, setGuests] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null); // guest id being changed

  const load = useCallback(() => {
    api("/api/admin/guests")
      .then((d) => {
        setGuests(d.guests);
        setError(null);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const rename = async (g) => {
    const name = prompt(`New name for ${g.name}:`, g.name);
    if (!name || name.trim() === g.name) return;
    setBusy(g.id);
    try {
      await api(`/api/admin/guests/${g.id}`, { method: "PUT", body: { name } });
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (g) => {
    const n = g.photos + g.videos;
    if (!confirm(`Delete ${g.name}${n ? ` and their ${n} photo${n === 1 ? "" : "s"}` : ""}? This can't be undone.`)) return;
    setBusy(g.id);
    try {
      await api(`/api/admin/guests/${g.id}`, { method: "DELETE" });
      setGuests((list) => list.filter((x) => x.id !== g.id));
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="gallery-head">
        <h2>Guests {guests && `(${guests.length})`}</h2>
        <button className="link" onClick={load}>Refresh</button>
      </div>
      {error && <p className="banner">{error}</p>}
      {guests?.length === 0 && <p className="empty">No guests yet.</p>}
      <ol className="board">
        {guests?.map((g) => (
          <li key={g.id}>
            <span className="who">
              <b>{g.name}</b>
              <small>
                {g.photos} photos · {g.videos} videos · joined {new Date(g.createdAt).toLocaleString()}
              </small>
            </span>
            <span className="admin-actions">
              <button className="link" onClick={() => rename(g)} disabled={busy === g.id}>Rename</button>
              <button className="link danger-dark" onClick={() => remove(g)} disabled={busy === g.id}>
                {busy === g.id ? "…" : "Delete"}
              </button>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
