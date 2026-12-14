import PickButton from "./PickButton.jsx";
import UploadRow from "./UploadRow.jsx";
import { CameraIcon, GalleryIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

export default function UploadPage({ guest, points, queue, onRename }) {
  const { items, addFiles, retry, busy } = queue;
  const done = items.filter((it) => it.state === "done").length;
  const { t } = useT();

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
            onFiles={addFiles}
          />
          <PickButton
            icon={<GalleryIcon />}
            label={t("uploadPhotos")}
            accept="image/*"
            multiple
            onFiles={addFiles}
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
