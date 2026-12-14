import { fmtSize } from "../lib/upload.js";

function statusText(item) {
  switch (item.state) {
    case "waiting":
      return "Waiting…";
    case "uploading":
      return `Uploading… ${item.progress}%`;
    case "finishing":
      return "Finishing…";
    case "done":
      return "Uploaded ✓";
    case "error":
      return `Failed: ${item.error}`;
    default:
      return "";
  }
}

export default function UploadRow({ item, onRetry }) {
  const statusCls = "status" + (item.state === "done" ? " ok" : item.state === "error" ? " err" : "");
  return (
    <li>
      {item.isImage ? (
        <img className="thumb" src={item.thumbUrl} alt="" />
      ) : (
        <video className="thumb" src={item.thumbUrl} muted playsInline />
      )}
      <div className="info">
        <div className="fname">
          {item.name} · {fmtSize(item.size)}
        </div>
        <div className="bar">
          <i style={{ width: item.progress + "%" }} />
        </div>
        <div className={statusCls}>
          {statusText(item)}
          {item.state === "error" && (
            <button className="retry" onClick={() => onRetry(item.id)}>
              Retry
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
