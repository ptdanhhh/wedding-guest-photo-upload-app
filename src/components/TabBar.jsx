import { UploadIcon, GridIcon, TrophyIcon, UserIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

export const TABS = [
  { id: "upload", label: "tabUpload", icon: <UploadIcon /> },
  { id: "gallery", label: "tabGallery", icon: <GridIcon /> },
  { id: "leaderboard", label: "tabLeaderboard", icon: <TrophyIcon /> },
  { id: "mine", label: "tabMine", icon: <UserIcon /> },
];

export default function TabBar({ tab, onChange, uploading }) {
  const { t } = useT();
  return (
    <nav className="tabbar">
      {TABS.map((tb) => (
        <button
          key={tb.id}
          className={"tab" + (tab === tb.id ? " active" : "")}
          onClick={() => onChange(tb.id)}
        >
          {tb.icon}
          <span>{t(tb.label)}</span>
          {tb.id === "upload" && uploading > 0 && <i className="badge">{uploading}</i>}
        </button>
      ))}
    </nav>
  );
}
