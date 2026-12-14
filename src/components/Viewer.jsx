import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../lib/api.js";
import Reactions from "./Reactions.jsx";
import { ChevronLeft, ChevronRight, CloseIcon } from "./Icons.jsx";

function timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(ms).toLocaleDateString();
}

// Full-screen viewer: swipe / arrow keys to move, react, download, delete (own, or any as admin).
export default function Viewer({ photos, index, emojis, onIndex, onClose, onReact, onDelete }) {
  const photo = photos[index];
  const touch = useRef(null);
  const [deleting, setDeleting] = useState(false);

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
    if (!confirm("Delete this from the gallery? This can't be undone.")) return;
    setDeleting(true);
    const neighbour = index < photos.length - 1 ? index + 1 : index - 1;
    try {
      if (neighbour >= 0) onIndex(neighbour);
      await onDelete(photo.id);
      if (neighbour < 0) onClose();
    } catch (e) {
      onIndex(index);
      alert(e.message);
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
          <b>{photo.name}</b> · {timeAgo(photo.createdAt)}
        </span>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      <div className="viewer-media">
        {photo.kind === "video" ? (
          <video key={photo.id} src={mediaUrl(photo.id)} controls playsInline autoPlay />
        ) : (
          <img key={photo.id} src={mediaUrl(photo.id)} alt={`Photo by ${photo.name}`} />
        )}
        {index > 0 && (
          <button className="nav prev" onClick={prev} aria-label="Previous">
            <ChevronLeft />
          </button>
        )}
        {index < photos.length - 1 && (
          <button className="nav next" onClick={next} aria-label="Next">
            <ChevronRight />
          </button>
        )}
      </div>

      <div className="viewer-bottom">
        <Reactions emojis={emojis} reactions={photo.reactions} onReact={(e) => onReact(photo.id, e)} />
        <div className="viewer-actions">
          <a className="link light" href={mediaUrl(photo.id, { download: true })}>
            Download
          </a>
          {photo.canDelete && (
            <button className="link danger" onClick={del} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
