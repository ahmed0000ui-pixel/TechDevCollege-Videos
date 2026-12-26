/**
 * طبقة البيانات والمصادقة (Firebase Realtime Database + Firebase Auth)
 * منفصلة تماماً عن Supabase الخاص بالتطبيق، مع وضع معاينة محلي (Demo Mode)
 * يعمل تلقائياً قبل إضافة بيانات Firebase في ملف config.js.
 */

import { SITE_CONFIG, isFirebaseConfigured } from "./config.js";
import { generateShortId } from "./player-utils.js";

const DEMO_STORE_KEY = "tdc_demo_db_v1";
const CACHE_PREFIX = "tdc_cache_v2_";
const CACHE_TTL_MS = 60 * 1000; // دقيقة واحدة لتقليل قراءات قاعدة البيانات

export const STARTER_TRACKS = [
  { id: "general", name: "عام (مشترك)", order: 1 },
  { id: "admin-fin", name: "الإدارة والمالية", order: 2 }
];

function buildInitialDemoData() {
  const now = Date.now();
  return {
    tracks: [...STARTER_TRACKS],
    subjects: [
      { id: "econ-1", name: "مبادئ الاقتصاد", year: 1, trackId: "admin-fin", term: 1, order: 1 },
      { id: "mgmt-1", name: "مبادئ الإدارة", year: 1, trackId: "admin-fin", term: 1, order: 2 },
      { id: "acc-2", name: "محاسبة متوسطة", year: 2, trackId: "admin-fin", term: 1, order: 1 }
    ],
    videos: [
      {
        id: "demo01",
        title: "المحاضرة الأولى — مقدمة ومفاهيم الدخل القومي (نموذج تجريبي)",
        url: "https://drive.google.com/file/d/1mdiE6amf3sdD9P8lTNFE3krAtvxlGkr-/view?usp=sharing",
        year: 1,
        trackId: "admin-fin",
        term: 1,
        subjectId: "econ-1",
        type: "lecture",
        order: 1,
        description: "هذا فيديو تجريبي معروض تلقائياً قبل ربط Firebase. بعد ربط Firebase من ملف config.js ستظهر محاضراتك الحقيقية فقط.",
        attachments: [],
        published: true,
        showWatermark: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    settings: {
      siteTitle: SITE_CONFIG.SITE_TITLE,
      siteSubtitle: SITE_CONFIG.SITE_SUBTITLE,
      appDownloadUrl: SITE_CONFIG.APP_DOWNLOAD_URL,
      allowYouTube: SITE_CONFIG.ALLOW_YOUTUBE,
      showWatermark: SITE_CONFIG.SHOW_WATERMARK,
      watermarkText: SITE_CONFIG.WATERMARK_TEXT,
      announcementEnabled: false,
      announcementText: "",
      announcementUrl: ""
    }
  };
}

function readDemoStore() {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (_) {}
  const initial = buildInitialDemoData();
  writeDemoStore(initial);
  return initial;
}

function writeDemoStore(data) {
  try {
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(data));
  } catch (_) {}
}

export function isDemoMode() {
  return !isFirebaseConfigured();
}

// كاش خفيف في sessionStorage لتقليل الاستعلامات
function readCache(key) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts < CACHE_TTL_MS) return data;
  } catch (_) {}
  return null;
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch (_) {}
}

export function clearDataCache() {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith(CACHE_PREFIX))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch (_) {}
}

function isSafeKey(id) {
  return Boolean(id) && !/[.#$\[\]/]/.test(String(id));
}

function isPermissionDeniedError(err) {
  const code = String(err?.code || "").toUpperCase();
  const msg = String(err?.message || "").toUpperCase();
  return code.includes("PERMISSION_DENIED") || msg.includes("PERMISSION_DENIED");
}

function normalizeAttachments(raw) {
  const arr = Array.isArray(raw)
    ? raw
    : (raw && typeof raw === "object" ? Object.values(raw) : []);
  return arr
    .filter((a) => a && a.url && a.label)
    .map((a) => ({ label: String(a.label).trim(), url: String(a.url).trim() }));
}

function normalizeVideo(id, raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    ...raw,
    id,
    year: Number(raw.year) || 1,
    term: Number(raw.term) || 1,
    order: Number(raw.order) || 1,
    attachments: normalizeAttachments(raw.attachments),
    published: raw.published !== false,
    showWatermark: raw.showWatermark !== false,
    createdAt: Number(raw.createdAt) || 0,
    updatedAt: Number(raw.updatedAt) || 0
  };
}

function snapToList(snap) {
  if (!snap || !snap.exists()) return [];
  const val = snap.val();
  if (!val || typeof val !== "object") return [];
  return Object.entries(val)
    .filter(([, item]) => item && typeof item === "object")
    .map(([id, item]) => ({ id, ...item }));
}

