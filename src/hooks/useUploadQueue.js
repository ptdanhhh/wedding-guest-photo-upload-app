import { useCallback, useEffect, useRef, useState } from "react";
import { uploadFile, pct } from "../lib/upload.js";

const CONCURRENCY = 3;
let nextId = 1;

/**
 * Upload queue: runs up to 3 uploads at a time. Files are sent as-is (original quality).
 * Items: { id, name, size, thumbUrl, isImage,
 *          state: "waiting"|"uploading"|"finishing"|"done"|"error", progress, error }
 * onUploaded() is called after each successful upload (to refresh gallery / points).
 */
export function useUploadQueue(onUploaded) {
  const [items, setItems] = useState([]);
  const pending = useRef([]); // ids waiting to start
  const files = useRef(new Map()); // id -> File
  const challenges = useRef(new Map()); // id -> challenge id picked when the file was added
  const active = useRef(0);
  const onUploadedRef = useRef(onUploaded);
  onUploadedRef.current = onUploaded;

  const update = useCallback((id, patch) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const pump = useCallback(() => {
    while (active.current < CONCURRENCY && pending.current.length) {
      const id = pending.current.shift();
      const file = files.current.get(id);
      if (!file) continue;
      active.current++;
      update(id, { state: "uploading", progress: 0, error: null });

      uploadFile(
        file,
        (loaded) => update(id, { progress: pct(loaded, file.size) }),
        (status) => update(id, { state: status, progress: 99 }),
        challenges.current.get(id) || null,
      )
        .then(() => {
          update(id, { state: "done", progress: 100 });
          onUploadedRef.current?.();
        })
        .catch((err) => update(id, { state: "error", progress: 0, error: err.message }))
        .finally(() => {
          active.current--;
          pump();
        });
    }
  }, [update]);

  const addFiles = useCallback(
    (fileList, challenge = null) => {
      const added = [...fileList].map((file) => {
        const id = nextId++;
        files.current.set(id, file);
        if (challenge) challenges.current.set(id, challenge);
        pending.current.push(id);
        return {
          id,
          name: file.name,
          size: file.size,
          isImage: file.type.startsWith("image/"),
          thumbUrl: URL.createObjectURL(file),
          state: "waiting",
          progress: 0,
          error: null,
        };
      });
      if (!added.length) return;
      added.reverse();
      setItems((list) => [...added, ...list]);
      pump();
    },
    [pump],
  );

  const retry = useCallback(
    (id) => {
      update(id, { state: "waiting", progress: 0, error: null });
      pending.current.push(id);
      pump();
    },
    [pump, update],
  );

  // Warn before closing the page while uploads are still running
  const busy = items.some((it) => it.state !== "done" && it.state !== "error");
  useEffect(() => {
    if (!busy) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // Free thumbnail object URLs when the page goes away
  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(() => () => itemsRef.current.forEach((it) => URL.revokeObjectURL(it.thumbUrl)), []);

  return { items, addFiles, retry, busy };
}
