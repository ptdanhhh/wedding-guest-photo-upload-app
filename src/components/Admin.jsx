import { useCallback, useEffect, useState } from "react";
import { api, getAdminKey, setAdminKey } from "../lib/api.js";
import Gallery from "./Gallery.jsx";
import { useT } from "../lib/i18n.js";


// /admin: log in with the ADMIN_KEY secret, then manage guests and delete any photo.
export default function Admin() {
  const [ok, setOk] = useState(null); // null = checking
  const [error, setError] = useState(null);
  const { t } = useT();
  const [config, setConfig] = useState({ emojis: [], challenges: [], points: null });
  const [tab, setTab] = useState("guests"); // guests | photos | config

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => c && setConfig(c))
      .catch(() => {});
  }, []);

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
    check();
  }, [check]);

  useEffect(() => {
    document.title = t("admin");
  });

  if (ok === null) return <main><p className="empty">{t("checking")}</p></main>;
  if (!ok) return <Login error={error} onKey={(k) => (setAdminKey(k), check())} />;

  return (
    <main className="admin">
      <div className="admin-head">
        <h1>{t("admin")}</h1>
        <button className="link" onClick={() => (setAdminKey(null), setOk(false), setError(null))}>
          {t("logOut")}
        </button>
      </div>
      {/* Two tabs; both stay loaded so switching back keeps your place */}
      <div className="admin-tabs" role="tablist">
        {[
          ["guests", t("guests")],
          ["photos", t("allPhotos")],
          ["config", t("configTab")],
        ].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={"admin-tab" + (tab === id ? " on" : "")}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <section hidden={tab !== "guests"}>
        <Guests />
      </section>
      <section hidden={tab !== "photos"}>
        <p className="points-note center">{t("adminDeleteHint")}</p>
        <Gallery
          active={tab === "photos"}
          emojis={config.emojis}
          challenges={config.challenges}
          points={config.points}
          reactable={false}
          reload={0}
          emptyText={t("noPhotos")}
        />
      </section>
      <section hidden={tab !== "config"}>
        <Config />
      </section>
    </main>
  );
}

function Login({ error, onKey }) {
  const [key, setKey] = useState("");
  const { t } = useT();
  return (
    <main className="welcome">
      <h1>{t("admin")}</h1>
      <form
        autoComplete="off"
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (key.trim()) onKey(key.trim());
        }}
      >
        {error && <p className="banner">{t.err(error)}</p>}
        <label className="name" htmlFor="admin-key">{t("adminKey")}</label>
        <input
          id="admin-key"
          name="admin-access-code"
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          data-bwignore
          data-form-type="other"
        />
        <button className="btn primary wide" type="submit">{t("logIn")}</button>
      </form>
    </main>
  );
}

function Guests() {
  const [guests, setGuests] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null); // guest id being changed
  const { t, lang } = useT();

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
    const name = prompt(t("newNameFor", { name: g.name }), g.name);
    if (!name || name.trim() === g.name) return;
    setBusy(g.id);
    try {
      await api(`/api/admin/guests/${g.id}`, { method: "PUT", body: { name } });
      load();
    } catch (e) {
      alert(t.err(e.message));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (g) => {
    const n = g.photos + g.videos;
    if (!confirm(n ? t("deleteGuestPhotosConfirm", { name: g.name, n }) : t("deleteGuestConfirm", { name: g.name }))) return;
    setBusy(g.id);
    try {
      await api(`/api/admin/guests/${g.id}`, { method: "DELETE" });
      setGuests((list) => list.filter((x) => x.id !== g.id));
    } catch (e) {
      alert(t.err(e.message));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="gallery-head">
        <h2>{t("guests")} {guests && `(${guests.length})`}</h2>
        <button className="link" onClick={load}>{t("refresh")}</button>
      </div>
      {error && <p className="banner">{t.err(error)}</p>}
      {guests?.length === 0 && <p className="empty">{t("noGuests")}</p>}
      <ol className="board">
        {guests?.map((g) => (
          <li key={g.id}>
            <span className="who">
              <b>{g.name}</b>
              <small>
                {t("guestStats", {
                  photos: g.photos,
                  videos: g.videos,
                  date: new Date(g.createdAt).toLocaleString(lang === "vi" ? "vi-VN" : "en-US"),
                })}
              </small>
            </span>
            <span className="admin-actions">
              <button className="link" onClick={() => rename(g)} disabled={busy === g.id}>{t("rename")}</button>
              <button className="link danger-dark" onClick={() => remove(g)} disabled={busy === g.id}>
                {busy === g.id ? "…" : t("delete")}
              </button>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Settings that affect everyone: reset points, reset reactions. Each asks first. */
function Config() {
  return (
    <>
      <ResetButton
        url="/api/admin/reset-points"
        label="resetPoints"
        confirmText="resetPointsConfirm"
        doneText="resetPointsDone"
      />
      <ResetButton
        url="/api/admin/reset-reactions"
        label="resetReactions"
        confirmText="resetReactionsConfirm"
        doneText="resetReactionsDone"
      />
    </>
  );
}

/** A red button that shows a warning, then calls the admin action and says when it's done. */
function ResetButton({ url, label, confirmText, doneText }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const { t } = useT();

  const reset = async () => {
    if (!confirm(t(confirmText))) return;
    setBusy(true);
    setDone(false);
    try {
      await api(url, { method: "POST" });
      setDone(true);
    } catch (e) {
      alert(t.err(e.message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-reset">
      <button className="btn wide danger-btn" onClick={reset} disabled={busy}>
        {busy ? t("resetting") : t(label)}
      </button>
      {done && <p className="points-note">{t(doneText)}</p>}
    </div>
  );
}
