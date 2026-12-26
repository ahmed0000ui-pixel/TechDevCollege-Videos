/**
 * أدوات مشتركة: تحليل روابط الفيديو، الحماية من الروابط غير الآمنة،
 * التخزين المحلي للطالب (المشاهدات / الأخير / الثيم)، ومولّد الروابط الفورية.
 */

export const VIDEO_TYPES = [
  { id: "lecture", label: "محاضرة", icon: "🎓" },
  { id: "section", label: "سكشن", icon: "🧪" },
  { id: "review", label: "مراجعة", icon: "⭐" },
  { id: "other", label: "أخرى", icon: "🎬" }
];

export const TERMS = [
  { id: 1, label: "الترم الأول" },
  { id: 2, label: "الترم الثاني" }
];

export function getTypeInfo(typeId) {
  return VIDEO_TYPES.find((t) => t.id === typeId) || VIDEO_TYPES[0];
}

export function getTermLabel(termId) {
  const found = TERMS.find((t) => Number(t.id) === Number(termId));
  return found ? found.label : "الترم الأول";
}

export function getYearInfo(years, yearId) {
  const num = Number(yearId);
  return (years || []).find((y) => Number(y.id) === num) || {
    id: num || 1,
    name: `الفرقة ${num || 1}`,
    short: `${num || 1}`,
    desc: ""
  };
}

/**
 * تحقق آمن من بروتوكول الرابط لمنع روابط javascript: أو data:
 */
export function sanitizeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return "";
  } catch (_) {
    return "";
  }
}

/**
 * تحويل أي رابط فيديو مدعوم إلى صيغة جاهزة للعرض داخل المشغل.
 * يعيد كائناً: { ok, mode: "iframe"|"video", src, provider, providerLabel, warning, error, originalUrl }
 */
