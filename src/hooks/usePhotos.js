import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";

/**
 * Gallery data. mine=true -> only this guest's photos.
 * reload is bumped from outside (e.g. after an upload) to refetch.
 */
export function usePhotos({ mine = false, reload = 0 } = {}) {
  const [photos, setPhotos] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const req = useRef(0); // ignore responses from older requests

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
        setPhotos((list) => (from ? [...list, ...data.photos] : data.photos));
        setCursor(data.cursor);
      } catch (e) {
        if (n === req.current) setError(e.message);
      } finally {
        if (n === req.current) setLoading(false);
      }
    },
    [mine],
  );

  useEffect(() => {
    load(null);
  }, [load, reload]);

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
