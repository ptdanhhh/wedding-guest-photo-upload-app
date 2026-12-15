import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { useT } from "../lib/i18n.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function Leaderboard({ reload, active = true }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { t } = useT();

  const load = useCallback(() => {
    api("/api/leaderboard")
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e.message));
  }, []);

  // While shown: load now (the last result stays on screen meanwhile), after uploads, and every 20 s
  useEffect(() => {
    if (!active) return;
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load, reload, active]);

  if (error) return <p className="banner">{t.err(error)}</p>;
  if (!data) return <p className="empty">{t("loading")}</p>;

  const { rows, points } = data;
  return (
    <>
      <p className="points-note center">
        {t("boardNote", points)}
      </p>
      {rows.length === 0 && <p className="empty">{t("boardEmpty")}</p>}
      <ol className="board">
        {rows.map((r, i) => (
          <li key={i} className={r.me ? "me" : ""}>
            <span className="rank">{MEDALS[i] || i + 1}</span>
            <span className="who">
              <b>
                {r.name}
                {r.me && t("you")}
              </b>
              <small>
                {t("boardStats", { photos: r.photos + r.videos, reactions: r.reactions })}
              </small>
            </span>
            <span className="pts">{r.points}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
