import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function Leaderboard({ reload }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api("/api/leaderboard")
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e.message));
  }, []);

  // load now, after uploads/reactions, and every 20 s while open
  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load, reload]);

  if (error) return <p className="banner">{error}</p>;
  if (!data) return <p className="empty">Loading…</p>;

  const { rows, points } = data;
  return (
    <>
      <p className="points-note center">
        Photo +{points.photo} · Each reaction you get +{points.reaction}
      </p>
      {rows.length === 0 && <p className="empty">No points yet. Be the first to upload!</p>}
      <ol className="board">
        {rows.map((r, i) => (
          <li key={i} className={r.me ? "me" : ""}>
            <span className="rank">{MEDALS[i] || i + 1}</span>
            <span className="who">
              <b>
                {r.name}
                {r.me && " (you)"}
              </b>
              <small>
                {r.photos + r.videos} photos · {r.reactions} reactions
              </small>
            </span>
            <span className="pts">{r.points}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
