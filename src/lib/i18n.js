// Two languages: Vietnamese (default) and English. The choice is saved on this device.
// The texts themselves are in src/content.js.
// In components: const { t, lang, setLang } = useT();  then t("key", { name: "An" }).
import { useSyncExternalStore } from "react";
import CONTENT from "../content.js";

const STORE_KEY = "lang";
export const LANGS = ["vi", "en"];

// All texts live in src/content.js as { section: { key: { vi, en } } }; flatten to STRINGS[lang][key]
const STRINGS = Object.fromEntries(
  LANGS.map((l) => [
    l,
    Object.fromEntries(
      Object.values(CONTENT).flatMap((section) =>
        Object.entries(section).map(([key, text]) => [key, text[l]]),
      ),
    ),
  ]),
);

// Error messages come from the server / browser in English; translate the known ones.
const ERRORS_VI = {
  "Please enter your name": "Vui lòng nhập tên của bạn",
  "Please enter your name again": "Vui lòng nhập lại tên của bạn",
  "That name is already taken": "Tên này đã có người dùng",
  "Server error, please try again": "Lỗi máy chủ, vui lòng thử lại",
  "Photo not found": "Không tìm thấy ảnh",
  "Guest not found": "Không tìm thấy khách",
  "You can only change your own photos": "Bạn chỉ có thể thay đổi ảnh của mình",
  "Wrong admin key": "Sai mã quản trị",
  "Only photos are allowed": "Chỉ được tải ảnh lên",
  "Only photos can be uploaded": "Chỉ được tải ảnh lên",
  "File is too large (max 2 GB)": "Tệp quá lớn (tối đa 2 GB)",
  "Network error": "Lỗi mạng",
  "Not found": "Không tìm thấy",
  "Bad request": "Yêu cầu không hợp lệ",
};

// ---- current language (shared by all components) ----
// The /admin page is always English (and has no switch); the guest pages use the saved choice.
export const IS_ADMIN_PAGE = location.pathname.replace(/\/+$/, "") === "/admin";

let lang = (() => {
  if (IS_ADMIN_PAGE) return "en";
  try {
    const saved = localStorage.getItem(STORE_KEY);
    return LANGS.includes(saved) ? saved : "vi";
  } catch {
    return "vi";
  }
})();
document.documentElement.lang = lang;
const listeners = new Set();

export function setLang(next) {
  if (IS_ADMIN_PAGE || !LANGS.includes(next) || next === lang) return;
  lang = next;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(STORE_KEY, lang);
  } catch {}
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function translate(l, key, vars) {
  const s = STRINGS[l][key] ?? STRINGS.en[key] ?? key;
  return vars
    ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
    : s;
}

function translateError(l, msg) {
  if (!msg || l === "en") return msg;
  return ERRORS_VI[msg] || msg;
}

export function useT() {
  const l = useSyncExternalStore(subscribe, () => lang);
  const t = (key, vars) => translate(l, key, vars);
  t.err = (msg) => translateError(l, msg);
  return { t, lang: l, setLang };
}
