// A big button that wraps a hidden <input type="file">.
// canOpen(): return false to stop the camera / picker from opening.
export default function PickButton({ icon, label, accept, capture, multiple, primary, row, canOpen, onFiles }) {
  const cls = ["btn", primary && "primary", row && "row"].filter(Boolean).join(" ");
  return (
    <label
      className={cls}
      onClick={(e) => {
        if (canOpen && !canOpen()) e.preventDefault();
      }}
    >
      {icon}
      {label}
      <input
        type="file"
        accept={accept}
        capture={capture}
        multiple={multiple}
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}
