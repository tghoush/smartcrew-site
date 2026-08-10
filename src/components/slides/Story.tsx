"use client";

import { useRef, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";

/* حاسبة الوقت — حساب صريح: ساعات/يوم × 260 يوم عمل.
   بلا إطار وبلا لوحة: سؤال، مؤشّر، جواب. */
function Calc() {
  const { t } = useLang();
  const [hours, setHours] = useState(3);
  const [pop, setPop] = useState(false);
  const popTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const fill = ((hours - 1) / 7) * 100;

  const onInput = (v: number) => {
    setHours(v);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPop(false);
      requestAnimationFrame(() => setPop(true));
      clearTimeout(popTimer.current);
      popTimer.current = setTimeout(() => setPop(false), 300);
    }
  };

  return (
    <div className={`calc${pop ? " is-updating" : ""}`}>
      <span className="calc__q">{t.calcQ}</span>
      <span className="calc__read">
        <b>{hours}</b>
        <span>{t.calcHUnit}</span>
      </span>
      <div className="calc__row">
        <span className="calc__edge" aria-hidden="true">1</span>
        <input
          type="range" min={1} max={8} step={1} value={hours}
          aria-label={t.calcAria}
          aria-valuetext={`${hours} ${t.calcHUnit}`}
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
          onChange={(e) => onInput(+e.target.value)}
        />
        <span className="calc__edge" aria-hidden="true">8</span>
      </div>
      <div className="calc__out">
        <span>{t.calcOutPrefix}</span>
        {/* أرقام لاتينية بكلتا اللغتين — قاعدة ثابتة */}
        <b>{(hours * 260).toLocaleString("en-US")}</b>
        <span>{t.calcOutSuffix}</span>
      </div>
    </div>
  );
}

/* «قبل سمارت كرو» — سرد لا قائمة (قرار المالك 2026-08-10): العنوان، سطر
   الحالة تحته، ثم فقرة، ثم أسئلة الفريق في سطر واحد خافت. الأسئلة الأربع
   المرصوفة في عمودين (prob1..prob4) صارت جملة واحدة تُقرأ كما تُقال —
   نصوصها ما زالت في strings.ts بلا استعمال. */
export function Problem() {
  const { t } = useLang();

  return (
    <Slide
      id="problem"
      label={t.probH}
      media={<Media {...CLIPS.problem} scene="vault" />}
    >
      <div className="prob__grid">
        <div className="stack">
          <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.probH}</h2>
          <p className="dek rv" style={stagger(1)}>{t.probSub}</p>
          <p className="body rv" style={stagger(2)}>{t.probP}</p>
          <p className="aside rv" style={stagger(3)}>{t.probQ}</p>
        </div>
        <div className="rv" style={stagger(4)}>
          <Calc />
        </div>
      </div>
    </Slide>
  );
}

/* «بعد سمارت كرو» — توأم شريحة «قبل» بالبنية نفسها بالضبط، فالانتقال بينهما
   يُقرأ كمقارنة لا كقسمين مختلفين. القائمة (kbItems) صارت سطراً سردياً. */
export function Knowledge() {
  const { t } = useLang();

  return (
    <Slide id="knowledge" label={t.s2h} media={<Media {...CLIPS.knowledge} scene="vault" />}>
      <div className="stack">
        <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.s2h}</h2>
        <p className="dek rv" style={stagger(1)}>{t.s2sub}</p>
        <p className="body rv" style={stagger(2)}>{t.s2p}</p>
        <p className="aside rv" style={stagger(3)}>{t.s2q}</p>
      </div>
    </Slide>
  );
}
