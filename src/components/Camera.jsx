import { useEffect, useRef, useState } from "react";
import { CloseIcon, FlipIcon, GalleryIcon } from "./Icons.jsx";
import { useT } from "../lib/i18n.js";

// Photos come out in the same 3:4 portrait shape as the live preview (what you see is what you get)
const RATIO = 3 / 4;
const QUALITY = 0.92;

/** True when this browser can show a live camera at all (in-app browsers may still refuse when asked). */
export const liveCameraSupported = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;

/**
 * Full-screen live camera inside the page: preview, shutter, front/back switch and a gallery picker.
 * onFiles(files) gets the photo taken (or the photos picked) and the camera closes.
 * If the camera can't start (blocked, no camera, in-app browser), it offers the phone's own camera instead.
 */
export default function Camera({ onFiles, onClose }) {
  const { t } = useT();
  const video = useRef(null);
  const stream = useRef(null);
  const [facing, setFacing] = useState("environment"); // back camera first
  const [state, setState] = useState("starting"); // starting | live | failed
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);

  // (Re)start the stream whenever the camera side changes; always stop it when leaving
  useEffect(() => {
    let cancelled = false;
    setState("starting");
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 3840 }, height: { ideal: 2160 } },
        });
        if (cancelled) return s.getTracks().forEach((tr) => tr.stop());
        stream.current = s;
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
        setState("live");
      } catch {
        if (!cancelled) setState("failed");
      }
    })();
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((tr) => tr.stop());
      stream.current = null;
    };
  }, [facing]);

  // No page scrolling behind the camera; Escape closes it
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const shoot = async () => {
    const v = video.current;
    if (state !== "live" || busy || !v.videoWidth) return;
    setBusy(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    try {
      // Centre crop of the video frame to 3:4, the part the preview shows
      const vw = v.videoWidth;
      const vh = v.videoHeight;
      const [cw, ch] = vw / vh > RATIO ? [Math.round(vh * RATIO), vh] : [vw, Math.round(vw / RATIO)];
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d");
      if (facing === "user") {
        // Selfies are saved mirrored, as they looked on screen
        ctx.translate(cw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(v, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, cw, ch);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", QUALITY));
      if (!blob) throw new Error("capture failed");
      onFiles([new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg", lastModified: Date.now() })]);
      onClose();
    } catch {
      setBusy(false);
    }
  };

  // Hidden file input inside a label: the gallery picker, and the phone's own camera as a backup
  const picker = (props, children) => (
    <label {...props}>
      {children}
      <input
        type="file"
        accept="image/*"
        multiple={!props.capture}
        capture={props.capture}
        onChange={(e) => {
          const files = Array.from(e.target.files);
          e.target.value = "";
          if (files.length) {
            onFiles(files);
            onClose();
          }
        }}
      />
    </label>
  );

  return (
    <div className="cam" role="dialog" aria-modal="true" aria-label={t("takePhoto")}>
      <div className="cam-top">
        <button className="cam-round" onClick={onClose} aria-label={t("close")}>
          <CloseIcon />
        </button>
      </div>

      <div className="cam-stage">
        <div className="cam-frame">
          <video
            ref={video}
            className={facing === "user" ? "mirror" : ""}
            playsInline
            muted
            autoPlay
            hidden={state === "failed"}
          />
          {flash && <div className="cam-flash" />}
          {state === "failed" && (
            <div className="cam-failed">
              <p>{t("cameraFailed")}</p>
              {picker({ className: "btn primary wide", capture: "environment" }, t("usePhoneCamera"))}
            </div>
          )}
        </div>
      </div>

      <div className="cam-controls">
        {picker({ className: "cam-round cam-side", "aria-label": t("uploadPhotos") }, <GalleryIcon />)}
        <button
          className="cam-shutter"
          onClick={shoot}
          disabled={state !== "live" || busy}
          aria-label={t("takePhoto")}
        />
        <button
          className="cam-round cam-side"
          onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
          disabled={state === "failed"}
          aria-label={t("switchCamera")}
        >
          <FlipIcon />
        </button>
      </div>
    </div>
  );
}
