import { useState } from "react";
import { useT } from "../lib/i18n.js";

// First screen: guest enters their name once; this device remembers it.
export default function Welcome({ title, onDone }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { t } = useT();

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("enterName"));
    setBusy(true);
    setError(null);
    try {
      await onDone(name.trim());
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="welcome">
      <h1>{title}</h1>
      <p className="sub">{t("welcomeSub")}</p>
      <form className="card" onSubmit={submit}>
        <label className="name" htmlFor="who">
          {t("yourNameQ")}
        </label>
        <input
          id="who"
          type="text"
          placeholder={t("yourName")}
          maxLength={40}
          autoFocus
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
        {error && <p className="hint">{t.err(error)}</p>}
        <button className="btn primary wide" type="submit" disabled={busy}>
          {busy ? t("oneMoment") : t("letsGo")}
        </button>
      </form>
    </main>
  );
}