export function resolveVideoSource(rawUrl, options = {}) {
  const allowYouTube = options.allowYouTube !== false;
  const safeHref = sanitizeHttpUrl(rawUrl);

  if (!safeHref) {
    return {
      ok: false,
      error: "الرابط غير صالح. تأكد أنه يبدأ بـ https:// أو http://"
    };
  }

  let parsed;
  try {
    parsed = new URL(safeHref);
  } catch (_) {
    return { ok: false, error: "تعذر قراءة الرابط." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const path = parsed.pathname;

  // 1) Google Drive (جميع الصيغ الشائعة)
  if (host === "drive.google.com" || host === "docs.google.com") {
    let fileId = "";
    const dMatch = path.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]+)/);
    if (dMatch && dMatch[1]) {
      fileId = dMatch[1];
    } else {
      fileId = parsed.searchParams.get("id") || "";
    }
    if (fileId && /^[a-zA-Z0-9_-]+$/.test(fileId)) {
      return {
        ok: true,
        mode: "iframe",
        src: `https://drive.google.com/file/d/${fileId}/preview`,
        provider: "gdrive",
        providerLabel: "Google Drive",
        warning: "تأكد أن إعداد المشاركة على Google Drive مضبوط على: أي شخص لديه الرابط ← عارض (Viewer).",
        originalUrl: safeHref
      };
    }
  }

  // 2) YouTube
  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com" ||
    host === "youtu.be"
  ) {
    if (!allowYouTube) {
      return {
        ok: false,
        error: "روابط YouTube معطلة حالياً من إعدادات المنصة."
      };
    }
    let ytId = "";
    if (host === "youtu.be") {
      ytId = path.split("/").filter(Boolean)[0] || "";
    } else if (path.startsWith("/watch")) {
      ytId = parsed.searchParams.get("v") || "";
    } else {
      const m = path.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{6,})/);
      if (m && m[1]) ytId = m[1];
    }
    if (ytId && /^[a-zA-Z0-9_-]{6,}$/.test(ytId)) {
      return {
        ok: true,
        mode: "iframe",
        src: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
        provider: "youtube",
        providerLabel: "YouTube",
        warning: "إذا لم يعمل الفيديو داخل الإطار، تأكد من تفعيل خيار السماح بالتضمين (Allow embedding) للفيديو.",
        originalUrl: safeHref
      };
    }
  }

  // 3) Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    if (host === "player.vimeo.com") {
      return {
        ok: true,
        mode: "iframe",
        src: safeHref,
        provider: "vimeo",
        providerLabel: "Vimeo",
        warning: "",
        originalUrl: safeHref
      };
    }
    const parts = path.split("/").filter(Boolean);
    const numId = [...parts].reverse().find((seg) => /^\d+$/.test(seg));
    if (numId) {
      return {
        ok: true,
        mode: "iframe",
        src: `https://player.vimeo.com/video/${numId}`,
        provider: "vimeo",
        providerLabel: "Vimeo",
        warning: "تأكد أن إعداد خصوصية التضمين على Vimeo يسمح بالتشغيل خارج الموقع.",
        originalUrl: safeHref
      };
    }
  }

  // 4) Dailymotion
  if (host === "dailymotion.com" || host === "dai.ly") {
    let dmId = "";
    if (host === "dai.ly") {
      dmId = path.split("/").filter(Boolean)[0] || "";
    } else {
      const m = path.match(/\/(?:embed\/)?video\/([a-zA-Z0-9]+)/);
      if (m && m[1]) dmId = m[1];
    }
    if (dmId) {
      return {
        ok: true,
        mode: "iframe",
        src: `https://www.dailymotion.com/embed/video/${dmId}`,
        provider: "dailymotion",
        providerLabel: "Dailymotion",
        warning: "",
        originalUrl: safeHref
      };
    }
  }

  // 5) ملفات فيديو مباشرة (MP4 / WebM / OGG / M3U8)
  if (/\.(mp4|webm|ogg|mov)$/i.test(path)) {
    return {
      ok: true,
      mode: "video",
      src: safeHref,
      provider: "direct",
      providerLabel: "فيديو مباشر",
      warning: "تأكد أن السيرفر المستضيف يدعم التشغيل المباشر بدون تسجيل دخول.",
      originalUrl: safeHref
    };
  }

  if (/\.m3u8$/i.test(path)) {
    return {
      ok: true,
      mode: "video",
      isHls: true,
      src: safeHref,
      provider: "hls",
      providerLabel: "بث HLS",
      warning: "روابط M3U8 تعمل تلقائياً على Safari / iOS، وقد تحتاج متصفح داعم أو مشغل خارجي على بعض أجهزة أندرويد القديمة.",
      originalUrl: safeHref
    };
  }

  // 6) Bunny Stream / Cloudflare Stream / Streamable / أي رابط تضمين خارجي
  let providerLabel = "رابط تضمين";
  if (host.includes("mediadelivery.net") || host.includes("bunnycdn")) providerLabel = "Bunny Stream";
  else if (host.includes("cloudflarestream.com") || host.includes("videodelivery.net")) providerLabel = "Cloudflare Stream";
  else if (host.includes("streamable.com")) {
    const id = path.split("/").filter(Boolean).pop() || "";
    if (id && !path.includes("/e/")) {
      return {
        ok: true,
        mode: "iframe",
        src: `https://streamable.com/e/${encodeURIComponent(id)}`,
        provider: "streamable",
        providerLabel: "Streamable",
        warning: "",
        originalUrl: safeHref
      };
    }
    providerLabel = "Streamable";
  }

  return {
    ok: true,
    mode: "iframe",
    src: safeHref,
    provider: "embed",
    providerLabel,
    warning: "بعض المواقع تمنع عرض صفحاتها داخل إطار خارجي؛ إذا لم يعمل الفيديو استخدم رابط التضمين (Embed URL) من المنصة.",
    originalUrl: safeHref
  };
}

/**
 * إنشاء معرّف قصير وأنيق للروابط (مثال: k7m2p9x)
 */
export function generateShortId(length = 7) {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  const arr = new Uint8Array(length);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < length; i++) {
    result += chars[arr[i] % chars.length];
  }
  return result;
}

/**
 * ترميز وفك ترميز الروابط الفورية (UTF-8 Base64URL) بدون حاجة لقاعدة بيانات.
 */
