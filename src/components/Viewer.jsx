import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../lib/api.js";
import Reactions from "./Reactions.jsx";
import { ChevronLeft, ChevronRight, CloseIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

function timeAgo(ms, t, lang) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return t("justNow");
  if (s < 3600) return t("minAgo", { n: Math.floor(s / 60) });
  if (s < 86400) return t("hoursAgo", { n: Math.floor(s / 3600) });
  return new Date(ms).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-US");
}

// Full-screen viewer: swipe / arrow keys to move, react, download, delete (own, or any as admin).
export default function Viewer({ photos, index, emojis, onIndex, onClose, onReact, onDelete }) {
  const photo = photos[index];
  const touch = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const { t, lang } = useT();

  const prev = () => index > 0 && onIndex(index - 1);
  const next = () => index < photos.length - 1 && onIndex(index + 1);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  });

  if (!photo) return null;

  const del = async () => {
    if (!confirm(t("deleteConfirm"))) return;
    setDeleting(true);
    const neighbour = index < photos.length - 1 ? index + 1 : index - 1;
    try {
      if (neighbour >= 0) onIndex(neighbour);
      await onDelete(photo.id);
      if (neighbour < 0) onClose();
    } catch (e) {
      onIndex(index);
      alert(t.err(e.message));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="viewer"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (dx > 50) prev();
        if (dx < -50) next();
      }}
    >
      <div className="viewer-top">
        <span>
          <b>{photo.name}</b> · {timeAgo(photo.createdAt, t, lang)}
        </span>
        <button className="icon-btn" onClick={onClose} aria-label={t("close")}>
          <CloseIcon />
        </button>
      </div>

      <div className="viewer-media">
        {photo.kind === "video" ? (
          <video key={photo.id} src={mediaUrl(photo.id)} controls playsInline autoPlay />
        ) : (
          <img key={photo.id} src={mediaUrl(photo.id)} alt={t("photoBy", { name: photo.name })} />
        )}
        {index > 0 && (
          <button className="nav prev" onClick={prev} aria-label={t("previous")}>
            <ChevronLeft />
          </button>
        )}
        {index < photos.length - 1 && (
          <button className="nav next" onClick={next} aria-label={t("next")}>
            <ChevronRight />
          </button>
        )}
      </div>

      <div className="viewer-bottom">
        <Reactions emojis={emojis} reactions={photo.reactions} onReact={(e) => onReact(photo.id, e)} />
        <div className="viewer-actions">
          <a className="link light" href={mediaUrl(photo.id, { download: true })}>
            {t("download")}
          </a>
          {photo.canDelete && (
            <button className="link danger" onClick={del} disabled={deleting}>
              {deleting ? t("deleting") : t("delete")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
