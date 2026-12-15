import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../lib/api.js";
import Reactions from "./Reactions.jsx";
import { ChevronLeft, ChevronRight, CloseIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

// Full-screen viewer: swipe / arrow keys to move, react, delete (own, or any as admin).
export default function Viewer({ photos, index, emojis, onIndex, onClose, onReact, onDelete }) {
  const photo = photos[index];
  const touch = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const { t } = useT();

  const prev = () => index > 0 && onIndex(index - 1);
  const next = () => index < photos.length - 1 && onIndex(index + 1);

  // Start loading the next and previous photos so swiping to them is instant
  useEffect(() => {
    for (const p of [photos[index + 1], photos[index - 1]]) {
      if (p && p.kind === "photo") new Image().src = mediaUrl(p.id);
    }
  }, [photos, index]);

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
      {/* Photo in a rounded frame; close and arrows sit on top of it */}
      <div className="viewer-media">
        <div className="viewer-frame">
          {photo.kind === "video" ? (
            <video key={photo.id} src={mediaUrl(photo.id)} controls playsInline autoPlay />
          ) : (
            <ViewerImage key={photo.id} photo={photo} alt={t("photoBy", { name: photo.name })} />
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
          <button className="viewer-close" onClick={onClose} aria-label={t("close")}>
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className="viewer-bottom">
        <p className="viewer-caption">
          <span>
            {index + 1} / {photos.length}
          </span>
          <span>{t("byName", { name: photo.name })}</span>
        </p>
        <Reactions emojis={emojis} reactions={photo.reactions} onReact={(e) => onReact(photo.id, e)} />
        {photo.canDelete && (
          <div className="viewer-actions">
            <button className="link danger" onClick={del} disabled={deleting}>
              {deleting ? t("deleting") : t("delete")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Shows the small gallery preview at once (already loaded on the phone), stretched to full size,
 * and fades the full photo in on top when it has downloaded.
 */
function ViewerImage({ photo, alt }) {
  const [ratio, setRatio] = useState(null); // width / height, from the preview
  const [ready, setReady] = useState(false);
  const full = mediaUrl(photo.id);
  if (!photo.hasThumb) return <img src={full} alt={alt} />;
  return (
    <>
      <img
        src={mediaUrl(photo.id, { thumb: true })}
        alt={alt}
        onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        style={ratio ? { width: `min(100cqw, calc(100cqh * ${ratio}))`, height: "auto" } : undefined}
      />
      <img
        src={full}
        alt=""
        aria-hidden="true"
        className={"viewer-full" + (ready ? " ready" : "")}
        onLoad={() => setReady(true)}
      />
    </>
  );
}
