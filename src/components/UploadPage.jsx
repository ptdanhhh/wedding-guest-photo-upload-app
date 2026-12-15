import { useCallback, useEffect, useRef, useState } from "react";
import PickButton from "./PickButton.jsx";
import UploadRow from "./UploadRow.jsx";
import Camera, { liveCameraSupported } from "./Camera.jsx";
import { CameraIcon, CloseIcon, GalleryIcon, SendIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

export default function UploadPage({ guest, points, challenges = [], queue }) {
  const { items, addFiles, retry, busy } = queue;
  const done = items.filter((it) => it.state === "done").length;
  const { t, lang } = useT();
  const [challenge, setChallenge] = useState("custom"); // "custom" (own message) or a preset id; applies to the photos sent
  const [customText, setCustomText] = useState("");
  const custom = customText.trim();
  // The photo taken or picked waits here until the guest taps send, so they can write the message first or after.
  // One photo at a time: to change it, remove it (✕) and take or pick another.
  const [pending, setPending] = useState([]);
  const full = pending.length > 0;
  // Tapping a chosen preset again goes back to the guest's own message
  const pick = (id) => setChallenge((cur) => (cur === id ? "custom" : id));
  const stage = (files) => {
    // Copy now: the picker clears its file list right after this call, before React runs the update
    const picked = Array.from(files).slice(0, 1);
    if (picked.length) setPending(picked);
  };
  // Take photo opens the live camera in the page; where that isn't possible, the phone's own camera (backup)
  const [camera, setCamera] = useState(false);
  const msgBox = useRef(null);
  const closeCamera = useCallback(() => setCamera(false), []);
  const fromCamera = (files) => {
    stage(files);
    msgBox.current?.focus(); // straight on to the message and send
  };
  const unstage = (i) => setPending((cur) => cur.filter((_, j) => j !== i));
  const send = () => {
    if (!pending.length) return;
    addFiles(pending, challenge === "custom" ? (custom ? "custom:" + custom : null) : challenge);
    setPending([]);
    setCustomText("");
  };

  return (
    <>
      <p className="sub">
        {/* No sign-out: once signed in, a phone stays this guest */}
        {t("hi")} <b>{guest.name}</b>!
      </p>

      <div className="card">
        <div className="challenge-pick first">
          {/* "Take a photo" header card (always shown, not a button), then any preset challenges */}
          <div className="ch-list">
            <ChallengeCard
              emoji="📷"
              title={challenge === "custom" && custom ? custom : t("customChallenge")}
              reward={points?.challenge}
              on
            />
            {challenges.map((c) => (
              <ChallengeCard
                key={c.id}
                emoji={c.emoji}
                title={c[lang] || c.en}
                reward={points?.challenge}
                on={challenge === c.id}
                onPick={() => pick(c.id)}
              />
            ))}
          </div>
        </div>
        {/* Camera and upload buttons are always shown; picked photos wait for send */}
        {challenge && (
          <div className="btns after-msg">
            <PickButton
              primary
              icon={<CameraIcon />}
              label={t("takePhoto")}
              accept="image/*"
              capture="environment"
              disabled={full}
              canOpen={() => {
                if (!liveCameraSupported()) return true; // let the phone's camera open
                setCamera(true);
                return false;
              }}
              onFiles={stage}
            />
            <PickButton
              icon={<GalleryIcon />}
              label={t("uploadPhotos")}
              accept="image/*"
              disabled={full}
              onFiles={stage}
            />
          </div>
        )}
        {challenge && pending.length > 0 && (
          <ul className="pending">
            {pending.map((f, i) => (
              <PendingThumb
                key={f.name + f.lastModified + i}
                file={f}
                label={t("removePhoto")}
                onRemove={() => unstage(i)}
              />
            ))}
          </ul>
        )}
        {/* Message box with the send button: write before or after taking the photo, then send */}
        {challenge === "custom" && (
          <form
            className="msg-row"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              type="text"
              ref={msgBox}
              className="ch-custom"
              value={customText}
              maxLength={80}
              placeholder={t("customPlaceholder")}
              aria-label={t("customPlaceholder")}
              onChange={(e) => setCustomText(e.target.value)}
            />
            <button type="submit" className="send-btn" disabled={!pending.length} aria-label={t("send")}>
              <SendIcon />
            </button>
          </form>
        )}
        {points && (
          <p className="points-note">
            {t("pointsNote", points)}
          </p>
        )}
      </div>

      {items.length > 0 && (
        <p className="queue-note">
          {t("uploadedOf", { done, total: items.length })}
          {busy && t("keepBrowsing")}
        </p>
      )}

      {camera && <Camera onFiles={fromCamera} onClose={closeCamera} />}

      <ul className="uploads">
        {items.map((item) => (
          <UploadRow key={item.id} item={item} onRetry={retry} />
        ))}
      </ul>
    </>
  );
}

/** Small preview of a photo waiting to be sent, with a button to take it out. */
function PendingThumb({ file, label, onRemove }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <li className="pending-item">
      {url && <img src={url} alt="" />}
      <button type="button" className="pending-x" onClick={onRemove} aria-label={label}>
        <CloseIcon />
      </button>
    </li>
  );
}

/**
 * One row in the challenge list: emoji tile, title, points badge.
 * Without onPick it is a plain header card (no check); with it, a selectable preset with a check.
 */
function ChallengeCard({ emoji, title, reward, on, onPick }) {
  if (!onPick)
    return (
      <div className={"ch-card static" + (on ? " on" : "")}>
        <span className="ch-emoji" aria-hidden="true">{emoji}</span>
        <span className="ch-title">{title}</span>
        {reward ? <span className="ch-points">⭐ +{reward}</span> : null}
      </div>
    );
  return (
    <button type="button" role="radio" aria-checked={on} className={"ch-card" + (on ? " on" : "")} onClick={onPick}>
      <span className="ch-emoji" aria-hidden="true">{emoji}</span>
      <span className="ch-title">{title}</span>
      {reward ? <span className="ch-points">⭐ +{reward}</span> : null}
      <span className="ch-check" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5 L10 17 L19 7" />
        </svg>
      </span>
    </button>
  );
}
