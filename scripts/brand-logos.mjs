/* تحويل شعارات العملاء إلى نسخة أحادية بيضاء على شفاف — لصفّ العلامات
   على أسود الموقع.

   لماذا «الإضاءة تصير شفافية» بدل «قصّ الخلفية ثم تلوين»:
   الشعارات هنا فيها فراغات داخلية بيضاء تصنع الشكل نفسه — الفتحة في قمة
   جبل «مُمكِن»، وفراغات أجنحة نحلة ريقال، وحرفا RB داخل جوهرة ريقال بيوتي.
   أداة «إزالة الخلفية» تحذف المحيط فقط فتُصمت هذه الفراغات، ويصير الشعار
   كتلة بيضاء صمّاء. أما ربط الشفافية بالإضاءة فيجعل كل ما هو فاتح شفافاً
   أينما كان — في الخارج وفي الداخل سواء — فتظهر الفراغات سوداء تلقائياً،
   وهو بالضبط الـknockout المطلوب، بلا قناع يدوي لكل شعار.

   والحبر يخرج بلون --white نفسه (#F0F0FA) لا أبيض صافياً: الشعار يجلس
   بجانب نصّ الصفحة، ودرجتان مختلفتان من الأبيض تُرى فوراً. */

import sharp from "sharp";
import { readdir, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, parse } from "node:path";

/* المصادر خارج public عمداً: كل ما في public يُنشر على النطاق، وملفات
   الشعارات الأصلية بخلفياتها البيضاء وزنها أضعاف الناتج ولا يطلبها أحد.
   تبقى في المستودع لأن إعادة التوليد تحتاجها — لا تُحذف. */
const RAW = "brand-assets/raw";
const OUT = "public/brands";
const PREVIEW = "brand-assets/preview.html";
const INK = { r: 240, g: 240, b: 250 };

/* حدّ التشابه مع لون الخلفية. سخيّ عمداً: ملفان JPEG، وضغطهما يترك حول
   الحواف بكسلات مغبّشة تصير هالة رمادية لو شُدّدنا. */
const BG_TOL = 46;
/* أي شفافية أقل من هذا تُصفّر — تكنس ما تبقّى من الهالة */
const ALPHA_FLOOR = 0.06;

const toLinear = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (r, g, b) =>
  0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

/* لون الخلفية = وسيط زوايا الصورة الأربع، لا الزاوية الواحدة: زاوية واحدة
   فيها بكسل شاذّ تكفي لتخريب الصورة كلها. */
function sampleBg(data, W, H, ch) {
  const pts = [];
  const S = 6;
  for (const [x0, y0] of [[0, 0], [W - S, 0], [0, H - S], [W - S, H - S]]) {
    for (let y = y0; y < y0 + S; y++) {
      for (let x = x0; x < x0 + S; x++) {
        const i = (y * W + x) * ch;
        pts.push([data[i], data[i + 1], data[i + 2], data[i + 3]]);
      }
    }
  }
  const med = (k) => {
    const v = pts.map((p) => p[k]).sort((a, b) => a - b);
    return v[v.length >> 1];
  };
  return { r: med(0), g: med(1), b: med(2), a: med(3) };
}

