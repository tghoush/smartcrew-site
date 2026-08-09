/* رفع مقاطع الشرائح إلى كلاوديناري.
 *
 *   node scripts/upload-media.mjs           # تجربة جافّة: يعرض ما سيُرفع بلا رفع
 *   node scripts/upload-media.mjs --go      # الرفع الفعلي
 *
 * الأسرار تُقرأ من .env.local ولا تُطبع ولا تُكتب في أي مكان. هذا الملف لا يحمل
 * مفتاحاً ولا سرّاً، فيمكن أن يدخل git بلا قلق.
 *
 * المطلوب في .env.local — إمّا السطر الواحد الذي تعرضه لوحة كلاوديناري:
 *   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
 * أو الثلاثة منفصلة:
 *   CLOUDINARY_CLOUD_NAME= / CLOUDINARY_API_KEY= / CLOUDINARY_API_SECRET=
 *
 * بعد نجاح الرفع اضبط في .env.local:
 *   NEXT_PUBLIC_MEDIA_BASE=https://res.cloudinary.com/<cloud_name>/video/upload/f_auto,q_auto
 * وحدها تنقل كل المقاطع إلى كلاوديناري. البوسترات تبقى محلية عمداً: مجموعها
 * أقل من ميغابايت، وهي ما يُحمَّل مع الصفحة فيخدمها نكست أسرع من أي CDN.
 */

import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL("../", import.meta.url)));
const MEDIA_DIR = join(ROOT, "public", "media");
const GO = process.argv.includes("--go");

/* المقاطع المستخدَمة فعلاً على الشرائح — عشر شرائح × (أفقي + عمودي).
   ما عداها في public/media مكتبة غير معروضة، فلا داعي لرفعها. */
const IN_USE = process.env.ONLY ? process.env.ONLY.split(",") : [
  "hero-robot", "hero-robot-v",
  "arc-chaos", "arc-chaos-v",
  "arc-gather", "arc-gather-v",
  "ops-front", "ops-front-v",
  "chat-wa", "chat-wa-v",
  "floor-wake", "floor-wake-v",
  "trio", "trio-v",
  "watch-wall", "watch-wall-v",
  "arc-vault", "arc-vault-v",
  "hall", "hall-v",
];

/* ---------------------------------------------------------- قراءة الأسرار */

async function loadEnv() {
  let raw = "";
  try {
    raw = await readFile(join(ROOT, ".env.local"), "utf8");
  } catch {
    fail("لم أجد .env.local بجانب package.json.");
  }

  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }

  let cloud = env.CLOUDINARY_CLOUD_NAME;
  let key = env.CLOUDINARY_API_KEY;
  let secret = env.CLOUDINARY_API_SECRET;

  /* صيغة السطر الواحد التي تعرضها لوحة كلاوديناري */
  const url = env.CLOUDINARY_URL;
  if (url) {
    const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url);
    if (!m) fail("CLOUDINARY_URL موجود لكن صيغته غير صحيحة.");
    [, key, secret, cloud] = m;
  }

  if (!cloud || !key || !secret) {
    fail(
      "ناقص. ضع في .env.local إمّا CLOUDINARY_URL، أو الثلاثة:\n" +
        "  CLOUDINARY_CLOUD_NAME=\n  CLOUDINARY_API_KEY=\n  CLOUDINARY_API_SECRET=",
    );
  }

  /* زرّ النسخ في لوحة كلاوديناري ينسخ القالب بقوالبه، فيسهل لصقه كما هو.
     نكشفها هنا بسطر واحد بدل عشرين رفعة فاشلة ورسالة غامضة من الخادم. */
  if (/[<>]/.test(key + secret + cloud)) {
    fail(
      "السطر ما زال يحمل القوالب <api_key> و<api_secret>.\n" +
        "  بدّلها بالقيمتين من جدول API Keys (واحذف < > معها)، بلا مسافات:\n" +
        "  CLOUDINARY_URL=cloudinary://١٥رقماً:السرّ@" + cloud.replace(/[<>]/g, ""),
    );
  }
  if (!/^\d{10,}$/.test(key)) {
    fail(`api_key المفترض أرقام فقط (١٥ رقماً عادةً)، والموجود طوله ${key.length} وفيه حروف.`);
  }
  return { cloud, key, secret };
}

const fail = (msg) => { console.error("\n✖ " + msg + "\n"); process.exit(1); };

