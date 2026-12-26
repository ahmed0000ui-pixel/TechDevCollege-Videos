/**
 * إعدادات منصة كلية التكنولوجيا والتنمية (TechDevCollege Videos)
 * -------------------------------------------------------------
 * مربوط بمشروع Firebase Realtime Database: new45-df757
 * (منفصل تماماً عن Supabase الخاص بالتطبيق).
 *
 * ملاحظة: لرفع الموقع على GitHub Pages، ارفع كل الملفات في جذر الريبو مباشرة.
 */

export const SITE_CONFIG = {
  // الاسم الرئيسي والشعار النصي
  SITE_TITLE: "كلية التكنولوجيا والتنمية",
  SITE_SUBTITLE: "منصة المحاضرات والفيديوهات الدراسية",

  // رابط تحميل تطبيق الكلية (اتركه فارغاً "" لإخفاء الزر)
  APP_DOWNLOAD_URL: "https://github.com/ahmed0000ui-pixel/TechDevCollege-APK/releases/latest",

  // السماح بروابط يوتيوب (غيّرها إلى false إذا أردت منع روابط يوتيوب)
  ALLOW_YOUTUBE: true,

  // العلامة المائية الخفيفة أعلى زاوية المشغل (لا تعيق أزرار التحكم)
  SHOW_WATERMARK: true,
  WATERMARK_TEXT: "كلية التكنولوجيا والتنمية",

  // الفرق الدراسية الافتراضية
  YEARS: [
    { id: 1, name: "الفرقة الأولى", short: "أولى", desc: "محاضرات وسكاشن ومراجعات الفرقة الأولى" },
    { id: 2, name: "الفرقة الثانية", short: "ثانية", desc: "محاضرات وسكاشن ومراجعات الفرقة الثانية" },
    { id: 3, name: "الفرقة الثالثة", short: "ثالثة", desc: "محاضرات وسكاشن ومراجعات الفرقة الثالثة" },
    { id: 4, name: "الفرقة الرابعة", short: "رابعة", desc: "محاضرات وسكاشن ومراجعات الفرقة الرابعة" }
  ],

  // بريد الأدمن (اختياري كطبقة فحص إضافية في الواجهة بجانب قواعد Realtime Database Rules)
  ADMIN_EMAIL: "",

  // إعدادات Firebase (مشروع new45-df757 + Realtime Database)
  FIREBASE: {
    apiKey: "AIzaSyD_Mkl23_Iq2vj7f6oL5LmN_RTtk6m70Zs",
    authDomain: "new45-df757.firebaseapp.com",
    databaseURL: "https://new45-df757-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "new45-df757",
    storageBucket: "new45-df757.firebasestorage.app",
    messagingSenderId: "86047334049",
    appId: "1:86047334049:web:62787e7bd41e59bb239ae0",
    measurementId: "G-9M6T20WF6G"
  },

  // إصدار حزمة Firebase SDK المستخدم من CDN (يمكنك تحديثه إذا رغبت)
  FIREBASE_SDK_VERSION: "10.12.2"
};

/**
 * يتحقق مما إذا كانت بيانات Firebase Realtime Database مضافة فعلياً أم لا.
 */
export function isFirebaseConfigured() {
  const fb = SITE_CONFIG.FIREBASE || {};
  return Boolean(
    fb.apiKey &&
    fb.projectId &&
    fb.databaseURL &&
    !String(fb.apiKey).includes("REPLACE_ME") &&
    !String(fb.projectId).includes("REPLACE_ME") &&
    !String(fb.databaseURL).includes("REPLACE_ME")
  );
}
