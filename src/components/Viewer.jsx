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
      {/* Photo at its own shape inside a fixed invisible area; close and arrows stay at that area's edges */}
      <div className="viewer-media">
        <div className="viewer-frame">
          {photo.kind === "video" ? (
            <video key={photo.id} src={mediaUrl(photo.id)} controls playsInline autoPlay />
          ) : (
            <ViewerImage
              key={photo.id}
              photo={photo}
              message={photo.challenge?.startsWith("custom:") ? photo.challenge.slice(7) : null}
              alt={t("photoBy", { name: photo.name })}
            />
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
 * Shows the photo at its own shape, as big as fits: the small gallery preview (already on the phone)
 * appears at once, scaled up, and the full photo fades in on top when it has downloaded.
 * The guest's message, if any, sits on the photo near the bottom.
 */
function ViewerImage({ photo, message, alt }) {
  const [ready, setReady] = useState(false);
  const [ar, setAr] = useState(null); // width / height, from whichever image loads first
  const full = mediaUrl(photo.id);
  const size = (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (w && h) setAr((cur) => cur ?? w / h);
  };
  return (
    <div className={"viewer-pic" + (ar ? " sized" : "")} style={{ "--ar": ar ?? 3 / 4 }}>
      {photo.hasThumb ? (
        <>
          <img src={mediaUrl(photo.id, { thumb: true })} alt={alt} onLoad={size} />
          <img
            src={full}
            alt=""
            aria-hidden="true"
            className={"viewer-full" + (ready ? " ready" : "")}
            onLoad={(e) => {
              size(e);
              setReady(true);
            }}
          />
        </>
      ) : (
        <img src={full} alt={alt} onLoad={size} />
      )}
      {message && <p className="viewer-msg">{message}</p>}
    </div>
  );
}
