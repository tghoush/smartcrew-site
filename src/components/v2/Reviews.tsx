"use client";

import { useEffect, useRef, useState } from "react";
import { REVIEWS as R } from "@/lib/v2-content";
import { BRANDS } from "@/lib/brands";
import { ArrowLeft } from "./Icons";

/* المراجعات (12-22): ثلاث شركات تحكي عن شغلها معنا، وتحتها شعارات كل الشركات.
   على الموبايل بطاقة وحدة بالمرّة، تتسحب لليمين واليسار، وتحتها نقاط. */
export function Reviews({ onCta }: { onCta: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [lit, setLit] = useState(false);
  const [at, setAt] = useState(0);
  const [snake, setSnake] = useState("");
  const anchor = useRef<HTMLLIElement>(null);
  const base = useRef<SVGPathElement>(null);
  const tails = useRef<(SVGPathElement | null)[]>([]);
  const head = useRef<SVGGElement>(null);
  const exit = useRef<HTMLElement>(null);
  const redraw = useRef<() => void>(() => {});

  /* نفس ضوّ الخط اللي بينزل بين الأقسام: راس أبيض بيلمع وورا ذيل ضوّ بيخفت.
     أول مرة الراس بيرسم الخط وراه، وبعدين بيضل يمشي عليه من أوله لآخره. */
  useEffect(() => {
    const b = base.current, h = head.current;
    if (!lit || !snake || !b || !h) return;
    const len = b.getTotalLength();
    const DRAW = 2600, LOOP = 4200, REST = 900;
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const put = (p: number, a: number) => {
      const pt = b.getPointAtLength(len * p);
      h.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      h.style.opacity = String(a);
      tails.current.forEach((t) => {
        if (!t) return;
        const s = Number(t.dataset.s);
        t.style.strokeDashoffset = String(s - p * 1000);
        t.style.opacity = String(a);
      });
    };
    if (still) { b.style.strokeDashoffset = "0"; put(1, 0); return; }
    let raf = 0;
    const t0 = performance.now() + 120;
    const frame = (now: number) => {
      const t = now - t0;
      if (t < 0) { b.style.strokeDashoffset = "1000"; put(0, 0); }
      else if (t < DRAW) {
        const p = ease(t / DRAW);
        b.style.strokeDashoffset = String(1000 * (1 - p));
        put(p, Math.min(1, t / 160));
      } else {
        b.style.strokeDashoffset = "0";
        const u = (t - DRAW) % (LOOP + REST);
        if (u > LOOP) put(1, 0);
        else { const p = ease(u / LOOP); put(p, Math.min(1, u / 250, (LOOP - u) / 250)); }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lit, snake]);

  /* خط الضوّ (12-22): خط واحد بيمرّ بالبطاقات الثلاث متل الأفعى، أفقي:
     بيلفّ تحت الأولى، وفوق الثانية، وتحت الثالثة. كل بطاقة مفتوحة من جهة، مش مربّع كامل. */
  useEffect(() => {
    const ul = row.current;
    const sec = ref.current;
    if (!ul || !sec) return;
    const draw = () => {
      const an = anchor.current;
      if (!an) return;
      /* كل القياسات من نقطة ثابتة جوّا الصف: بتتحرك معه لما يتسحب، فالخط ما بيزيح عن البطاقات */
      const a0 = an.getBoundingClientRect();
      /* الطول من offset (البطاقة بتطلع من تحت لفوق وهي بتبان، فمكانها على الشاشة بيتغيّر) */
      const els = [...ul.querySelectorAll<HTMLElement>(".sc-rev__card")];
      const cs = els.map((c) => c.getBoundingClientRect()).sort((a, b) => b.left - a.left);
      if (cs.length < 3) return;
      const gap = parseFloat(getComputedStyle(ul).columnGap) || 14;
      const o = gap / 2;
      const rad = 20 + o;
      const T = els[0].offsetTop - an.offsetTop, B = T + els[0].offsetHeight;
      const L = cs.map((c) => c.left - a0.left), Rt = cs.map((c) => c.right - a0.left);
      const x0 = Rt[0] + o, g1 = (L[0] + Rt[1]) / 2, g2 = (L[1] + Rt[2]) / 2, xe = L[2] - o;
      /* 12-22 (4): الخط بيدخل من فوق على البطاقة الأولى، وبيطلع من تحت الأخيرة نازل للقسم اللي بعده */
      const top = T - o - rad - 8, bot = B + o, end = ul.clientHeight - an.offsetTop + 2;
      const X = (v: number) => v.toFixed(1);
      const d = [
        `M${X(x0)} ${top}`, `V${T - o - rad}`, `A${rad} ${rad} 0 0 1 ${X(x0 - rad)} ${T - o}`,
        `H${X(g1 + rad)}`, `A${rad} ${rad} 0 0 0 ${X(g1)} ${T - o + rad}`,
        `V${bot - rad}`, `A${rad} ${rad} 0 0 1 ${X(g1 - rad)} ${bot}`,
        `H${X(g2 + rad)}`, `A${rad} ${rad} 0 0 1 ${X(g2)} ${bot - rad}`,
        `V${T - o + rad}`, `A${rad} ${rad} 0 0 0 ${X(g2 - rad)} ${T - o}`,
        `H${X(xe + rad)}`, `A${rad} ${rad} 0 0 0 ${X(xe)} ${T - o + rad}`, `V${end}`,
      ].join(" ");
      setSnake(d);
      const sr = sec.getBoundingClientRect(), ur = ul.getBoundingClientRect();
      /* الخط النازل من القسم اللي فوق بيوصل لأوّل الأفعى بالزبط */
      sec.style.setProperty("--sx", `${cs[0].right + o - sr.left}px`);
      sec.style.setProperty("--sy", `${ur.top - sr.top + top + an.offsetTop}px`);
      /* ومن آخر الأفعى بيكمّل خط لتحت القسم (على الموبايل البطاقة الأخيرة ممكن تكون برّا الشاشة: بيلصق بالطرف) */
      const ex = exit.current;
      if (ex) {
        const xx = Math.min(sr.width - 10, Math.max(10, cs[2].left - o - sr.left));
        ex.style.left = `${xx - 1}px`;
        ex.style.top = `${ur.bottom - sr.top}px`;
        ex.style.height = `${sr.bottom - ur.bottom}px`;
      }
    };
    redraw.current = draw;
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(ul);
    ul.querySelectorAll(".sc-rev__card").forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.intersectionRatio > 0.5) { setLit(true); io.disconnect(); } }, { threshold: [0, 0.5, 0.8] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onScroll = () => {
    const r = row.current;
    if (!r) return;
    const w = r.firstElementChild?.getBoundingClientRect().width || 1;
    setAt(Math.min(R.items.length - 1, Math.round(Math.abs(r.scrollLeft) / (w + 14))));
    redraw.current();
  };
  const goTo = (i: number) => {
    const r = row.current;
    const c = r?.children[i] as HTMLElement | undefined;
    if (r && c) r.scrollTo({ left: c.offsetLeft - r.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <section ref={ref} className={`sc-rev${lit ? " is-lit" : ""}`} id="clients" aria-labelledby="rev-h">
      {/* سطر واحد: العنوان والشعارات. على الموبايل الشعارات تمشي ببطء بنفس السطر */}
      <div className="sc-rev__logos">
        <h2 id="rev-h">{R.more}</h2>
        <div className="sc-rev__strip">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className={copy === 1 ? "is-copy" : undefined}>
              {BRANDS.map((b) => (
                <li key={b.file} style={{ ["--s" as string]: b.scale }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brands/${b.file}.png`} alt={copy ? "" : b.en} loading="lazy" decoding="async" />
                </li>
              ))}
              <li className="sc-rev__wordmark" dir="ltr">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brands/legal-advisor.png" alt="" loading="lazy" decoding="async" />
                <span>{R.extra}</span>
              </li>
            </ul>
          ))}
        </div>
      </div>
      <ul className="sc-rev__row" ref={row} onScroll={onScroll}>
        {R.items.map((it, i) => (
          <li key={it.name} className="sc-rev__card" style={{ ["--i" as string]: i }}>
            <div className="sc-rev__who">
              {it.logo
                /* eslint-disable-next-line @next/next/no-img-element */
                ? <img src={`/brands/${it.logo}.png`} alt="" loading="lazy" decoding="async" />
                : <span className="sc-rev__mark" aria-hidden="true">{it.name}</span>}
              <span className="sc-rev__id"><b dir="ltr">{it.name}</b><small>{it.does}</small></span>
            </div>
            <p className="sc-rev__big"><b>{it.big[1]}</b></p>
            <blockquote><p>{it.quote}</p></blockquote>
            {it.by && <p className="sc-rev__by">{it.by}</p>}
          </li>
        ))}
        <li className="sc-rev__snake" aria-hidden="true" ref={anchor}>
          {snake && (
            <svg width="1" height="1" fill="none">
              <path className="sc-rev__snake-line" d={snake} pathLength={1000} ref={base} />
              {[170, 90, 40].map((s, i) => (
                <path key={s} className={`sc-rev__snake-tail sc-rev__snake-tail--${i}`} d={snake} pathLength={1000} data-s={s}
                  ref={(el) => { tails.current[i] = el; }} style={{ strokeDasharray: `${s} 3000` }} />
              ))}
              <g className="sc-rev__snake-head" ref={head} style={{ opacity: 0 }}>
                <circle r="16" className="sc-rev__snake-halo" />
                <circle r="6" className="sc-rev__snake-dot" />
              </g>
            </svg>
          )}
        </li>
      </ul>
      <i className="sc-rev__exit" ref={exit} aria-hidden="true" />
      <div className="sc-rev__dots" aria-hidden="true">
        {R.items.map((it, i) => <button key={it.name} type="button" tabIndex={-1} className={i === at ? "is-on" : ""} onClick={() => goTo(i)} />)}
      </div>
      <div className="sc-rev__cta">
        <button type="button" className="sc-glow" onClick={onCta}>
          <span className="sc-glow__label">{R.cta}</span>
          <span className="sc-glow__arrow"><ArrowLeft size={17} /></span>
        </button>
      </div>
    </section>
  );
}
