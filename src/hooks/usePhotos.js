import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";

// Newest first, as the server sorts: created_at, then id
const isOlder = (a, b) => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);

/**
 * Gallery data. mine=true -> only this guest's photos.
 * reload is bumped from outside (e.g. after an upload) to refetch.
 * The list is kept while the tab is hidden (active=false); refreshes fetch the newest page and
 * merge it in, so photos already loaded with "Show more" stay. Hidden tabs refresh when shown again.
 */
export function usePhotos({ mine = false, reload = 0, active = true } = {}) {
  const [photos, setPhotos] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const req = useRef(0); // ignore responses from older requests
  const listRef = useRef(photos); // current list, for merging a refresh
  listRef.current = photos;

  const load = useCallback(
    async (from) => {
      const n = ++req.current;
      setLoading(true);
      setError(null);
      try {
        const q = new URLSearchParams();
        if (mine) q.set("mine", "1");
        if (from) q.set("cursor", from);
        const data = await api("/api/photos?" + q);
        if (n !== req.current) return;
        if (from) {
          setPhotos((list) => [...list, ...data.photos]);
          setCursor(data.cursor);
        } else {
          // Newest page replaces the top of the list; older photos already loaded are kept
          const fresh = data.photos;
          const last = fresh[fresh.length - 1];
          const ids = new Set(fresh.map((p) => p.id));
          const tail = data.cursor && last
            ? listRef.current.filter((p) => !ids.has(p.id) && isOlder(p, last))
            : [];
          setPhotos([...fresh, ...tail]);
          // With older photos kept, "Show more" carries on from where the list already ends
          if (!tail.length) setCursor(data.cursor);
        }
      } catch (e) {
        if (n === req.current) setError(e.message);
      } finally {
        if (n === req.current) setLoading(false);
      }
    },
    [mine],
  );

  // Load on first show, after uploads, and each time a hidden tab is shown again
  const wasActive = useRef(false);
  const stale = useRef(true);
  useEffect(() => {
    stale.current = true;
  }, [reload]);
  useEffect(() => {
    const shownAgain = active && !wasActive.current;
    wasActive.current = active;
    if (active && (stale.current || shownAgain)) {
      stale.current = false;
      load(null);
    }
  }, [active, reload, load]);

  const refresh = useCallback(() => load(null), [load]);
  const loadMore = useCallback(() => cursor && load(cursor), [cursor, load]);

  const react = useCallback(async (id, emoji) => {
    // optimistic toggle, then replace with the server's numbers
    setPhotos((list) =>
      list.map((p) => {
        if (p.id !== id) return p;
        const cur = p.reactions[emoji] || { count: 0, mine: false };
        const next = { count: cur.count + (cur.mine ? -1 : 1), mine: !cur.mine };
        return { ...p, reactions: { ...p.reactions, [emoji]: next } };
      }),
    );
    try {
      const { reactions } = await api(`/api/photos/${id}/react`, { method: "POST", body: { emoji } });
      setPhotos((list) => list.map((p) => (p.id === id ? { ...p, reactions } : p)));
    } catch {
      load(null);
    }
  }, [load]);

  const remove = useCallback(async (id) => {
    await api(`/api/photos/${id}`, { method: "DELETE" });
    setPhotos((list) => list.filter((p) => p.id !== id));
  }, []);

  return { photos, loading, error, hasMore: !!cursor, refresh, loadMore, react, remove };
}
