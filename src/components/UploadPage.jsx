import { useState } from "react";
import PickButton from "./PickButton.jsx";
import UploadRow from "./UploadRow.jsx";
import { CameraIcon, GalleryIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

export default function UploadPage({ guest, points, challenges = [], queue, onRename }) {
  const { items, addFiles, retry, busy } = queue;
  const done = items.filter((it) => it.state === "done").length;
  const { t, lang } = useT();
  const [challenge, setChallenge] = useState(null); // applies to the next photos picked
  const add = (files) => addFiles(files, challenge);

  return (
    <>
      <p className="sub">
        {t("hi")} <b>{guest.name}</b>!{" "}
        <button className="link" onClick={onRename}>
          {t("notYou")}
        </button>
      </p>

      <div className="card">
        <div className="btns">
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
        {challenges.length > 0 && (
          <div className="challenge-pick">
            <p className="label">{t("challengeQ")}</p>
            {/* Vertical list of challenge cards; the chosen one applies to the next photos picked */}
            <div className="ch-list" role="radiogroup" aria-label={t("challengeQ")}>
              <ChallengeCard emoji="📷" title={t("noChallenge")} on={!challenge} onPick={() => setChallenge(null)} />
              {challenges.map((c) => (
                <ChallengeCard
                  key={c.id}
                  emoji={c.emoji}
                  title={c[lang] || c.en}
                  reward={points?.challenge}
                  on={challenge === c.id}
                  onPick={() => setChallenge(c.id)}
                />
              ))}
            </div>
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
