// Two languages: Vietnamese (default) and English. The choice is saved on this device.
// In components: const { t, lang, setLang } = useT();  then t("key", { name: "An" }).
import { useSyncExternalStore } from "react";

const STORE_KEY = "lang";
export const LANGS = ["vi", "en"];

const STRINGS = {
  vi: {
    title: "#DanhNghiWedding",
    switchTo: "English",

    // welcome
    welcomeSub: "Chia sẻ ảnh, xem ảnh của mọi người và leo bảng xếp hạng!",
    yourNameQ: "Bạn tên là gì?",
    sameNameHint:
      "Đã dùng trước đây? Nhập đúng tên cũ để tiếp tục với ảnh và điểm của bạn.",
    yourName: "Tên của bạn",
    enterName: "Vui lòng nhập tên của bạn",
    oneMoment: "Chờ một chút…",
    letsGo: "Bắt đầu",

    // tabs
    tabUpload: "Tải lên",
    tabGallery: "Thư viện",
    tabLeaderboard: "Xếp hạng",
    tabMine: "Ảnh của tôi",

    // upload page
    hi: "Chào",
    takePhoto: "Chụp ảnh",
    uploadPhotos: "Tải ảnh lên",
    pointsNote:
      "+{challenge} điểm cho mỗi ảnh có lời nhắn · +{reaction} cho mỗi lượt thả cảm xúc bạn nhận được",
    uploadedOf: "Đã tải {done}/{total}",
    keepBrowsing: " · bạn có thể tiếp tục xem, ảnh vẫn được tải lên",
    challengeQ: "Gửi lời nhắn kèm ảnh (không bắt buộc)",
    customChallenge: "Chụp một tấm ảnh",
    customPlaceholder: "Nhập lời nhắn của bạn…",
    send: "Gửi",
    removePhoto: "Bỏ ảnh này",
    pointsBadge: "{n} điểm",

    // upload row
    waiting: "Đang chờ…",
    uploading: "Đang tải lên… {p}%",
    finishing: "Sắp xong…",
    uploaded: "Đã tải lên ✓",
    failed: "Lỗi: {error}",
    retry: "Thử lại",

    // gallery
    photosCount: "{n} ảnh",
    myPhotosCount: "{n} ảnh của bạn",
    loading: "Đang tải…",
    refresh: "Làm mới",
    showMore: "Xem thêm",
    galleryEmpty: "Chưa có ảnh nào. Hãy là người đầu tiên chia sẻ!",
    mineEmpty: "Bạn chưa chia sẻ ảnh nào. Bấm Tải lên để thêm ảnh đầu tiên!",

    // viewer
    justNow: "vừa xong",
    minAgo: "{n} phút trước",
    hoursAgo: "{n} giờ trước",
    close: "Đóng",
    previous: "Trước",
    next: "Sau",
    photoBy: "Ảnh của {name}",
    byName: "của {name}",
    delete: "Xoá",
    deleting: "Đang xoá…",
    deleteConfirm: "Xoá ảnh này khỏi thư viện? Không thể hoàn tác.",

    // leaderboard
    boardNote:
      "Ảnh có lời nhắn +{challenge} · Mỗi lượt thả cảm xúc bạn nhận được +{reaction}",
    boardEmpty: "Chưa có điểm nào. Hãy là người đầu tiên tải ảnh lên!",
    you: " (bạn)",
    boardStats: "{photos} ảnh · {reactions} lượt cảm xúc",

    // admin
    admin: "Quản trị",
    adminKey: "Mã quản trị",
    logIn: "Đăng nhập",
    logOut: "Đăng xuất",
    checking: "Đang kiểm tra…",
    guests: "Khách",
    noGuests: "Chưa có khách nào.",
    guestStats: "{photos} ảnh · {videos} video · tham gia {date}",
    rename: "Đổi tên",
    newNameFor: "Tên mới cho {name}:",
    deleteGuestConfirm: "Xoá {name}? Không thể hoàn tác.",
    deleteGuestPhotosConfirm:
      "Xoá {name} và {n} ảnh của họ? Không thể hoàn tác.",
    allPhotos: "Tất cả ảnh",
    adminDeleteHint: "Mở một ảnh và bấm Xoá để xoá ảnh đó.",
    resetPoints: "Đặt lại tất cả điểm về 0",
    resetting: "Đang đặt lại…",
    resetPointsConfirm:
      "⚠️ Cảnh báo: điểm của TẤT CẢ khách sẽ về 0 và bảng xếp hạng sẽ trống. Ảnh, lời nhắn và cảm xúc vẫn được giữ, nhưng không còn tính điểm. Không thể hoàn tác. Tiếp tục?",
    resetPointsDone: "Đã đặt lại tất cả điểm về 0.",
    noPhotos: "Chưa có ảnh nào.",
  },

  en: {
    title: "#DanhNghiWedding",
    switchTo: "Tiếng Việt",

    welcomeSub:
      "Share your photos, see everyone else's, and climb the leaderboard!",
    yourNameQ: "What's your name?",
    sameNameHint:
      "Used this before? Enter the same name to pick up your photos and points.",
    yourName: "Your name",
    enterName: "Please enter your name",
    oneMoment: "One moment…",
    letsGo: "Let's go",

    tabUpload: "Upload",
    tabGallery: "Gallery",
    tabLeaderboard: "Leaderboard",
    tabMine: "My photos",

    hi: "Hi",
    takePhoto: "Take photo",
    uploadPhotos: "Upload photos",
    pointsNote:
      "+{challenge} points for each photo with a message · +{reaction} for every reaction you get",
    uploadedOf: "{done} of {total} uploaded",
    keepBrowsing:
      " · you can keep browsing, uploads continue in the background",
    challengeQ: "Add a message to your photos (optional)",
    customChallenge: "Take a photo",
    customPlaceholder: "Type your message…",
    send: "Send",
    removePhoto: "Remove this photo",
    pointsBadge: "{n} points",

    waiting: "Waiting…",
    uploading: "Uploading… {p}%",
    finishing: "Finishing…",
    uploaded: "Uploaded ✓",
    failed: "Failed: {error}",
    retry: "Retry",

    photosCount: "{n} photos",
    myPhotosCount: "{n} of your photos",
    loading: "Loading…",
    refresh: "Refresh",
    showMore: "Show more",
    galleryEmpty: "No photos yet. Be the first to share one!",
    mineEmpty:
      "You haven't shared anything yet. Tap Upload to add your first photo!",

    justNow: "just now",
    minAgo: "{n} min ago",
    hoursAgo: "{n} h ago",
    close: "Close",
    previous: "Previous",
    next: "Next",
    photoBy: "Photo by {name}",
    byName: "by {name}",
    delete: "Delete",
    deleting: "Deleting…",
    deleteConfirm: "Delete this from the gallery? This can't be undone.",

    boardNote:
      "Photo with a message +{challenge} · Each reaction you get +{reaction}",
    boardEmpty: "No points yet. Be the first to upload!",
    you: " (you)",
    boardStats: "{photos} photos · {reactions} reactions",

    admin: "Admin",
    adminKey: "Admin key",
    logIn: "Log in",
    logOut: "Log out",
    checking: "Checking…",
    guests: "Guests",
    noGuests: "No guests yet.",
    guestStats: "{photos} photos · {videos} videos · joined {date}",
    rename: "Rename",
    newNameFor: "New name for {name}:",
    deleteGuestConfirm: "Delete {name}? This can't be undone.",
    deleteGuestPhotosConfirm:
      "Delete {name} and their {n} photos? This can't be undone.",
    allPhotos: "All photos",
    adminDeleteHint: "Open a photo and tap Delete to remove it.",
    resetPoints: "Reset all points to 0",
    resetting: "Resetting…",
    resetPointsConfirm:
      "⚠️ Warning: EVERY guest's points will go back to 0 and the leaderboard will be empty. Photos, messages and reactions are kept but stop counting for points. This can't be undone. Continue?",
    resetPointsDone: "All points have been reset to 0.",
    noPhotos: "No photos yet.",
  },
};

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
