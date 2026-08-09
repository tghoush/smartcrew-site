/* يضبط اعتماد كلاوديناري في .env.local بلا تحرير يدوي.
 *
 *   node scripts/set-cloudinary.mjs <API_KEY> <API_SECRET> [CLOUD_NAME]
 *
 * يتحقّق من الشكل، ثم يختبر القيمتين على خادم كلاوديناري فعلياً، ولا يكتب
 * شيئاً إلا إذا نجح الاختبار. لا يطبع السرّ ولا جزءاً منه في أي حال.
 *
 * السبب في وجوده: زرّ النسخ في لوحة كلاوديناري ينسخ القالب بقوالبه
 * (<your_api_key>)، فيسهل لصقه كما هو ثم اكتشاف الخطأ بعد عشرين رفعة فاشلة.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL("../", import.meta.url)));
const ENV = join(ROOT, ".env.local");

const fail = (msg) => { console.error("\n✖ " + msg + "\n"); process.exit(1); };
const [, , key, secret, cloudArg] = process.argv;

if (!key || !secret) {
  fail(
    "الاستعمال:\n" +
      "  node scripts/set-cloudinary.mjs <API_KEY> <API_SECRET> [CLOUD_NAME]\n\n" +
      "القيمتان من جدول API Keys في لوحة كلاوديناري — بلا أقواس < >.",
  );
}
if (/[<>]/.test(key) || /[<>]/.test(secret)) {
  fail("القيم ما زالت قوالب. انسخ الأرقام والحروف الفعلية من الجدول واحذف < > معها.");
}
if (!/^\d{10,}$/.test(key)) {
  fail(`api_key المفترض أرقام فقط (١٥ رقماً عادةً). الذي وصلني طوله ${key.length}.`);
}

/* اسم الحساب ليس سرّاً — يظهر في كل رابط عرض. نأخذه من الوسيط أو من الملف. */
let raw = "";
try { raw = await readFile(ENV, "utf8"); } catch { fail("لم أجد .env.local."); }
const cloud = cloudArg || (/@([A-Za-z0-9_-]+)\s*$/m.exec(raw)?.[1] ?? "");
if (!cloud || /[<>]/.test(cloud)) fail("لم أعرف اسم الحساب. مرّره وسيطاً ثالثاً.");

/* الاختبار الحقيقي: نداء إداري موقّع. ينجح فقط إذا كان الزوج صحيحاً. */
process.stdout.write(`اختبار الاعتماد على «${cloud}» ... `);
const auth = Buffer.from(`${key}:${secret}`).toString("base64");
const res = await fetch(
  `https://api.cloudinary.com/v1_1/${cloud}/resources/video?max_results=1`,
  { headers: { Authorization: `Basic ${auth}` } },
);

if (!res.ok) {
  console.log("فشل.");
  const body = await res.json().catch(() => ({}));
  fail(
    `كلاوديناري ردّ ${res.status}: ${body?.error?.message ?? "بلا تفصيل"}\n` +
      "  تأكّد أن المفتاح والسرّ من الصف نفسه في الجدول، وأن الحساب هو الصحيح.",
  );
}
console.log("نجح.");

/* الكتابة: نستبدل السطر إن وُجد، ونضيفه إن لم يوجد. لا نمسّ بقية الملف. */
const line = `CLOUDINARY_URL=cloudinary://${key}:${secret}@${cloud}`;
const next = /^CLOUDINARY_URL=.*$/m.test(raw)
  ? raw.replace(/^CLOUDINARY_URL=.*$/m, line)
  : raw.replace(/\s*$/, "\n") + line + "\n";

await writeFile(ENV, next, "utf8");
console.log(`كُتب CLOUDINARY_URL في .env.local (السرّ لم يُطبع).`);
console.log(`\nالتالي:\n  node scripts/upload-media.mjs --go`);
