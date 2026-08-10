"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";

/* الشريحة الثانية — سطران عريضان، لا أكثر (قرار المالك 2026-08-10).
   الوعد أولاً «نضاعف إنتاج وفاعلية فريقك»، ثم الوسيلة «بوكلاء مصمَّمين
   خصيصاً لشركتك» بلون أخفت: الوعد يُقرأ أولاً والوسيلة تُقرأ بعده. */
export function How() {
  const { t } = useLang();

  return (
    <Slide id="how" label={t.howNav} media={<Media {...CLIPS.how} scene="grid" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2">
          <span className="rv rv-wipe" style={{ ...stagger(0), display: "block" }}>{t.howA}</span>
          <span className="rv rv-wipe" style={{ ...stagger(1), display: "block" }}>{t.howB}</span>
        </h2>

        <div className="rv" style={stagger(2)}>
          <span className="cue">
            <span className="cue__line" aria-hidden="true" />
            <span className="label">{t.mc.scroll}</span>
          </span>
        </div>
      </div>
    </Slide>
  );
}
