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
      <div className="stack stack--wide">
        <h1 className="dsp h1 hero__h1">
          <span className="rv rv-wipe" style={{ ...stagger(0), display: "block" }}>{t.h1a}</span>
          <span className="rv rv-wipe l2" style={{ ...stagger(1), display: "block" }}>{t.h1b}</span>
        </h1>

        <p className="lead rv" style={stagger(2)}>{t.sub}</p>

        <div className="hero__caps rv" style={stagger(3)}>
          <span>{t.heroCap1}</span>
          <span>{t.heroCap2}</span>
          <span>{t.heroCap3}</span>
        </div>

        <div className="hero__cta rv" style={stagger(4)}>
          <button type="button" className="btn btn--solid btn--lg" onClick={onCta}>
            <span>{t.cta}</span>
            <Chevron size={13} />
          </button>
          <span className="micro">{t.micro}</span>
        </div>

        <div className="hero__foot rv" style={stagger(5)}>
          <span className="hero__trust">{t.trust}</span>
          <span className="cue">
            <span className="cue__line" aria-hidden="true" />
            <span className="label">{t.mc.scroll}</span>
          </span>
        </div>
      </div>
    </Slide>
  );
}
