"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";
import { Chevron } from "../mc/Marks";

/* الشريحة الأخيرة — سؤال، ثم جواب، ثم نداء واحد لا شيء بجانبه.
   المساعد وواتساب نزلا إلى التذييل (قرار المالك 2026-08-10): كانا صفّاً
   ثالثاً من الخيارات تحت الزر، فينقسم انتباه الزائر عند اللحظة الوحيدة
   التي يجب ألّا ينقسم فيها. */
export function Contact({ onCta }: { onCta: () => void }) {
  const { t } = useLang();

  return (
    <Slide id="contact" label={t.mc.contact} media={<Media {...CLIPS.contact} scene="approach" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2 h2--cap rv rv-wipe" style={stagger(0)}>{t.offerH}</h2>
        <p className="body rv" style={stagger(1)}>{t.offerP}</p>

        <div className="contact__actions rv" style={stagger(2)}>
          <button type="button" className="btn btn--solid btn--lg" onClick={onCta}>
            <span>{t.cta}</span>
            <Chevron size={13} />
          </button>
          <span className="micro">{t.micro}</span>
        </div>
      </div>
    </Slide>
  );
}
