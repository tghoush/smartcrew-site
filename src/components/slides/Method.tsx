"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { pad } from "@/lib/sections";
import { CLIPS, type Strings } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";

/* كيف نعمل — أربع خطوات. هذه فعلاً تسلسل، فالترقيم هنا يحمل معنى. */
export function Process() {
  const { t } = useLang();
  const steps: Array<[keyof Strings, keyof Strings]> = [
    ["step1t", "step1p"],
    ["step2t", "step2p"],
    ["step3t", "step3p"],
    ["step4t", "step4p"],
  ];

  return (
    <Slide id="process" label={t.stepsKicker} media={<Media {...CLIPS.process} scene="shaft" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.stepsH}</h2>
        <ul className="steps">
          {steps.map(([title, body], i) => (
            <li className="step rv" key={title} style={stagger(i + 1)}>
              <div className="step__n lat">{pad(i + 1)}</div>
              <h3 className="h3">{t[title] as string}</h3>
              <p>{t[body] as string}</p>
            </li>
          ))}
        </ul>
      </div>
    </Slide>
  );
}

/* النتائج — أربع نتائج، ليست تسلسلاً، فبلا ترقيم */
export function Outcomes() {
  const { t } = useLang();
  const items: Array<[keyof Strings, keyof Strings]> = [
    ["ben1t", "ben1p"],
    ["ben2t", "ben2p"],
    ["ben3t", "ben3p"],
    ["ben4t", "ben4p"],
  ];

  return (
    <Slide
      id="outcomes"
      label={t.navResults}
      media={<Media {...CLIPS.outcomes} scene="matrix" />}
    >
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.benH}</h2>
        <ul className="grid4">
          {items.map(([title, body], i) => (
            <li key={title} className="rv" style={stagger(i + 1)}>
              <h3 className="h3">{t[title] as string}</h3>
              <p>{t[body] as string}</p>
            </li>
          ))}
        </ul>
      </div>
    </Slide>
  );
}

/* الإثبات — أربعة أرقام تتكلّم عن نفسها */
export function Proof() {
  const { t } = useLang();
  const figures: Array<[string, keyof Strings]> = [
    ["7+", "proof1"],
    ["GDPR", "proof2"],
    ["×2", "proof3"],
    ["24/7", "proof4"],
  ];

  return (
    <Slide id="proof" label={t.proofAria} media={<Media {...CLIPS.proof} scene="north" />}>
      <div className="stack stack--wide">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.clientsLabel}</h2>
        <ul className="grid4">
          {figures.map(([fig, body], i) => (
            <li key={fig} className="rv" style={stagger(i + 1)}>
              {/* الأرقام والرموز لاتينية دائماً، في اللغتين */}
              <b className="proof__fig lat">{fig}</b>
              <p>{t[body] as string}</p>
            </li>
          ))}
        </ul>
      </div>
    </Slide>
  );
}
