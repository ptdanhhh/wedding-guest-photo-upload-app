import { useState } from "react";

// First screen: guest enters their name once; this device remembers it.
export default function Welcome({ title, onDone }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter your name");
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
      <p className="sub">Share your photos, see everyone else's, and climb the leaderboard!</p>
      <form className="card" onSubmit={submit}>
        <label className="name" htmlFor="who">
          What's your name?
        </label>
        <input
          id="who"
          type="text"
          placeholder="e.g. Minh"
          maxLength={40}
          autoFocus
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
        {error && <p className="hint">{error}</p>}
        <button className="btn primary wide" type="submit" disabled={busy}>
          {busy ? "One moment…" : "Let's go"}
        </button>
      </form>
    </main>
  );
}
