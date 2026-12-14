import PickButton from "./PickButton.jsx";
import UploadRow from "./UploadRow.jsx";
import { CameraIcon, GalleryIcon } from "./Icons.jsx";

export default function UploadPage({ guest, points, queue, onRename }) {
  const { items, addFiles, retry, busy } = queue;
  const done = items.filter((it) => it.state === "done").length;

  return (
    <>
      <p className="sub">
        Hi <b>{guest.name}</b>!{" "}
        <button className="link" onClick={onRename}>
          Not you?
        </button>
      </p>

      <div className="card">
        <div className="btns">
          <PickButton
            primary
            icon={<CameraIcon />}
            label="Take photo"
            accept="image/*"
            capture="environment"
            onFiles={addFiles}
          />
          <PickButton
            icon={<GalleryIcon />}
            label="Upload photos"
            accept="image/*"
            multiple
            onFiles={addFiles}
          />
        </div>
        {points && (
          <p className="points-note">
            +{points.photo} points per photo · +{points.reaction} for every reaction you get
          </p>
        )}
      </div>

      {items.length > 0 && (
        <p className="queue-note">
          {done} of {items.length} uploaded
          {busy && " · you can keep browsing, uploads continue in the background"}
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
