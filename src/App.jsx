import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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

// Last config from the server, kept on the phone so challenges and emojis show instantly next visit
const CONFIG_KEY = "config-v1";
function savedConfig() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY)) || {};
  } catch {
    return {};
  }
}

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
  const [config, setConfig] = useState(() => ({
    title: DEFAULT_TITLE,
    emojis: DEFAULT_EMOJIS,
    points: null,
    challenges: [],
    ...savedConfig(),
  }));
  const [guest, setGuest] = useState(loadGuest);
  const [tab, setTabState] = useState(tabFromHash);
  const [version, setVersion] = useState(0); // bumped after uploads -> refetch lists

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const queue = useUploadQueue(bump);
  const { t } = useT();
  // The built-in default title is translated; a custom PAGE_TITLE is shown as-is.
  const title = config.title === DEFAULT_TITLE ? t("title") : config.title;
  const uploading = queue.items.filter((it) => it.state !== "done" && it.state !== "error").length;

  // Tabs stay mounted once opened (hidden when not shown), so lists and loaded pages survive
  // switching. Each tab also keeps its own scroll position.
  const [opened, setOpened] = useState(() => new Set([tab]));
  const scrollByTab = useRef({});
  const setTab = (t) => {
    scrollByTab.current[tab] = window.scrollY;
    setOpened((s) => (s.has(t) ? s : new Set(s).add(t)));
    setTabState(t);
    history.replaceState(null, "", location.pathname + location.search + "#" + t);
  };
  useLayoutEffect(() => {
    window.scrollTo(0, scrollByTab.current[tab] || 0);
  }, [tab]);

  // Config
  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!cfg) return;
        setConfig((c) => ({ ...c, ...cfg }));
        try {
          localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
        } catch {
          // storage full or blocked: just skip saving
        }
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

        {opened.has("upload") && (
          <section hidden={tab !== "upload"}>
            <UploadPage
              guest={guest}
              points={config.points}
              challenges={config.challenges}
              queue={queue}
              onRename={signOut}
            />
          </section>
        )}
        {opened.has("gallery") && (
          <section hidden={tab !== "gallery"}>
            <Gallery
              active={tab === "gallery"}
              emojis={config.emojis}
              challenges={config.challenges}
              points={config.points}
              reload={version}
              emptyText={t("galleryEmpty")}
            />
          </section>
        )}
        {opened.has("leaderboard") && (
          <section hidden={tab !== "leaderboard"}>
            <Leaderboard active={tab === "leaderboard"} reload={version} />
          </section>
        )}
        {opened.has("mine") && (
          <section hidden={tab !== "mine"}>
            <Gallery
              mine
              active={tab === "mine"}
              emojis={config.emojis}
              challenges={config.challenges}
              points={config.points}
              reload={version}
              emptyText={t("mineEmpty")}
            />
          </section>
        )}
      </main>
      <TabBar tab={tab} onChange={setTab} uploading={uploading} />
    </>
  );
}
