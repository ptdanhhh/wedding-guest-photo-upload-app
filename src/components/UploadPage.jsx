import { useState } from "react";
import PickButton from "./PickButton.jsx";
import UploadRow from "./UploadRow.jsx";
import { CameraIcon, GalleryIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

export default function UploadPage({ guest, points, challenges = [], queue }) {
  const { items, addFiles, retry, busy } = queue;
  const done = items.filter((it) => it.state === "done").length;
  const { t, lang } = useT();
  const [challenge, setChallenge] = useState(null); // preset id, "custom", or null; applies to the next photos picked
  const [customText, setCustomText] = useState("");
  const custom = customText.trim();
  // Tapping the chosen card again closes it (and hides the photo buttons)
  const pick = (id) => setChallenge((cur) => (cur === id ? null : id));
  const add = (files) =>
    addFiles(files, challenge === "custom" ? (custom ? "custom:" + custom : null) : challenge);

  return (
    <>
      <p className="sub">
        {/* No sign-out: once signed in, a phone stays this guest */}
        {t("hi")} <b>{guest.name}</b>!
      </p>

      <div className="card">
        <div className="challenge-pick first">
          <p className="label">{t("challengeQ")}</p>
          {/* Vertical list of challenge cards; the chosen one applies to the next photos picked */}
          <div className="ch-list" role="radiogroup" aria-label={t("challengeQ")}>
            <ChallengeCard
              emoji="📷"
              title={challenge === "custom" && custom ? custom : t("customChallenge")}
              reward={points?.challenge}
              on={challenge === "custom"}
              onPick={() => pick("custom")}
            />
            {challenge === "custom" && (
              <input
                type="text"
                className="ch-custom"
                value={customText}
                maxLength={80}
                placeholder={t("customPlaceholder")}
                aria-label={t("customPlaceholder")}
                autoFocus
                onChange={(e) => setCustomText(e.target.value)}
              />
            )}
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
        {/* Camera and upload buttons appear once the guest opens "Add a message" */}
        {challenge && (
          <div className="btns after-msg">
            <PickButton
              primary
              icon={<CameraIcon />}
              label={t("takePhoto")}
              accept="image/*"
              capture="environment"
              onFiles={add}
            />
            <PickButton
              icon={<GalleryIcon />}
              label={t("uploadPhotos")}
              accept="image/*"
              multiple
              onFiles={add}
            />
          </div>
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

      <ul className="uploads">
        {items.map((item) => (
          <UploadRow key={item.id} item={item} onRetry={retry} />
        ))}
      </ul>
    </>
  );
}

/** One row in the challenge list: emoji tile, title, points badge, check when chosen. */
function ChallengeCard({ emoji, title, reward, on, onPick }) {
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
