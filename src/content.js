// All the words shown in the app, in Vietnamese (vi) and English (en), in one place.
// Edit the text between the quotes and redeploy. Guests see Vietnamese first and can switch to English.
//
// Rules:
// - Keep the key names (the word before the colon, e.g. takePhoto) as they are: the app looks them up.
// - Words in {braces} are filled in by the app, e.g. {name} becomes the guest's name and
//   {challenge} / {reaction} become the point values. Keep them in both languages.
// - If a text is missing in one language, the English one is shown.

export default {
  // ---- Whole app: page title and the language button ----
  general: {
    // heading at the top of every page and the browser tab
    title: {
      vi: "#DanhNghiWedding",
      en: "#DanhNghiWedding",
    },
    // language button: shows the OTHER language
    switchTo: {
      vi: "English",
      en: "Tiếng Việt",
    },
  },

  // ---- Welcome screen (asks for the guest's name) ----
  welcome: {
    welcomeSub: {
      vi: "Chia sẻ ảnh, xem ảnh của mọi người và leo bảng xếp hạng!",
      en: "Share your photos, see everyone else's, and climb the leaderboard!",
    },
    yourNameQ: {
      vi: "Bạn tên là gì?",
      en: "What's your name?",
    },
    sameNameHint: {
      vi: "Đã dùng trước đây? Nhập đúng tên cũ để tiếp tục với ảnh và điểm của bạn.",
      en: "Used this before? Enter the same name to pick up your photos and points.",
    },
    yourName: {
      vi: "Tên của bạn",
      en: "Your name",
    },
    enterName: {
      vi: "Vui lòng nhập tên của bạn",
      en: "Please enter your name",
    },
    oneMoment: {
      vi: "Chờ một chút…",
      en: "One moment…",
    },
    letsGo: {
      vi: "Bắt đầu",
      en: "Let's go",
    },
  },

  // ---- Tab bar at the bottom ----
  tabs: {
    tabUpload: {
      vi: "Tải lên",
      en: "Upload",
    },
    tabGallery: {
      vi: "Thư viện",
      en: "Gallery",
    },
    tabLeaderboard: {
      vi: "Xếp hạng",
      en: "Leaderboard",
    },
    tabMine: {
      vi: "Ảnh của tôi",
      en: "My photos",
    },
  },

  // ---- Upload tab ----
  upload: {
    // "Hi <name>!" above the upload box
    hi: {
      vi: "Chào",
      en: "Hi",
    },
    // big card at the top of the upload box
    customChallenge: {
      vi: "Chụp một tấm ảnh",
      en: "Take a photo",
    },
    // button that opens the phone camera
    takePhoto: {
      vi: "Chụp ảnh",
      en: "Take photo",
    },
    // button that opens the photo library
    uploadPhotos: {
      vi: "Tải ảnh lên",
      en: "Upload photos",
    },
    // message box, before typing
    customPlaceholder: {
      vi: "Nhập lời nhắn của bạn…",
      en: "Type your message…",
    },
    // paper-plane button (read by screen readers)
    send: {
      vi: "Gửi",
      en: "Send",
    },
    // ✕ on the waiting photo (read by screen readers)
    removePhoto: {
      vi: "Bỏ ảnh này",
      en: "Remove this photo",
    },
    // not shown on screen; read by screen readers
    challengeQ: {
      vi: "Gửi lời nhắn kèm ảnh (không bắt buộc)",
      en: "Add a message to your photos (optional)",
    },
    // small line under the upload box
    pointsNote: {
      vi: "+{challenge} điểm cho mỗi ảnh có lời nhắn · +{reaction} cho mỗi lượt thả cảm xúc bạn nhận được",
      en: "+{challenge} for each photo with a message · +{reaction} for every reaction you get",
    },
    uploadedOf: {
      vi: "Đã tải {done}/{total}",
      en: "{done} of {total} uploaded",
    },
    // added after "uploadedOf" while uploading
    keepBrowsing: {
      vi: " · bạn có thể tiếp tục xem, ảnh vẫn được tải lên",
      en: " · you can keep browsing, uploads continue in the background",
    },
    waiting: {
      vi: "Đang chờ…",
      en: "Waiting…",
    },
    uploading: {
      vi: "Đang tải lên… {p}%",
      en: "Uploading… {p}%",
    },
    finishing: {
      vi: "Sắp xong…",
      en: "Finishing…",
    },
    uploaded: {
      vi: "Đã tải lên ✓",
      en: "Uploaded ✓",
    },
    failed: {
      vi: "Lỗi: {error}",
      en: "Failed: {error}",
    },
    retry: {
      vi: "Thử lại",
      en: "Retry",
    },
  },

  // ---- Gallery tab (also used by My photos and the admin page) ----
  gallery: {
    photosCount: {
      vi: "{n} ảnh",
      en: "{n} photos",
    },
    galleryEmpty: {
      vi: "Chưa có ảnh nào. Hãy là người đầu tiên chia sẻ!",
      en: "No photos yet. Be the first to share one!",
    },
    loading: {
      vi: "Đang tải…",
      en: "Loading…",
    },
    refresh: {
      vi: "Làm mới",
      en: "Refresh",
    },
    showMore: {
      vi: "Xem thêm",
      en: "Show more",
    },
    // ⭐ badge on each photo (read by screen readers)
    pointsBadge: {
      vi: "{n} điểm",
      en: "{n} points",
    },
  },

  // ---- My photos tab ----
  myPhotos: {
    myPhotosCount: {
      vi: "{n} ảnh của bạn",
      en: "{n} of your photos",
    },
    mineEmpty: {
      vi: "Bạn chưa chia sẻ ảnh nào. Bấm Tải lên để thêm ảnh đầu tiên!",
      en: "You haven't shared anything yet. Tap Upload to add your first photo!",
    },
  },

  // ---- Full-screen photo viewer (opens from Gallery / My photos) ----
  viewer: {
    justNow: {
      vi: "vừa xong",
      en: "just now",
    },
    minAgo: {
      vi: "{n} phút trước",
      en: "{n} min ago",
    },
    hoursAgo: {
      vi: "{n} giờ trước",
      en: "{n} h ago",
    },
    close: {
      vi: "Đóng",
      en: "Close",
    },
    previous: {
      vi: "Trước",
      en: "Previous",
    },
    next: {
      vi: "Sau",
      en: "Next",
    },
    photoBy: {
      vi: "Ảnh của {name}",
      en: "Photo by {name}",
    },
    byName: {
      vi: "của {name}",
      en: "by {name}",
    },
    delete: {
      vi: "Xoá",
      en: "Delete",
    },
    deleting: {
      vi: "Đang xoá…",
      en: "Deleting…",
    },
    deleteConfirm: {
      vi: "Xoá ảnh này khỏi thư viện? Không thể hoàn tác.",
      en: "Delete this from the gallery? This can't be undone.",
    },
  },

  // ---- Leaderboard tab ----
  leaderboard: {
    // line at the top of the leaderboard
    boardNote: {
      vi: "Ảnh có lời nhắn +{challenge} · Mỗi lượt thả cảm xúc bạn nhận được +{reaction}",
      en: "Photo with a message +{challenge} · Each reaction you get +{reaction}",
    },
    boardEmpty: {
      vi: "Chưa có điểm nào. Hãy là người đầu tiên tải ảnh lên!",
      en: "No points yet. Be the first to upload!",
    },
    // added after your own name on the leaderboard
    you: {
      vi: " (bạn)",
      en: " (you)",
    },
    boardStats: {
      vi: "{photos} ảnh · {reactions} lượt cảm xúc",
      en: "{photos} photos · {reactions} reactions",
    },
  },

  // ---- Admin page (/admin, always shown in English) ----
  admin: {
    admin: {
      vi: "Quản trị",
      en: "Admin",
    },
    adminKey: {
      vi: "Mã quản trị",
      en: "Admin key",
    },
    logIn: {
      vi: "Đăng nhập",
      en: "Log in",
    },
    logOut: {
      vi: "Đăng xuất",
      en: "Log out",
    },
    checking: {
      vi: "Đang kiểm tra…",
      en: "Checking…",
    },
    guests: {
      vi: "Khách",
      en: "Guests",
    },
    noGuests: {
      vi: "Chưa có khách nào.",
      en: "No guests yet.",
    },
    guestStats: {
      vi: "{photos} ảnh · {videos} video · tham gia {date}",
      en: "{photos} photos · {videos} videos · joined {date}",
    },
    rename: {
      vi: "Đổi tên",
      en: "Rename",
    },
    newNameFor: {
      vi: "Tên mới cho {name}:",
      en: "New name for {name}:",
    },
    deleteGuestConfirm: {
      vi: "Xoá {name}? Không thể hoàn tác.",
      en: "Delete {name}? This can't be undone.",
    },
    deleteGuestPhotosConfirm: {
      vi: "Xoá {name} và {n} ảnh của họ? Không thể hoàn tác.",
      en: "Delete {name} and their {n} photos? This can't be undone.",
    },
    allPhotos: {
      vi: "Tất cả ảnh",
      en: "All photos",
    },
    adminDeleteHint: {
      vi: "Mở một ảnh và bấm Xoá để xoá ảnh đó.",
      en: "Open a photo and tap Delete to remove it.",
    },
    resetPoints: {
      vi: "Đặt lại tất cả điểm về 0",
      en: "Reset all points to 0",
    },
    resetting: {
      vi: "Đang đặt lại…",
      en: "Resetting…",
    },
    resetPointsConfirm: {
      vi: "⚠️ Cảnh báo: điểm của TẤT CẢ khách sẽ về 0 và bảng xếp hạng sẽ trống. Ảnh, lời nhắn và cảm xúc vẫn được giữ, nhưng không còn tính điểm. Không thể hoàn tác. Tiếp tục?",
      en: "⚠️ Warning: EVERY guest's points will go back to 0 and the leaderboard will be empty. Photos, messages and reactions are kept but stop counting for points. This can't be undone. Continue?",
    },
    resetPointsDone: {
      vi: "Đã đặt lại tất cả điểm về 0.",
      en: "All points have been reset to 0.",
    },
    // third admin tab, holds the reset buttons
    configTab: {
      vi: "Cấu hình",
      en: "Config",
    },
    resetReactions: {
      vi: "Xoá tất cả cảm xúc",
      en: "Reset all emoji reactions",
    },
    resetReactionsConfirm: {
      vi: "⚠️ Cảnh báo: TẤT CẢ lượt thả cảm xúc trên mọi ảnh sẽ bị xoá và về 0. Điểm từ cảm xúc cũng mất theo. Ảnh và lời nhắn vẫn được giữ. Không thể hoàn tác. Tiếp tục?",
      en: "⚠️ Warning: ALL emoji reactions on every photo will be deleted and go back to 0. Points from reactions go too. Photos and messages are kept. This can't be undone. Continue?",
    },
    resetReactionsDone: {
      vi: "Đã xoá tất cả cảm xúc.",
      en: "All emoji reactions have been reset.",
    },
    noPhotos: {
      vi: "Chưa có ảnh nào.",
      en: "No photos yet.",
    },
  },
};
