import { fmtSize } from "../lib/upload.js";
import { useT } from "../lib/i18n.js";

function statusText(item, t) {
  switch (item.state) {
    case "waiting":
      return t("waiting");
    case "uploading":
      return t("uploading", { p: item.progress });
    case "finishing":
      return t("finishing");
    case "done":
      return t("uploaded");
    case "error":
      return t("failed", { error: t.err(item.error) });
    default:
      return "";
  }
}

export default function UploadRow({ item, onRetry }) {
  const { t } = useT();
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
          {statusText(item, t)}
          {item.state === "error" && (
            <button className="retry" onClick={() => onRetry(item.id)}>
              {t("retry")}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
