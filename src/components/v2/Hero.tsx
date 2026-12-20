"use client";

import { useState } from "react";
import { CALL, HERO } from "@/lib/v2-content";
import { ArrowLeft, Calendar, Check, Wave, WhatsApp } from "./Icons";

export type CallChoice = (typeof CALL.options)[number]["key"];

const ICONS = { book: Calendar, call: Wave, write: WhatsApp } as const;

/* البطاقة تُبنى أمام الزائر بعد المقدّمة: تظهر فارغة بتوهّج، ثم السطور، ثم
   الخيارات واحداً واحداً، ثم يمتلئ الزر. التوقيت كله في CSS (--d). */
export function Hero({ onChoose, ready }: { onChoose: (c: CallChoice) => void; ready: boolean }) {
  const [sel, setSel] = useState(0);
  const chosen = CALL.options[sel];

  return (
    <section className={`sc-hero${ready ? " is-ready" : ""}`} id="top">
      <div className="sc-hero__copy">
        <h1 className="sc-hero__h1">
          <span>{HERO.h1a}</span> <span>{HERO.h1b}</span>
        </h1>
        <p className="sc-hero__sub">
          {HERO.subA}
          <em>{HERO.subHi}</em>{" "}
          <span className="sc-hero__subB">{HERO.subB}</span>
        </p>
        <p className="sc-hero__pill">{HERO.pill}</p>
      </div>

      <div className="sc-call" aria-label={CALL.title}>
        <div className="sc-call__head sc-build" style={{ ["--d" as string]: "0.15s" }}>
          <h2 className="sc-call__title">{CALL.title}</h2>
          <p className="sc-call__meta">{CALL.meta}</p>
        </div>
        <ul className="sc-call__checks">
          {CALL.checks.map((c, i) => (
            <li key={c} className="sc-build" style={{ ["--d" as string]: `${0.35 + i * 0.15}s` }}>
              <span className="sc-call__tick"><Check /></span>
              {c}
            </li>
          ))}
        </ul>
        <div className="sc-call__opts" role="radiogroup" aria-label={CALL.title}>
          {CALL.options.map((o, i) => {
            const Icon = ICONS[o.key];
            const on = i === sel;
            return (
              <button
                key={o.key}
                type="button"
                role="radio"
                aria-checked={on}
                className={`sc-opt sc-build${on ? " is-on" : ""}`}
                style={{ ["--d" as string]: `${0.7 + i * 0.14}s` }}
                onClick={() => setSel(i)}
              >
                <span className="sc-opt__radio" aria-hidden="true" />
                {"badge" in o && <span className="sc-opt__badge">{o.badge}</span>}
                <span className="sc-opt__icon"><Icon /></span>
                <span className="sc-opt__label">{o.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="sc-go sc-go--g1"
          onClick={() => onChoose(chosen.key)}
        >
          <span className="sc-go__label">{chosen.cta}</span>
          <span className="sc-go__arrow"><ArrowLeft /></span>
        </button>
      </div>
    </section>
  );
}