export function encodeInstantPayload(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeInstantPayload(token) {
  try {
    if (!token || typeof token !== "string") return null;
    let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const obj = JSON.parse(json);
    return obj && typeof obj === "object" ? obj : null;
  } catch (_) {
    return null;
  }
}

/**
 * الهروب الآمن للنصوص (للاستخدام فقط إن احتجنا innerHTML)
 */
export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * تكوين روابط الصفحات النسبية والمطلقة بشكل صحيح على GitHub Pages أو أي دومين فرعي.
 */
export function getSiteBaseUrl() {
  const { origin, pathname } = window.location;
  const dir = pathname.endsWith("/")
    ? pathname
    : pathname.slice(0, pathname.lastIndexOf("/") + 1);
  return `${origin}${dir}`;
}

export function buildWatchUrl(videoId) {
  return `${getSiteBaseUrl()}watch.html?id=${encodeURIComponent(videoId)}`;
}

export function buildYearUrl(yearId) {
  return `${getSiteBaseUrl()}index.html?year=${encodeURIComponent(yearId)}`;
}

export function buildInstantWatchUrl(payload) {
  const token = encodeInstantPayload(payload);
  return `${getSiteBaseUrl()}watch.html?v=${encodeURIComponent(token)}`;
}

/**
 * تجهيز نص رسالة مشاركة مرتّب للواتساب والتليجرام.
 */
export function buildShareMessage({ collegeTitle, title, subjectName, yearName, termLabel, typeLabel, url }) {
  const lines = [];
  if (collegeTitle) lines.push(`🎓 ${collegeTitle}`);
  if (title) lines.push(`📺 ${title}`);
  const metaParts = [yearName, termLabel, subjectName, typeLabel].filter(Boolean);
  if (metaParts.length) lines.push(`📌 ${metaParts.join(" • ")}`);
  lines.push("");
  lines.push("رابط المشاهدة:");
  lines.push(url);
  return lines.join("\n");
}

export function openWhatsAppShare(text) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

export async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {}
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
}

/**
 * تنسيق التاريخ بالعربي المختصر.
 */
export function formatDateAr(ts) {
  if (!ts) return "";
  try {
    const date = typeof ts === "number" ? new Date(ts) : new Date(ts);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
  } catch (_) {
    return "";
  }
}

/**
 * التخزين المحلي: الثيم، الفيديوهات المشاهَدة، وآخر ما تم مشاهدته.
 */
const KEYS = {
  THEME: "tdc_theme",
  WATCHED: "tdc_watched_ids",
  RECENT: "tdc_recent_videos",
  ANNOUNCEMENT_DISMISSED: "tdc_ann_dismissed"
};

export function applySavedTheme() {
  const saved = localStorage.getItem(KEYS.THEME) || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  return saved;
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try { localStorage.setItem(KEYS.THEME, next); } catch (_) {}
  return next;
}

export function getWatchedSet() {
  try {
    const arr = JSON.parse(localStorage.getItem(KEYS.WATCHED) || "[]");
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    return new Set();
  }
}

export function setWatched(videoId, watched) {
  if (!videoId) return;
  const set = getWatchedSet();
  if (watched) set.add(videoId);
  else set.delete(videoId);
  try { localStorage.setItem(KEYS.WATCHED, JSON.stringify([...set])); } catch (_) {}
}

export function isWatched(videoId) {
  return getWatchedSet().has(videoId);
}

export function pushRecentVideo(entry) {
  if (!entry || !entry.id) return;
  try {
    let list = JSON.parse(localStorage.getItem(KEYS.RECENT) || "[]");
    if (!Array.isArray(list)) list = [];
    list = list.filter((item) => item.id !== entry.id);
    list.unshift({
      id: entry.id,
      title: entry.title || "فيديو",
      subjectName: entry.subjectName || "",
      year: entry.year || 1,
      type: entry.type || "lecture",
      watchedAt: Date.now()
    });
    if (list.length > 8) list = list.slice(0, 8);
    localStorage.setItem(KEYS.RECENT, JSON.stringify(list));
  } catch (_) {}
}

export function getRecentVideos() {
  try {
    const list = JSON.parse(localStorage.getItem(KEYS.RECENT) || "[]");
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

export function isAnnouncementDismissed(text) {
  if (!text) return true;
  try {
    return sessionStorage.getItem(KEYS.ANNOUNCEMENT_DISMISSED) === text;
  } catch (_) {
    return false;
  }
}

export function dismissAnnouncement(text) {
  try {
    sessionStorage.setItem(KEYS.ANNOUNCEMENT_DISMISSED, text || "");
  } catch (_) {}
}

/**
 * رسالة Toast خفيفة موحّدة لكل الصفحات.
 */
let toastTimer = null;
export function showToast(message, variant = "info") {
  let el = document.getElementById("tdc-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "tdc-toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = `toast toast--${variant} is-visible`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-visible");
  }, 2900);
}

/**
 * تسجيل Service Worker للعمل كـ PWA (تجاهل الأخطاء في البيئة المحلية).
 */
export function registerPwa() {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}
