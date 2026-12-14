import { UploadIcon, GridIcon, TrophyIcon, UserIcon } from "./Icons.jsx";

export const TABS = [
  { id: "upload", label: "Upload", icon: <UploadIcon /> },
  { id: "gallery", label: "Gallery", icon: <GridIcon /> },
  { id: "leaderboard", label: "Leaderboard", icon: <TrophyIcon /> },
  { id: "mine", label: "My photos", icon: <UserIcon /> },
];

export default function TabBar({ tab, onChange, uploading }) {
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={"tab" + (tab === t.id ? " active" : "")}
          onClick={() => onChange(t.id)}
        >
          {t.icon}
          <span>{t.label}</span>
          {t.id === "upload" && uploading > 0 && <i className="badge">{uploading}</i>}
        </button>
      ))}
    </nav>
  );
}
