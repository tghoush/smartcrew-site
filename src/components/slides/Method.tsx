"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { BRANDS } from "@/lib/brands";
import { pad } from "@/lib/sections";
import { CLIPS, type Strings } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";

/* «رحلتك معنا، بأربع محطات» — خطّ زمني أفقي، لا أربعة أعمدة نصّية.
   أفقي لا عمودي: النصّ يجلس في الثلث الأدنى من الكادر، وهناك العرض متاح
   والارتفاع ليس كذلك — والخطّ الأفقي يقرأ «تقدّم» بينما العمودي يقرأ «قائمة».
   الخطّ يُرسم كحدّ علوي لكل محطة، فتتلاصق الأربعة في خيط واحد متصل، وعليه
   نقطة عند كل محطة. الخيط المضيء يمتدّ عند ظهور الشريحة محطةً بعد محطة —
   الحركة هي المعنى نفسه (رحلة تتقدّم)، لا زينة فوقه. */
export function Process() {
  const { t } = useLang();
  const steps: Array<[keyof Strings, keyof Strings]> = [
    ["step1t", "step1p"],
    ["step2t", "step2p"],
    ["step3t", "step3p"],
    ["step4t", "step4p"],
  ];

  return (
    <Slide id="process" label={t.stepsNav} media={<Media {...CLIPS.process} scene="shaft" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.stepsH}</h2>
        <ol className="tline">
          {steps.map(([title, body], i) => (
            <li className="tline__stop" key={title} style={stagger(i + 1)}>
              <span className="tline__n lat rv">{pad(i + 1)}</span>
              <span className="tline__rule" aria-hidden="true" />
              <span className="tline__text rv">
                <h3 className="h3">{t[title] as string}</h3>
                <p>{t[body] as string}</p>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Slide>
  );
}

/* شريحة العلامات التجارية — حلّت محلّ شريحة «النتائج» (قرار المالك 2026-08-10).
   الشعارات أحادية بيضاء بلون نصّ الموقع نفسه: ألوانها الأصلية تسقط على الأسود
   (ريستارت أسود على أسود = لا شيء)، والنسخة الأحادية هي ما تضعه أدلّة الهوية
   للخلفيات الداكنة أصلاً. تفاصيل التحويل في scripts/brand-logos.mjs. */
export function Brands() {
  const { t, lang } = useLang();

  return (
    <Slide
      id="outcomes"
      label={t.brandsNav}
      media={<Media {...CLIPS.outcomes} scene="matrix" />}
      /* الشريط خارج عمود المحتوى: داخله كان يقف عند 1180px بينما الشاشة
         أعرض، فيبدأ ويذوب قبل حافّتها ويترك فراغاً على أحد الجانبين.
         الشعارات شريط يعبر المشهد، فحدّه هو حدّ الشاشة لا حدّ النصّ. */
      bleed={
        /* الطقم مكرّر أربع مرات لا مرتين: طقم واحد أضيق من الشاشة العريضة،
           فيظهر فراغ يقطع الحركة. أربعة أطقم تضمن أن نصف الشريط (وهو مقدار
           الإزاحة) أعرض من أي شاشة، فلا فراغ ولا قفزة عند الدورة.
           الثلاثة المكرّرة aria-hidden — الأسماء تُقرأ مرة واحدة. */
        <div className="wall rv" style={stagger(2)}>
          <ul className="wall__track">
            {[0, 1, 2, 3].flatMap((copy) =>
              BRANDS.map((b) => (
                <li key={`${copy}-${b.file}`} aria-hidden={copy > 0 || undefined}>
                  {/* عنصر img عادي لا next/image: الشعارات PNG شفافة بأحجام
                      ثابتة صغيرة، وتحسين الصور يعيد ترميزها بلا فائدة هنا */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/brands/${b.file}.png`}
                    alt={copy === 0 ? (lang === "ar" ? b.ar : b.en) : ""}
                    loading="lazy"
                    decoding="async"
                    style={{ "--s": b.scale } as React.CSSProperties}
                  />
                </li>
              )),
            )}
          </ul>
        </div>
      }
    >
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.brandsH}</h2>
        <p className="body rv" style={stagger(1)}>{t.brandsP}</p>
      </div>
    </Slide>
  );
}

/* المقرّ — عنوان واحد وسطر واحد. الأرقام الأربعة (7+ · GDPR · ×2 · 24/7)
   أُزيلت بطلب المالك؛ نصوصها باقية في strings.ts بلا استعمال. */
export function Proof() {
  const { t } = useLang();

  return (
    <Slide id="proof" label={t.proofNav} media={<Media {...CLIPS.proof} scene="north" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.proofH}</h2>
        <p className="dek rv" style={stagger(1)}>{t.proofP}</p>
      </div>
    </Slide>
  );
}
