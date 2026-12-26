# دليل تشغيل منصة كلية التكنولوجيا والتنمية (GitHub Pages + Firebase Realtime Database)

هذا الموقع تم تعديله وربطه مباشرة بمشروعك **`new45-df757`** باستخدام **Firebase Realtime Database** (منفصل تماماً عن مشروع **Supabase** الخاص بتطبيق **TechDevCollege**).

> تمت إضافة إعدادات `firebaseConfig` بالكامل داخل `config.js`، وتحويل `db.js` ليعمل على **Realtime Database**، واستبدال `firestore.rules` بملف **`database.rules.json`**.

---

## أولاً: خطوتان فقط متبقيتان داخل Firebase قبل الدخول للوحة الإدارة

1. **تفعيل تسجيل دخول الأدمن (Authentication):**
   - من القائمة الجانبية في مشروع **`new45-df757`**: **Build ← Authentication ← Get started**.
   - اضغط **Sign-in method** ← اختر **Email/Password** ← فعّل الخيار الأول فقط واضغط **Save**.
   - ادخل تبويب **Users ← Add user** وأضف بريدك الإلكتروني (بحروف صغيرة lowercase) وكلمة مرور قوية — هذا هو حساب الدخول إلى `admin.html`.

2. **قواعد الحماية (Realtime Database Rules):**
   - الآن قاعدة البيانات في وضع التجربة المؤقت (Test Mode) وتعمل فوراً للتجربة حتى نهاية يناير 2027.
   - **بعد ما تتأكد إن الموقع شغال تمام (وضروري قبل انتهاء مدة Test Mode):**
     - افتح **Realtime Database ← Rules**.
     - انسخ محتوى ملف **`database.rules.json`**.
     - استبدل `REPLACE_WITH_YOUR_ADMIN_EMAIL` (في كل الأماكن) بنفس بريد الأدمن الذي أنشأته في الخطوة 1 (بحروف صغيرة).
     - اضغط **Publish**.
   - *(اختياري)* اكتب نفس بريد الأدمن في `ADMIN_EMAIL` داخل `config.js` كطبقة فحص إضافية في الواجهة.

---

## ثانياً: رفع الموقع على GitHub Pages (ريبو جديد ومستقل)

1. أنشئ ريبو عام جديد على GitHub باسم مثلاً **`TechDevCollege-Videos`** (منفصل عن `TechDevCollege-APK`).
2. اضغط **Add file ← Upload files** وارفع **كل الملفات** الموجودة داخل هذا الملف المضغوط مباشرة في الجذر (حتى يكون `index.html` مباشرة في الصفحة الرئيسية للريبو بدون مجلد خارجي).
3. اضغط **Commit changes**.
4. ادخل **Settings ← Pages** ← تحت **Branch** اختار **`main`** و`/ (root)` ← اضغط **Save**.
5. انتظر دقيقة أو دقيقتين حتى يظهر الرابط الأخضر أو علامة الصح في تبويب **Actions**.

> **تنبيه مهم:** لا تفتح الموقع بالضغط المزدوج من الكمبيوتر (`file://`)؛ افتحه دائماً عبر رابط **`https://...github.io/TechDevCollege-Videos/`** (أو عبر Live Server في VS Code للتجربة المحلية).

---

## ثالثاً: الروابط التي ستستخدمها وتشاركها

بعد استبدال `YOUR_USER` باسم حسابك على GitHub:

* **البوابة الرئيسية (كل الفرق):**
  `https://YOUR_USER.github.io/TechDevCollege-Videos/`
* **رابط مباشر لكل فرقة (كأنه موقع مستقل لكل سنة):**
  * الفرقة الأولى: `https://YOUR_USER.github.io/TechDevCollege-Videos/index.html?year=1`
  * الفرقة الثانية: `https://YOUR_USER.github.io/TechDevCollege-Videos/index.html?year=2`
  * الفرقة الثالثة: `https://YOUR_USER.github.io/TechDevCollege-Videos/index.html?year=3`
  * الفرقة الرابعة: `https://YOUR_USER.github.io/TechDevCollege-Videos/index.html?year=4`
* **لوحة الإدارة وإضافة الفيديوهات:**
  `https://YOUR_USER.github.io/TechDevCollege-Videos/admin.html`
* **رابط كل فيديو (يُولّد تلقائياً من اللوحة):**
  `https://YOUR_USER.github.io/TechDevCollege-Videos/watch.html?id=XXXXXXX`

---

## نصائح سريعة مهمة

* **صلاحية فيديوهات Google Drive:** لأي فيديو ترفعه على Drive، اضبط المشاركة على **أي شخص لديه الرابط (Anyone with the link) ← عارض (Viewer)** حتى يشتغل عند الطلاب.
* **تعديل فيديو بدون تغيير الرابط:** إذا غيّرت رابط الفيديو لاحقاً من تبويب **إدارة الفيديوهات ← تعديل**، يظل نفس الرابط `watch.html?id=...` الذي أرسلته للطلاب شغالاً بالنسخة الجديدة فوراً!
* **النسخ الاحتياطي:** من تبويب **مولّد روابط فوري ونسخ احتياطي** في لوحة الإدارة، حمّل ملف JSON احتياطي بين فترة وأخرى.
