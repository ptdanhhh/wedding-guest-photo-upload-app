import { useT } from "../lib/i18n.js";

// Small button in the top corner: switches between Tiếng Việt and English.
export default function LangSwitch() {
  const { t, lang, setLang } = useT();
  return (
    <button className="lang-switch" onClick={() => setLang(lang === "vi" ? "en" : "vi")}>
      {lang === "vi" ? "🇬🇧" : "🇻🇳"} {t("switchTo")}
    </button>
  );
}
