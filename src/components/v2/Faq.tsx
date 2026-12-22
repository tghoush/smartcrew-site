"use client";

import { useEffect, useRef, useState } from "react";
import { FAQ } from "@/lib/v2-content";
import { ArrowLeft } from "./Icons";

/* الأسئلة الشائعة (12-22): نافذة محادثة مع سمارت كرو.
   ما بيطلع أي سؤال لحاله: الزائر بيضغط على سؤاله، فبتطلع فقاعته (بيج)، نقاط كتابة لحظة، وبعدين الجواب.
   «عندي سؤال آخر» بيردّ عليه بزر «راسلنا».
   خط الضوّ اللي طالع من آخر المراجعات بيكمّل نازل لهون، ولافف لحد نافذة المحادثة. */
export function Faq({ onWrite }: { onWrite: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGGElement>(null);
  const [lit, setLit] = useState(false);
  const [cur, setCur] = useState(-1); // -1 = لسّا ما سأل؛ 99 = «عندي سؤال آخر»
  const [typing, setTyping] = useState(false);
  const [path, setPath] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.intersectionRatio > 0.5) { setLit(true); io.disconnect(); } }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(timer.current); };
  }, []);

  /* مكان الخط: نفس x خط المراجعات، نازل من فوق القسم، وبيلفّ لحد طرف نافذة المحادثة */
  useEffect(() => {
    const place = () => {
      const sec = ref.current, w = win.current, ex = document.querySelector(".sc-rev__exit");
      if (!sec || !w || !ex) return;
      const sr = sec.getBoundingClientRect(), wr = w.getBoundingClientRect();
      const x = ex.getBoundingClientRect().left + 1 - sr.left;
      const y = wr.top - sr.top + 34;
      const wl = wr.left - sr.left, wrt = wr.right - sr.left;
      const r = 26;
      if (x < wl - r - 8) setPath(`M${x} 0 V${y - r} A${r} ${r} 0 0 0 ${x + r} ${y} H${wl}`);
      else if (x > wrt + r + 8) setPath(`M${x} 0 V${y - r} A${r} ${r} 0 0 1 ${x - r} ${y} H${wrt}`);
      else setPath(`M${x} 0 V${wr.top - sr.top}`);
    };
    place();
    const ro = new ResizeObserver(place);
    if (ref.current) ro.observe(ref.current);
    const row = document.querySelector(".sc-rev__row");
    row?.addEventListener("scroll", place, { passive: true });
    return () => { ro.disconnect(); row?.removeEventListener("scroll", place); };
  }, []);

  /* أول ما يبان القسم: راس ضوّ بينزل على الخط ويرسمه وراه، وبيوقف عند النافذة */
  useEffect(() => {
    const p = line.current, h = dot.current;
    if (!lit || !p || !h || !path) return;
    const len = p.getTotalLength();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const D = still ? 1 : 1300;
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const k = ease(Math.min(1, (now - t0) / D));
      p.style.strokeDashoffset = String(1000 * (1 - k));
      const pt = p.getPointAtLength(len * k);
      h.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      h.style.opacity = "1";
      if (k < 1) raf = requestAnimationFrame(frame);
      else h.classList.add("is-rest");
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lit, path]);

  const ask = (i: number) => {
    window.clearTimeout(timer.current);
    setCur(i);
    setTyping(true);
    timer.current = window.setTimeout(() => setTyping(false), 750);
  };

  const it = cur === 99 ? FAQ.other : cur >= 0 ? FAQ.items[cur] : null;
  return (
    <section ref={ref} className={`sc-faq${lit ? " is-lit" : ""}`} id="faq" aria-labelledby="faq-h">
      <i className="sc-faq__blob sc-faq__blob--a" aria-hidden="true" />
      <i className="sc-faq__blob sc-faq__blob--b" aria-hidden="true" />
      {["؟", "؟", "؟", "؟", "؟"].map((m, i) => <i key={i} className={`sc-faq__mark sc-faq__mark--${i}`} aria-hidden="true">{m}</i>)}
      {path && (
        <svg className="sc-faq__line" aria-hidden="true" width="1" height="1" fill="none">
          <path ref={line} d={path} pathLength={1000} />
          <g ref={dot} className="sc-faq__dot" style={{ opacity: 0 }}><circle r="14" className="sc-faq__halo" /><circle r="5" /></g>
        </svg>
      )}
      <header className="sc-faq__head">
        <p className="sc-faq__eyebrow">{FAQ.eyebrow}</p>
        <h2 id="faq-h">{FAQ.h}</h2>
      </header>
      <div className="sc-faq__win" ref={win}>
        <div className="sc-faq__chat" aria-live="polite">
          {!it && <p className="sc-faq__b sc-faq__ans">{FAQ.hello}</p>}
          {it && <p key={`q${cur}`} className="sc-faq__b sc-faq__ask">{it.q}</p>}
          {it && (typing
            ? <p key={`t${cur}`} className="sc-faq__b sc-faq__ans sc-faq__typing" aria-label="يكتب"><i /><i /><i /></p>
            : <div key={`a${cur}`} className="sc-faq__b sc-faq__ans">
                <p>{it.a}</p>
                {cur === 99 && (
                  <button type="button" className="sc-faq__write" onClick={onWrite}>
                    {FAQ.other.btn}<ArrowLeft size={15} />
                  </button>
                )}
              </div>)}
        </div>
        <p className="sc-faq__pick">{FAQ.pick}</p>
        <div className="sc-faq__chips">
          {FAQ.items.map((x, i) => (
            <button key={x.q} type="button" className={`sc-faq__chip${i === cur ? " is-on" : ""}`} aria-pressed={i === cur} onClick={() => ask(i)}>{x.q}</button>
          ))}
          <button type="button" className={`sc-faq__chip sc-faq__chip--other${cur === 99 ? " is-on" : ""}`} aria-pressed={cur === 99} onClick={() => ask(99)}>{FAQ.other.q}</button>
        </div>
      </div>
    </section>
  );
}