/* التوقيع: البارامترات مرتّبة أبجدياً ثم SHA1 مع السرّ. السرّ لا يُطبع أبداً. */
const sign = (params, secret) =>
  createHash("sha1")
    .update(
      Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&") + secret,
    )
    .digest("hex");

/* ------------------------------------------------------------------ الرفع */

async function upload(file, { cloud, key, secret }) {
  const name = basename(file).replace(/\.(mp4|webm)$/, "");
  const publicId = `media/${name}`;
  const timestamp = Math.floor(Date.now() / 1000);

  /* overwrite: نعيد الرفع فوق نفس المعرّف بدل تكديس نسخ بأسماء عشوائية.
     invalidate: بدونها يبقى المحتوى القديم على حافة الـCDN ساعاتٍ بعد الاستبدال،
     فترى نسخةً استُبدلت فعلاً وتظنّ أن الرفع لم يعمل. */
  const signed = { invalidate: "true", overwrite: "true", public_id: publicId, timestamp };
  const form = new FormData();
  form.append("file", new Blob([await readFile(file)]), basename(file));
  form.append("api_key", key);
  form.append("timestamp", String(timestamp));
  form.append("public_id", publicId);
  form.append("overwrite", "true");
  form.append("invalidate", "true");
  form.append("signature", sign(signed, secret));

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloud}/video/upload`,
    { method: "POST", body: form },
  );
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  return body;
}

/* ------------------------------------------------------------------ التشغيل */

/* بعد الرفع نطلب كل رابط عرض مرة واحدة: كلاوديناري يشتقّ الصيغ عند أول طلب،
   فقد يردّ 423 «قيد المعالجة». الطلب المسبق يسخّنها ويثبت أنها تعمل فعلاً
   قبل أن نحوّل الموقع إليها — لا نبدّل مضيفاً على أساس أنه «يفترض أن يعمل». */
async function warm(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-1023" } });
    if (res.ok || res.status === 206) return { ok: true, status: res.status };
    if (res.status !== 423) return { ok: false, status: res.status };
    await new Promise((r) => setTimeout(r, 4000)); /* قيد الاشتقاق — ننتظر */
  }
  return { ok: false, status: 423 };
}

const creds = await loadEnv();
const BASE = `https://res.cloudinary.com/${creds.cloud}/video/upload/f_auto,q_auto`;

/* نرفع النسخة MP4 فقط لكل مشهد. كلاوديناري يخزّن الأصل بمعرّف واحد ويشتقّ
   منه أي صيغة يطلبها الرابط، فرفع WebM بنفس المعرّف كان سيمحو الـMP4 لا
   يضيف إليه — نفس الـpublic_id لا يحمل نسختين. */
const files = (await readdir(MEDIA_DIR))
  .filter((f) => f.endsWith(".mp4"))
  .filter((f) => IN_USE.includes(f.replace(/\.mp4$/, "")))
  .sort();

if (!files.length) fail("لا مقاطع MP4 مطابقة في public/media.");

console.log(`الحساب: ${creds.cloud}`);
console.log(`مشاهد للرفع: ${files.length}  (والصيغ تُشتقّ منها)\n`);

if (!GO) {
  for (const f of files) console.log("  " + f);
  console.log(`\nتجربة جافّة. أضف --go للرفع الفعلي.`);
  process.exit(0);
}

let ok = 0;
const failed = [];
for (const f of files) {
  const name = f.replace(/\.mp4$/, "");
  try {
    const r = await upload(join(MEDIA_DIR, f), creds);
    const mp4 = await warm(`${BASE}/media/${name}.mp4`);
    const webm = await warm(`${BASE}/media/${name}.webm`);
    const mark = mp4.ok && webm.ok ? "✔" : "!";
    console.log(
      `  ${mark} ${name.padEnd(16)} رُفع ${String(Math.round(r.bytes / 1024)).padStart(5)}KB   ` +
        `mp4:${mp4.status} webm:${webm.status}`,
    );
    if (mp4.ok && webm.ok) ok++; else failed.push(name);
  } catch (e) {
    console.log(`  ✖ ${name.padEnd(16)} ${e.message}`);
    failed.push(name);
  }
}

console.log(`\nجاهز وموثوق: ${ok} من ${files.length}.`);
if (failed.length) console.log(`لم تكتمل: ${failed.join(", ")}`);
else console.log(`\nالخطوة الأخيرة — في .env.local:\n  NEXT_PUBLIC_MEDIA_BASE=${BASE}`);