// تحميل Firebase SDK ديناميكياً عند الحاجة فقط
let fbPromise = null;

async function getFirebase() {
  if (isDemoMode()) return null;
  if (fbPromise) return fbPromise;

  fbPromise = (async () => {
    const ver = SITE_CONFIG.FIREBASE_SDK_VERSION || "10.12.2";
    const base = `https://www.gstatic.com/firebasejs/${ver}`;
    const [appMod, rtdbMod, authMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-database.js`),
      import(`${base}/firebase-auth.js`)
    ]);

    const app = appMod.getApps().length
      ? appMod.getApp()
      : appMod.initializeApp(SITE_CONFIG.FIREBASE);

    const db = rtdbMod.getDatabase(app, SITE_CONFIG.FIREBASE.databaseURL);
    const auth = authMod.getAuth(app);

    return { app, db, auth, rtdb: rtdbMod, authMod };
  })();

  return fbPromise;
}

// ======================== الإعدادات ========================
export async function getSettings(forceRefresh = false) {
  const defaults = {
    siteTitle: SITE_CONFIG.SITE_TITLE,
    siteSubtitle: SITE_CONFIG.SITE_SUBTITLE,
    appDownloadUrl: SITE_CONFIG.APP_DOWNLOAD_URL,
    allowYouTube: SITE_CONFIG.ALLOW_YOUTUBE,
    showWatermark: SITE_CONFIG.SHOW_WATERMARK,
    watermarkText: SITE_CONFIG.WATERMARK_TEXT,
    announcementEnabled: false,
    announcementText: "",
    announcementUrl: ""
  };

  if (isDemoMode()) {
    const store = readDemoStore();
    return { ...defaults, ...(store.settings || {}) };
  }

  if (!forceRefresh) {
    const cached = readCache("settings");
    if (cached) return { ...defaults, ...cached };
  }

  const fb = await getFirebase();
  try {
    const snap = await fb.rtdb.get(fb.rtdb.ref(fb.db, "settings/site"));
    const data = snap.exists() && snap.val() && typeof snap.val() === "object" ? snap.val() : {};
    writeCache("settings", data);
    return { ...defaults, ...data };
  } catch (_) {
    return defaults;
  }
}

export async function saveSettings(newSettings) {
  clearDataCache();
  if (isDemoMode()) {
    const store = readDemoStore();
    store.settings = { ...(store.settings || {}), ...newSettings };
    writeDemoStore(store);
    return store.settings;
  }
  const fb = await getFirebase();
  await fb.rtdb.update(fb.rtdb.ref(fb.db, "settings/site"), {
    ...newSettings,
    updatedAt: Date.now()
  });
  return newSettings;
}

// ======================== الشُعَب (Tracks) ========================
export async function getTracks(forceRefresh = false) {
  if (isDemoMode()) {
    const list = [...(readDemoStore().tracks || [])];
    return list.sort((a, b) => (a.order || 99) - (b.order || 99));
  }

  if (!forceRefresh) {
    const cached = readCache("tracks");
    if (cached) return cached;
  }

  const fb = await getFirebase();
  const snap = await fb.rtdb.get(fb.rtdb.ref(fb.db, "tracks"));
  const list = snapToList(snap);
  list.sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99) || String(a.name || "").localeCompare(String(b.name || ""), "ar"));
  writeCache("tracks", list);
  return list;
}

export async function saveTrack(track, id = null) {
  clearDataCache();
  const docId = id && isSafeKey(id) ? String(id) : generateShortId(6);
  const payload = {
    name: String(track.name || "").trim(),
    order: Number(track.order) || 1
  };
  if (isDemoMode()) {
    const store = readDemoStore();
    const idx = store.tracks.findIndex((t) => t.id === docId);
    if (idx >= 0) store.tracks[idx] = { id: docId, ...payload };
    else store.tracks.push({ id: docId, ...payload });
    writeDemoStore(store);
    return { id: docId, ...payload };
  }
  const fb = await getFirebase();
  await fb.rtdb.set(fb.rtdb.ref(fb.db, `tracks/${docId}`), payload);
  return { id: docId, ...payload };
}

export async function deleteTrack(id) {
  clearDataCache();
  if (!isSafeKey(id)) return;
  if (isDemoMode()) {
    const store = readDemoStore();
    store.tracks = store.tracks.filter((t) => t.id !== id);
    writeDemoStore(store);
    return;
  }
  const fb = await getFirebase();
  await fb.rtdb.remove(fb.rtdb.ref(fb.db, `tracks/${id}`));
}

// ======================== المواد (Subjects) ========================
export async function getSubjects(forceRefresh = false) {
  if (isDemoMode()) {
    const list = [...(readDemoStore().subjects || [])];
    return list.sort((a, b) => (a.year || 1) - (b.year || 1) || (a.term || 1) - (b.term || 1) || (a.order || 99) - (b.order || 99));
  }

  if (!forceRefresh) {
    const cached = readCache("subjects");
    if (cached) return cached;
  }

  const fb = await getFirebase();
  const snap = await fb.rtdb.get(fb.rtdb.ref(fb.db, "subjects"));
  const list = snapToList(snap);
  list.sort((a, b) =>
    (Number(a.year) || 1) - (Number(b.year) || 1) ||
    (Number(a.term) || 1) - (Number(b.term) || 1) ||
    (Number(a.order) || 99) - (Number(b.order) || 99) ||
    String(a.name || "").localeCompare(String(b.name || ""), "ar")
  );
  writeCache("subjects", list);
  return list;
}

export async function saveSubject(subject, id = null) {
  clearDataCache();
  const docId = id && isSafeKey(id) ? String(id) : generateShortId(6);
  const payload = {
    name: String(subject.name || "").trim(),
    year: Number(subject.year) || 1,
    trackId: String(subject.trackId || "general"),
    term: Number(subject.term) || 1,
    order: Number(subject.order) || 1
  };
  if (isDemoMode()) {
    const store = readDemoStore();
    const idx = store.subjects.findIndex((s) => s.id === docId);
    if (idx >= 0) store.subjects[idx] = { id: docId, ...payload };
    else store.subjects.push({ id: docId, ...payload });
    writeDemoStore(store);
    return { id: docId, ...payload };
  }
  const fb = await getFirebase();
  await fb.rtdb.set(fb.rtdb.ref(fb.db, `subjects/${docId}`), payload);
  return { id: docId, ...payload };
}

export async function deleteSubject(id) {
  clearDataCache();
  if (!isSafeKey(id)) return;
  if (isDemoMode()) {
    const store = readDemoStore();
    store.subjects = store.subjects.filter((s) => s.id !== id);
    writeDemoStore(store);
    return;
  }
  const fb = await getFirebase();
  await fb.rtdb.remove(fb.rtdb.ref(fb.db, `subjects/${id}`));
}

// ======================== الفيديوهات (Videos) ========================
function sortVideos(list) {
  return list.sort((a, b) =>
    (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
  );
}

export function sortSubjectPlaylist(list) {
  return [...list].sort((a, b) =>
    (Number(a.order) || 999) - (Number(b.order) || 999) ||
    (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0)
  );
}

export async function getVideos({ includeUnpublished = false, forceRefresh = false } = {}) {
  const cacheKey = includeUnpublished ? "videos_all" : "videos_pub";

  if (isDemoMode()) {
    let list = [...(readDemoStore().videos || [])].map((v) => normalizeVideo(v.id, v)).filter(Boolean);
    if (!includeUnpublished) list = list.filter((v) => v.published !== false);
    return sortVideos(list);
  }

  if (!forceRefresh) {
    const cached = readCache(cacheKey);
    if (cached) return cached;
  }

  const fb = await getFirebase();
  const videosRef = fb.rtdb.ref(fb.db, "videos");
  // الطلاب يطلبون فقط المنشور ليتطابق مع Realtime Database Rules (مفهرس على published)
  const q = includeUnpublished
    ? videosRef
    : fb.rtdb.query(videosRef, fb.rtdb.orderByChild("published"), fb.rtdb.equalTo(true));

  const snap = await fb.rtdb.get(q);
  const list = snapToList(snap).map((item) => normalizeVideo(item.id, item)).filter(Boolean);
  sortVideos(list);
  writeCache(cacheKey, list);
  return list;
}

export async function getVideoById(id) {
  if (!isSafeKey(id)) return null;
  if (isDemoMode()) {
    const store = readDemoStore();
    const found = (store.videos || []).find((v) => v.id === id);
    return found ? normalizeVideo(found.id, found) : null;
  }
  const fb = await getFirebase();
  try {
    const snap = await fb.rtdb.get(fb.rtdb.ref(fb.db, `videos/${id}`));
    if (!snap.exists()) return null;
    return normalizeVideo(snap.key || id, snap.val());
  } catch (err) {
    if (isPermissionDeniedError(err)) return null;
    throw err;
  }
}

export async function saveVideo(videoData, existingId = null) {
  clearDataCache();
  const docId = existingId && isSafeKey(existingId) ? String(existingId) : generateShortId(7);
  const now = Date.now();
  const payload = {
    title: String(videoData.title || "").trim(),
    url: String(videoData.url || "").trim(),
    year: Number(videoData.year) || 1,
    trackId: String(videoData.trackId || "general"),
    term: Number(videoData.term) || 1,
    subjectId: String(videoData.subjectId || ""),
    type: String(videoData.type || "lecture"),
    order: Number(videoData.order) || 1,
    description: String(videoData.description || "").trim(),
    attachments: normalizeAttachments(videoData.attachments),
    published: videoData.published !== false,
    showWatermark: videoData.showWatermark !== false,
    createdAt: Number(videoData.createdAt) || now,
    updatedAt: now
  };

  if (isDemoMode()) {
    const store = readDemoStore();
    const idx = store.videos.findIndex((v) => v.id === docId);
    if (idx >= 0) store.videos[idx] = { id: docId, ...payload };
    else store.videos.unshift({ id: docId, ...payload });
    writeDemoStore(store);
    return { id: docId, ...payload };
  }

  const fb = await getFirebase();
  await fb.rtdb.set(fb.rtdb.ref(fb.db, `videos/${docId}`), payload);
  return { id: docId, ...payload };
}

export async function deleteVideo(id) {
  clearDataCache();
  if (!isSafeKey(id)) return;
  if (isDemoMode()) {
    const store = readDemoStore();
    store.videos = store.videos.filter((v) => v.id !== id);
    writeDemoStore(store);
    return;
  }
  const fb = await getFirebase();
  await fb.rtdb.remove(fb.rtdb.ref(fb.db, `videos/${id}`));
}

// ======================== المصادقة (Admin Auth) ========================
function formatAuthError(err) {
  const code = String(err?.code || "");
  if (code === "auth/operation-not-allowed" || code === "auth/configuration-not-found") {
    return "تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase. فعّله من: Authentication ← Sign-in method ← Email/Password.";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة (تأكد أنك أضفت حساب الأدمن في Authentication ← Users).";
  }
  if (code === "auth/invalid-email") {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }
  if (code === "auth/too-many-requests") {
    return "محاولات كثيرة متتالية، انتظر قليلاً ثم حاول مرة أخرى.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذر الاتصال بالسيرفر، تأكد من اتصال الإنترنت.";
  }
  return err?.message || "بيانات الدخول غير صحيحة.";
}

export async function loginAdmin(email, password) {
  if (isDemoMode()) {
    return { email: email || "demo@local", isDemo: true };
  }
  const fb = await getFirebase();
  try {
    const cred = await fb.authMod.signInWithEmailAndPassword(fb.auth, email.trim(), password);
    if (SITE_CONFIG.ADMIN_EMAIL && cred.user.email !== SITE_CONFIG.ADMIN_EMAIL) {
      await fb.authMod.signOut(fb.auth);
      throw new Error("هذا الحساب غير مصرح له بإدارة المنصة.");
    }
    return cred.user;
  } catch (err) {
    throw new Error(formatAuthError(err));
  }
}

export async function logoutAdmin() {
  if (isDemoMode()) return;
  const fb = await getFirebase();
  await fb.authMod.signOut(fb.auth);
}

export async function onAdminAuthChange(callback) {
  if (isDemoMode()) {
    callback({ email: "demo@local", isDemo: true });
    return () => {};
  }
  const fb = await getFirebase();
  return fb.authMod.onAuthStateChanged(fb.auth, (user) => {
    if (user && SITE_CONFIG.ADMIN_EMAIL && user.email !== SITE_CONFIG.ADMIN_EMAIL) {
      callback(null);
    } else {
      callback(user);
    }
  });
}

// ======================== النسخ الاحتياطي ========================
export async function exportAllData() {
  const [tracks, subjects, videos, settings] = await Promise.all([
    getTracks(true),
    getSubjects(true),
    getVideos({ includeUnpublished: true, forceRefresh: true }),
    getSettings(true)
  ]);
  return {
    exportedAt: new Date().toISOString(),
    version: 2,
    backend: "firebase-rtdb",
    tracks,
    subjects,
    videos,
    settings
  };
}

export async function importAllData(jsonObj) {
  if (!jsonObj || typeof jsonObj !== "object") {
    throw new Error("ملف النسخة الاحتياطية غير صالح.");
  }
  if (Array.isArray(jsonObj.tracks)) {
    for (const t of jsonObj.tracks) {
      if (t && t.name) await saveTrack(t, t.id || null);
    }
  }
  if (Array.isArray(jsonObj.subjects)) {
    for (const s of jsonObj.subjects) {
      if (s && s.name) await saveSubject(s, s.id || null);
    }
  }
  if (Array.isArray(jsonObj.videos)) {
    for (const v of jsonObj.videos) {
      if (v && v.title && v.url) await saveVideo(v, v.id || null);
    }
  }
  if (jsonObj.settings && typeof jsonObj.settings === "object") {
    await saveSettings(jsonObj.settings);
  }
  clearDataCache();
}
