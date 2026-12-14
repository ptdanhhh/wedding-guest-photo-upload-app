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
        {challenges.length > 0 && (
          <div className="challenge-pick">
            <p className="label">{t("challengeQ")}</p>
            <div className="chips">
              <button className={"chip" + (!challenge ? " on" : "")} onClick={() => setChallenge(null)}>
                {t("noChallenge")}
              </button>
              {challenges.map((c) => (
                <button
                  key={c.id}
                  className={"chip" + (challenge === c.id ? " on" : "")}
                  onClick={() => setChallenge(c.id)}
                >
                  {c.emoji} {c[lang] || c.en}
                </button>
              ))}
            </div>
          </div>
        )}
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
