"use client";

import { useEffect, useRef, useState } from "react";
import { VISION as V } from "@/lib/v2-content";
import { ArrowLeft, Chevrons } from "./Icons";

/* بعد العقل مباشرة (12-22): ثائر يحكي عن سمارت كرو. الشعار، وكلامه سطرين (رسالتنا وإلى أين)،
   وزرّ الحجز. ثائر مقصوص عن خلفيته، فخطّ الضوء والضوّ وراءه، وما بيمرّوا على وجهه أبداً.
   --crown: مكان أعلى راسه من أول القسم (خطّ الضوء يوقف قبله)، --hx/--hy: نص وجهه للضوّ. */
const IMG_W = 900, IMG_H = 1192, HEAD_TOP = 135, FACE_Y = 250, FACE_X = 440, POS_Y = { phone: 0, computer: 0.08 };

export function About({ onCta }: { onCta: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.intersectionRatio > 0.55) { setLit(true); io.disconnect(); } }, { threshold: [0, 0.55, 0.8] });
    io.observe(el);
    const place = () => {
      const im = img.current, ph = im?.parentElement;
      if (!im || !ph) return;
      const cw = im.offsetWidth, ch = im.offsetHeight;
      const s = Math.max(cw / IMG_W, ch / IMG_H);
      const py = window.innerWidth >= 900 ? POS_Y.computer : POS_Y.phone;
      const oy = im.offsetTop + (ch - IMG_H * s) * py;
      const ox = im.offsetLeft + (cw - IMG_W * s) / 2;
      el.style.setProperty("--crown", `${Math.round(ph.offsetTop + oy + HEAD_TOP * s)}px`);
      el.style.setProperty("--hx", `${Math.round(ox + FACE_X * s)}px`);
      el.style.setProperty("--hy", `${Math.round(oy + FACE_Y * s)}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => { io.disconnect(); window.removeEventListener("resize", place); };
  }, []);

  return (
    <section ref={ref} className={`sc-talk${lit ? " is-lit" : ""}`} id="about" aria-labelledby="talk-h">
      <div className="sc-talk__photo">
        <i className="sc-talk__halo" aria-hidden="true" />
        <img ref={img} src="/media/thaer-cut.webp" alt={V.name} width={IMG_W} height={IMG_H} loading="lazy" decoding="async" />
      </div>
      <div className="sc-talk__copy">
        <p className="sc-brand sc-talk__logo" id="talk-h" aria-label="سمارت كرو">
          <span className="sc-brand__mark"><Chevrons size={28} /></span>
          <span className="sc-brand__txt"><b>سمارت كرو</b><small>SMARTCREW</small></span>
        </p>
        {[V.mission, V.vision].map((s, i) => (
          <blockquote key={s.k} className="sc-talk__say" style={{ ["--i" as string]: i }}>
            <b>{s.k}</b>
            <p>{s.t}</p>
          </blockquote>
        ))}
        <div className="sc-talk__cta">
          <button type="button" className="sc-glow" onClick={onCta}>
            <span className="sc-glow__label">{V.cta}</span>
            <span className="sc-glow__arrow"><ArrowLeft size={17} /></span>
          </button>
        </div>
      </div>
      <p className="sc-talk__who"><b>{V.name}</b><span>{V.role}</span></p>
    </section>
  );
}
