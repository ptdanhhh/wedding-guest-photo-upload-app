import { useState } from "react";
import { usePhotos } from "../hooks/usePhotos.js";
import { mediaUrl } from "../lib/api.js";
import Viewer from "./Viewer.jsx";
import { totalReactions } from "./Reactions.jsx";
import { PlayIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

// Grid of photos/videos. mine=true -> "My photos" tab.
// reactable=false (admin page): tiles show the reaction total instead of buttons.
export default function Gallery({ mine = false, emojis, reload, emptyText, reactable = true }) {
  const { photos, loading, error, hasMore, refresh, loadMore, react, remove } = usePhotos({
    mine,
    reload,
  });
  // Track the open photo by id, so new uploads arriving in the list don't shift it
  const [openId, setOpenId] = useState(null);
  const { t } = useT();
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

      <div className="grid">
        {photos.map((p) => {
          const n = totalReactions(p.reactions);
          return (
            <div key={p.id} className="tile">
              <button className="tile-open" onClick={() => setOpenId(p.id)} aria-label={t("photoBy", { name: p.name })}>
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
              </button>
              {reactable ? (
                <div className="tile-reacts">
                  {emojis.map((e) => {
                    const r = p.reactions[e] || { count: 0, mine: false };
                    return (
                      <button key={e} className={"tile-react" + (r.mine ? " on" : "")} onClick={() => react(p.id, e)}>
                        {e}
                        {r.count > 0 && <b>{r.count}</b>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                n > 0 && <span className="tile-count">❤️ {n}</span>
              )}
            </div>
          );
        })}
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
