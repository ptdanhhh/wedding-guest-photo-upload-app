import { useState } from "react";
import { usePhotos } from "../hooks/usePhotos.js";
import { mediaUrl } from "../lib/api.js";
import Viewer from "./Viewer.jsx";
import { PlayIcon, UserIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

// Gallery of photo cards, 2 per row. mine=true -> "My photos" tab.
// reactable=false (admin page): the reaction pill only shows counts.
export default function Gallery({
  mine = false,
  active = true,
  emojis,
  challenges = [],
  points,
  reload,
  emptyText,
  reactable = true,
}) {
  const { photos, loading, error, hasMore, refresh, loadMore, react, remove } = usePhotos({
    mine,
    reload,
    active,
  });
  // Track the open photo by id, so new uploads arriving in the list don't shift it
  const [openId, setOpenId] = useState(null);
  const { t } = useT();
  const challengeById = Object.fromEntries(challenges.map((c) => [c.id, c]));
  const openIndex = photos.findIndex((p) => p.id === openId);

  return (
    <>
      <div className="gallery-head">
        <span>
          {t(mine ? "myPhotosCount" : "photosCount", { n: photos.length + (hasMore ? "+" : "") })}
        </span>
        <button className="link" onClick={refresh} disabled={loading}>
          {loading ? t("loading") : t("refresh")}
        </button>
      </div>

      {error && <p className="banner">{t.err(error)}</p>}
      {!loading && !error && photos.length === 0 && <p className="empty">{emptyText}</p>}

      <div className="cards">
        {photos.map((p) => (
          <PhotoCard
            key={p.id}
            photo={p}
            emojis={emojis}
            challenge={challengeFor(p.challenge, challengeById)}
            reactionPoints={points?.reaction ?? 2}
            reactable={reactable}
            onOpen={() => setOpenId(p.id)}
            onReact={(e) => react(p.id, e)}
          />
        ))}
      </div>

      {hasMore && (
        <button className="btn wide more" onClick={loadMore} disabled={loading}>
          {loading ? t("loading") : t("showMore")}
        </button>
      )}

      {openIndex >= 0 && (
        <Viewer
          photos={photos}
          index={openIndex}
          emojis={emojis}
          onIndex={(i) => setOpenId(photos[i]?.id ?? null)}
          onClose={() => setOpenId(null)}
          onReact={react}
          onDelete={remove}
        />
      )}
    </>
  );
}

// Points this photo earned: upload points + reactions from other guests (as on the leaderboard).
// The owner's own reactions don't count; when you are the owner, "mine" tells us which are yours.
// Reactions from before the last points reset (oldReactions) don't count either.
function photoPoints(p, reactionPoints) {
  const all = Object.values(p.reactions);
  const total = all.reduce((n, r) => n + r.count, 0);
  const self = p.mine ? all.filter((r) => r.mine).length : p.selfReactions || 0;
  return (p.basePoints || 0) + Math.max(0, total - self - (p.oldReactions || 0)) * reactionPoints;
}

// Preset challenge by id, or a guest's own one stored as "custom:<text>"
function challengeFor(id, byId) {
  if (id?.startsWith("custom:")) return { en: id.slice(7) }; // the message alone, no icon
  return byId[id];
}

function PhotoCard({ photo: p, emojis, challenge, reactionPoints, reactable, onOpen, onReact }) {
  const { t, lang } = useT();
  return (
    <article className="pcard">
      <button className="pcard-media" onClick={onOpen} aria-label={t("photoBy", { name: p.name })}>
        {p.hasThumb || p.kind === "photo" ? (
          <img src={mediaUrl(p.id, { thumb: p.hasThumb })} alt="" loading="lazy" />
        ) : (
          <div className="tile-blank" />
        )}
        {p.kind === "video" && (
          <span className="tile-play">
            <PlayIcon />
          </span>
        )}
        <span className="pcard-points" aria-label={t("pointsBadge", { n: photoPoints(p, reactionPoints) })}>
          ⭐ {photoPoints(p, reactionPoints)}
        </span>
      </button>
      <div className="pcard-body">
        {challenge && (
          <p className="pcard-challenge">
            {challenge.emoji && challenge.emoji + " "}
            {challenge[lang] || challenge.en}
          </p>
        )}
        <div className="pcard-foot">
          <span className="pcard-who">
            <UserIcon />
            <span>{p.name}</span>
          </span>
          <span className="pcard-reacts">
            {emojis.map((e) => {
              const r = p.reactions[e] || { count: 0, mine: false };
              return reactable ? (
                <button key={e} className={"pcard-react" + (r.mine ? " on" : "")} onClick={onReact.bind(null, e)}>
                  {e} <b>{r.count}</b>
                </button>
              ) : (
                <span key={e} className="pcard-react">
                  {e} <b>{r.count}</b>
                </span>
              );
            })}
          </span>
        </div>
      </div>
    </article>
  );
}