async function convert(inPath, name) {
  const { data, info } = await sharp(inPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: ch } = info;

  const bg = sampleBg(data, W, H, ch);
  const bgTransparent = bg.a < 16;
  const bgL = bgTransparent ? 1 : lum(bg.r, bg.g, bg.b);

  /* أغمق حبر في الصورة — إليه تُعاير الشفافية، فيخرج كل شعار معتماً تماماً
     في أغمق نقطة فيه مهما كان لونه الأصلي (أسود ريستارت وأحمر أروفا سواء). */
  let minL = bgL;
  for (let i = 0; i < data.length; i += ch) {
    if (data[i + 3] < 16) continue;
    const d = Math.hypot(data[i] - bg.r, data[i + 1] - bg.g, data[i + 2] - bg.b);
    if (!bgTransparent && d < BG_TOL) continue;
    const L = lum(data[i], data[i + 1], data[i + 2]);
    if (L < minL) minL = L;
  }
  const span = Math.max(bgL - minL, 0.01);

  const out = Buffer.alloc(W * H * 4);
  let x0 = W, y0 = H, x1 = -1, y1 = -1, ink = 0;

  for (let p = 0, i = 0; i < data.length; i += ch, p++) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    let alpha = 0;
    if (a >= 16) {
      const d = Math.hypot(r - bg.r, g - bg.g, b - bg.b);
      if (bgTransparent || d >= BG_TOL) {
        alpha = Math.min(1, Math.max(0, (bgL - lum(r, g, b)) / span));
        /* شفافية المصدر تضرب النتيجة — حواف ناعمة تبقى ناعمة */
        alpha *= a / 255;
      }
    }
    if (alpha < ALPHA_FLOOR) alpha = 0;

    const o = p * 4;
    out[o] = INK.r; out[o + 1] = INK.g; out[o + 2] = INK.b;
    out[o + 3] = Math.round(alpha * 255);

    if (alpha > 0) {
      ink += alpha;
      const x = p % W, y = (p / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }

  if (x1 < 0) throw new Error(`${name}: لم يُعثر على أي حبر`);

  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  /* سقف الارتفاع: أطول عرض للشعار على الشاشة ‎62px × 1.25‎ ≈ ‎78px‎، وعلى شاشة
     بكثافة ‎3×‎ يلزمه ‎234px‎. المصادر تصل بارتفاع ‎1646px‎ — أي سبعة أضعاف ما
     يُرى، تُنقل وتُخزَّن ولا يستفيد منها بكسل واحد. ‎320px‎ يترك هامشاً فوق
     أعلى كثافة معروفة ويهبط بوزن المجلد إلى العُشر. */
  const MAX_H = 320;
  let pipe = sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: x0, top: y0, width: w, height: h });
  if (h > MAX_H) pipe = pipe.resize({ height: MAX_H, fit: "inside", kernel: "lanczos3" });
  await pipe.png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(join(OUT, `${name}.png`));

  return { name, w, h, ink: Math.round(ink), ratio: +(w / h).toFixed(3) };
}

const NAMES = {
  "aruva": "aruva",
  "logo variations-36": "elixir",
  "mumken": "mumkin",
  "regal ar logo": "regal-honey",
  "restart": "restart",
  "regal beauty": "regal-beauty",
};

