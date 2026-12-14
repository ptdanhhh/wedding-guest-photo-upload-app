import { useCallback, useEffect, useState } from "react";
import { api, loadGuest, saveGuest, ApiError } from "./lib/api.js";
import { useUploadQueue } from "./hooks/useUploadQueue.js";
import Welcome from "./components/Welcome.jsx";
import TabBar, { TABS } from "./components/TabBar.jsx";
import UploadPage from "./components/UploadPage.jsx";
import Gallery from "./components/Gallery.jsx";
import Leaderboard from "./components/Leaderboard.jsx";
import Admin from "./components/Admin.jsx";
import LangSwitch from "./components/LangSwitch.jsx";
import { useT, IS_ADMIN_PAGE } from "./lib/i18n.js";

const DEFAULT_TITLE = "Share your photos";
const DEFAULT_EMOJIS = ["❤️", "😂"]; // shown until /api/config answers; keep in sync with worker EMOJIS

function tabFromHash() {
  const t = location.hash.slice(1);
  return TABS.some((x) => x.id === t) ? t : "upload";
}

export default function App() {
  if (IS_ADMIN_PAGE) return <Admin />; // always English, no language switch
  return (
    <>
      <LangSwitch />
      <GuestApp />
    </>
  );
}

function GuestApp() {
  const [config, setConfig] = useState({ title: DEFAULT_TITLE, emojis: DEFAULT_EMOJIS, points: null, challenges: [] });
  const [guest, setGuest] = useState(loadGuest);
  const [tab, setTabState] = useState(tabFromHash);
  const [version, setVersion] = useState(0); // bumped after uploads -> refetch lists

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const queue = useUploadQueue(bump);
  const { t } = useT();
  // The built-in default title is translated; a custom PAGE_TITLE is shown as-is.
  const title = config.title === DEFAULT_TITLE ? t("title") : config.title;
  const uploading = queue.items.filter((it) => it.state !== "done" && it.state !== "error").length;

  const setTab = (t) => {
    setTabState(t);
    history.replaceState(null, "", location.pathname + location.search + "#" + t);
    window.scrollTo(0, 0);
  };

  // Config
  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg) setConfig((c) => ({ ...c, ...cfg }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = title;
  }, [title]);

  // Make sure the saved guest still exists on the server (keeps the name in sync too)
  useEffect(() => {
    if (!guest) return;
    api("/api/guest")
      .then((g) => {
        if (g.name !== guest.name) {
          saveGuest(g);
          setGuest(g);
        }
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          saveGuest(null);
          setGuest(null);
        }
      });
    // only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const register = async (name) => {
    const g = await api("/api/guest", { method: "POST", body: { name } });
    saveGuest(g);
    setGuest(g);
    setTab("upload");
  };

  const signOut = () => {
    if (uploading && !confirm(t("switchPersonConfirm"))) return;
    saveGuest(null);
    setGuest(null);
  };

  if (!guest) return <Welcome title={title} onDone={register} />;

  return (
    <>
      <main className="with-tabs">
        <h1>{title}</h1>

        {tab === "upload" && (
          <UploadPage
            guest={guest}
            points={config.points}
            challenges={config.challenges}
            queue={queue}
            onRename={signOut}
          />
        )}
        {tab === "gallery" && (
          <Gallery
            emojis={config.emojis}
            challenges={config.challenges}
            points={config.points}
            reload={version}
            emptyText={t("galleryEmpty")}
          />
        )}
        {tab === "leaderboard" && <Leaderboard reload={version} />}
        {tab === "mine" && (
          <Gallery
            mine
            emojis={config.emojis}
            challenges={config.challenges}
            points={config.points}
            reload={version}
            emptyText={t("mineEmpty")}
          />
        )}
      </main>
      <TabBar tab={tab} onChange={setTab} uploading={uploading} />
    </>
  );
}
