"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";
import { Chevron } from "../mc/Marks";

export function Hero({ onCta }: { onCta: () => void }) {
  const { t } = useLang();

  return (
    <Slide
      id="home"
      label={t.brandName}
      /* الفيديو خلفية محضة — بلا alt فيصير aria-hidden، ولا يُقرأ على الشاشة القارئة.
         و«horizon» يبقى تحته كطبقة أخيرة لو تعذّر تحميل الفيديو والبوستر معاً. */
      media={
        <Media {...CLIPS.home} scene="horizon" />
      }
    >
      {/* الهيرو بعد التقصير (قرار صاحب المشروع 2026-08-09): سطر واحد ونداء واحد.
          حُذف من هنا: فقرة الشرح · شريط الوسوم الثلاثة · السطر الدقيق تحت الزر ·
          سطر «مقرّنا فولفسبورغ». نصوصها محفوظة كاملة في
          docs/archive/strings-2026-08-09-before-shortening.ts.bak وما زالت في
          strings.ts بلا استعمال — لا شيء ضاع. */}
      <div className="stack stack--wide">
        <h1 className="dsp h1 hero__h1">
          <span className="rv rv-wipe" style={{ ...stagger(0), display: "block" }}>{t.h1a}</span>
          {/* السطران بنفس اللون والوزن تماماً — كان الثاني بلون --dim
              فبدا باهتاً كأنه هامش (تصحيح المالك 2026-08-10) */}
          <span className="rv rv-wipe" style={{ ...stagger(1), display: "block" }}>{t.h1b}</span>
        </h1>

        <div className="hero__cta rv" style={stagger(2)}>
          <button type="button" className="btn btn--solid btn--lg" onClick={onCta}>
            <span>{t.cta}</span>
            <Chevron size={13} />
          </button>
        </div>

        {/* مؤشّر التمرير ليس نصّاً تسويقياً بل دلالة تنقّل — أبقيته، وأزيله بكلمة */}
        <div className="hero__foot rv" style={stagger(3)}>
          <span className="cue">
            <span className="cue__line" aria-hidden="true" />
            <span className="label">{t.mc.scroll}</span>
          </span>
        </div>
      </div>
    </Slide>
  );
}
