import { useState } from "react";
import { useT } from "../lib/i18n.js";

// First screen: guest enters their name; this device remembers it. Entering a name used before
// signs in as that guest again.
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
      <form className="card" onSubmit={submit} autoComplete="off">
        <label className="name" htmlFor="who">
          {t("yourNameQ")}
        </label>
        <input
          id="who"
          type="text"
          placeholder={t("yourName")}
          maxLength={40}
          autoFocus
          name="guest-display-label"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          data-bwignore
          data-form-type="other"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
        {error ? <p className="hint">{t.err(error)}</p> : <p className="name-hint">{t("sameNameHint")}</p>}
        <button className="btn primary wide" type="submit" disabled={busy}>
          {busy ? t("oneMoment") : t("letsGo")}
        </button>
      </form>
    </main>
  );
}
