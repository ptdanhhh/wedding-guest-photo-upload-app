import { useCallback, useEffect, useState } from "react";
import { api, forgetKey, loadGuest, saveGuest, UPLOAD_KEY, ApiError } from "./lib/api.js";
import { useUploadQueue } from "./hooks/useUploadQueue.js";
import Welcome from "./components/Welcome.jsx";
import TabBar, { TABS } from "./components/TabBar.jsx";
import UploadPage from "./components/UploadPage.jsx";
import Gallery from "./components/Gallery.jsx";
import Leaderboard from "./components/Leaderboard.jsx";

const DEFAULT_TITLE = "Share your photos";
const DEFAULT_EMOJIS = ["❤️", "😂", "😍", "🎉"];

function tabFromHash() {
  const t = location.hash.slice(1);
  return TABS.some((x) => x.id === t) ? t : "upload";
}

export default function App() {
  const [config, setConfig] = useState({ title: DEFAULT_TITLE, emojis: DEFAULT_EMOJIS, points: null });
  const [keyOk, setKeyOk] = useState(true); // false = link is missing / has a wrong key
  const [guest, setGuest] = useState(loadGuest);
  const [tab, setTabState] = useState(tabFromHash);
  const [version, setVersion] = useState(0); // bumped after uploads -> refetch lists

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const queue = useUploadQueue(bump);
  const uploading = queue.items.filter((it) => it.state !== "done" && it.state !== "error").length;

  const setTab = (t) => {
    setTabState(t);
    history.replaceState(null, "", location.pathname + location.search + "#" + t);
    window.scrollTo(0, 0);
  };

  // Config + key check
  useEffect(() => {
    fetch("/api/config", { headers: { "x-upload-key": UPLOAD_KEY } })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!cfg) return;
        setConfig((c) => ({ ...c, ...cfg }));
        if (cfg.keyOk === false) {
          setKeyOk(false);
          forgetKey();
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.title = config.title;
  }, [config.title]);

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
        if (e instanceof ApiError && e.status === 401 && e.message !== "Invalid or missing upload key") {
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
    if (uploading && !confirm("Uploads are still running. Switch person anyway?")) return;
    saveGuest(null);
    setGuest(null);
  };

  if (!keyOk) {
    return (
      <main>
        <h1>{config.title}</h1>
        <p className="banner">
          This link is incomplete. Please use the full link or scan the QR code you were given.
        </p>
      </main>
    );
  }

  if (!guest) return <Welcome title={config.title} onDone={register} />;

  return (
    <>
      <main className="with-tabs">
        <h1>{config.title}</h1>

        {tab === "upload" && (
          <UploadPage guest={guest} points={config.points} queue={queue} onRename={signOut} />
        )}
        {tab === "gallery" && (
          <Gallery
            emojis={config.emojis}
            reload={version}
            emptyText="No photos yet. Be the first to share one!"
          />
        )}
        {tab === "leaderboard" && <Leaderboard reload={version} />}
        {tab === "mine" && (
          <Gallery
            mine
            emojis={config.emojis}
            reload={version}
            emptyText="You haven't shared anything yet. Tap Upload to add your first photo!"
          />
        )}
      </main>
      <TabBar tab={tab} onChange={setTab} uploading={uploading} />
    </>
  );
}
