// A big button that wraps a hidden <input type="file">.
// canOpen(): return false to stop the camera / picker from opening. disabled: dimmed and won't open.
export default function PickButton({ icon, label, accept, capture, multiple, primary, row, disabled, canOpen, onFiles }) {
  const cls = ["btn", primary && "primary", row && "row", disabled && "disabled"].filter(Boolean).join(" ");
  return (
    <label
      className={cls}
      aria-disabled={disabled || undefined}
      onClick={(e) => {
        if (disabled || (canOpen && !canOpen())) e.preventDefault();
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