await mkdir(OUT, { recursive: true });
const files = (await readdir(RAW)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
const report = [];

for (const f of files) {
  const key = parse(f).name.toLowerCase();
  const name = NAMES[key] ?? key.replace(/[^a-z0-9]+/g, "-");
  try {
    const r = await convert(join(RAW, f), name);
    report.push(r);
    console.log(`✓ ${f}  →  ${name}.png   ${r.w}×${r.h}  ink=${r.ink}`);
  } catch (e) {
    console.error(`✗ ${f}: ${e.message}`);
  }
}

/* التسوية البصرية: لا بالارتفاع ولا بالعرض — بمساحة الحبر بعد العرض.
   شعار عريض من كلمة واحدة وشعار طولي مركّب لهما نفس الارتفاع يبدوان
   مختلفَي الوزن تماماً؛ تساوي مساحة الحبر هو ما يجعل الصفّ يبدو مرصوفاً
   بيد واحدة.

   والقياس بنسبة التغطية (حبر ÷ مساحة الإطار) لا ببكسلات المصدر: الملفات
   وصلت بدقّات متباينة (515 بكسل مقابل 2488)، فحساب البكسلات الخام كان
   يعطي «مُمكِن» معامل 3.6 لأن ملفه أصغر — وهذا رقم عن حجم الملف لا عن
   وزن الشعار.

   شعار مرسوم بارتفاع h يشغل عرضاً = ratio·h، فمساحة حبره = تغطية·ratio·h².
   لتتساوى المساحات: h ∝ 1/√(تغطية·ratio). */
for (const r of report) {
  r.cover = +(r.ink / (r.w * r.h)).toFixed(4);
  r._k = 1 / Math.sqrt(r.cover * r.ratio);
}
const mean = report.reduce((s, r) => s + r._k, 0) / report.length;
for (const r of report) {
  /* حدّ ±25%: التسوية الحسابية اقتراح لا حكم — تجاوزه يجعل شعاراً يبتلع
     الصفّ أو يتلاشى فيه، والعين ترفض ما يقبله الحساب. */
  r.scale = +Math.min(1.25, Math.max(0.75, r._k / mean)).toFixed(3);
  delete r._k;
}

await writeFile(join(OUT, "logos.json"), JSON.stringify(report, null, 2), "utf-8");

/* صفحة مراجعة قائمة بذاتها: الصور مضمّنة كـdata URI فتُفتح بأي متصفح بلا
   خادم، وتعيش خارج public فلا تُنشر مع الموقع. */
const embedded = [];
for (const r of report) {
  const b64 = (await readFile(join(OUT, `${r.name}.png`))).toString("base64");
  embedded.push({ ...r, src: `data:image/png;base64,${b64}` });
}
await writeFile(
  PREVIEW,
  `<!doctype html><meta charset="utf-8"><title>SmartCrew — معاينة شعارات العملاء</title>
<style>
 :root{--black:#000;--white:#F0F0FA;--faint:rgba(240,240,250,.38);--line:rgba(240,240,250,.16)}
 *{box-sizing:border-box}
 body{margin:0;background:var(--black);color:var(--white);font:14px/1.6 system-ui,sans-serif;padding:44px 40px 80px;direction:rtl}
 h1{font-size:15px;margin:0 0 4px}
 p.note{color:var(--faint);font-size:12px;margin:0 0 8px}
 h2{font-size:11px;letter-spacing:.14em;color:var(--faint);font-weight:500;margin:50px 0 20px;padding-bottom:9px;border-bottom:1px solid var(--line)}
 .wall{display:flex;flex-wrap:wrap;align-items:center;gap:26px 56px}
 .wall img{display:block;height:calc(56px * var(--s,1));width:auto;max-width:250px;object-fit:contain}
 .flat img{height:56px}
 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
 .cell{border:1px solid var(--line);border-radius:4px;padding:28px 18px 12px;display:grid;justify-items:center;gap:16px;min-height:160px;align-content:center}
 .cell img{max-height:74px;max-width:100%;width:auto}
 .cell b{font-size:10px;letter-spacing:.1em;color:var(--faint);font-weight:500;direction:ltr}
</style>
<h1>شعارات العملاء — نسخة أحادية بيضاء على أسود الموقع</h1>
<p class="note">الحبر #F0F0FA، نفس لون نصّ الموقع. الفراغات الداخلية شفافة فيظهر السواد خلالها.</p>
<h2>١ · بعد التسوية البصرية — هذا ما يُركّب على الشريحة</h2>
<div class="wall">${embedded.map((r) => `<img src="${r.src}" alt="${r.name}" style="--s:${r.scale}">`).join("")}</div>
<h2>٢ · بارتفاع واحد بلا تسوية — للمقارنة</h2>
<div class="wall flat">${embedded.map((r) => `<img src="${r.src}" alt="${r.name}">`).join("")}</div>
<h2>٣ · كل شعار مكبّراً — لفحص الفراغات الداخلية والحواف</h2>
<div class="grid">${embedded
    .map((r) => `<div class="cell"><img src="${r.src}" alt="${r.name}"><b>${r.name} · ${r.w}×${r.h} · ×${r.scale}</b></div>`)
    .join("")}</div>`,
  "utf-8",
);

console.log(`\n✓ ${PREVIEW}`);
console.log(JSON.stringify(report, null, 2));
