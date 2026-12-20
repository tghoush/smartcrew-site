"use client";

import { useEffect, useRef, useState } from "react";
import { BRAIN } from "@/lib/v2-content";
import { ArrowLeft } from "./Icons";

const STAGES = 5; // 01 · 02 · 03 (نص) · 03 (بطاقتان) · 03 (بطاقتان)
const NUM = ["01", "02", "03", "03", "03"];

/* القسم الثالث: الدماغ ثابت بأعلى الشاشة، والشرح تحته يتبدّل مع النزول
   (أو بالسحب يميناً ويساراً). خمس نقاط تضيء مرحلة مرحلة. */
export function Brain({ onCta }: { onCta: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const orb = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState(0);
  const stageRef = useRef(0);
  stageRef.current = stage;

  /* المرحلة من مكان النزول داخل المسار الثابت */
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
      setStage(Math.min(STAGES - 1, Math.floor(p * STAGES)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    read();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  /* السحب الأفقي على الهاتف ينقل لمرحلة التالية/السابقة */
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let x0 = 0;
    let y0 = 0;
    const down = (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    const up = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      const next = Math.max(0, Math.min(STAGES - 1, stageRef.current + (dx > 0 ? 1 : -1)));
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const top = window.scrollY + r.top + ((next + 0.5) / STAGES) * run;
      window.scrollTo({ top, behavior: "smooth" });
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    return () => { el.removeEventListener("touchstart", down); el.removeEventListener("touchend", up); };
  }, []);

  /* الفيديو والكلمات يعملان فقط حين يكون الدماغ على الشاشة (12-21):
     كلمة تطلع من حافة الدائرة وتدخل لنص العقل، وبعدها كلمة تانية من مكان تاني، بلا نهاية */
  useEffect(() => {
    const box = orb.current;
    const v = video.current;
    if (!box || !v) return;
    const pool = Array.from(box.querySelectorAll<HTMLElement>(".sc-orb__tag"));
    const glow = box.querySelector<HTMLElement>(".sc-orb__pulse");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GAP = 1100; // كلمة جديدة كل ثانية وشوي
    const FLY = 3000; // وقت الكلمة من الحافة لجوّا العقل
    let word = 0;
    let slot = 0;
    let angle = -Math.PI / 2;
    let timer = 0;
    let seen = false;
    const send = () => {
      const tag = pool[slot];
      slot = (slot + 1) % pool.length;
      tag.textContent = BRAIN.tags[word];
      word = (word + 1) % BRAIN.tags.length;
      angle += 2.39996; // الزاوية الذهبية: كل كلمة من جهة غير اللي قبلها
      const r = box.clientWidth * 0.43;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      tag.getAnimations().forEach((a) => a.cancel());
      const fly = tag.animate(
        [
          { transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(1)`, opacity: 0 },
          { transform: `translate(-50%, -50%) translate(${x * 0.9}px, ${y * 0.9}px) scale(1)`, opacity: 1, offset: 0.16 },
          { transform: `translate(-50%, -50%) translate(${x * 0.38}px, ${y * 0.38}px) scale(.82)`, opacity: 1, offset: 0.62 },
          { transform: "translate(-50%, -50%) translate(0px, 0px) scale(.35)", opacity: 0 },
        ],
        { duration: FLY, easing: "cubic-bezier(.45,0,.75,1)", fill: "forwards" },
      );
      fly.onfinish = () => {
        glow?.animate([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "scale(1)", offset: 0.3 }, { opacity: 0, transform: "scale(1.15)" }], { duration: 900, easing: "ease-out" });
      };
    };
    const loop = () => { send(); timer = window.setTimeout(loop, GAP); };
    const showStill = () => {
      pool.forEach((tag, i) => {
        const a = -Math.PI / 2 + (i / pool.length) * Math.PI * 2;
        const r = box.clientWidth * 0.43;
        tag.textContent = BRAIN.tags[i];
        tag.style.opacity = "1";
        tag.style.transform = `translate(-50%, -50%) translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`;
      });
    };
    if (still) showStill();
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting === seen) return;
      seen = en.isIntersecting;
      if (seen) {
        if (!v.src) { v.querySelectorAll("source").forEach((s) => { s.src = s.dataset.src ?? ""; }); v.load(); }
        if (!still) { v.play().catch(() => {}); loop(); }
      } else {
        v.pause();
        clearTimeout(timer);
        pool.forEach((t) => t.getAnimations().forEach((a) => a.pause()));
      }
    }, { rootMargin: "200px" });
    io.observe(box);
    return () => { io.disconnect(); clearTimeout(timer); pool.forEach((t) => t.getAnimations().forEach((a) => a.cancel())); };
  }, []);

  const cls = (i: number) => (i === stage ? " is-on" : i < stage ? " is-past" : "");

  return (
    <section className="sc-brain" id="brain" aria-labelledby="brain-h">
      {/* العنوان داخل شاشة العقل نفسها (طلبته 12-21): توصل على القسم وكل شي قدامك، بدون عنوان يمرق ويختفي */}
      <div className="sc-brain__track" ref={track} style={{ ["--stages" as string]: STAGES }}>
        <div className="sc-brain__stick">
          <h2 id="brain-h" className="sc-brain__h2 sc-brain__h2--in">
            <span>{BRAIN.h2a}</span> <span>{BRAIN.h2b}</span>
          </h2>
          <div className="sc-orb" ref={orb}>
            <div className="sc-orb__halo" aria-hidden="true" />
            <video
              ref={video}
              className="sc-orb__video"
              muted
              loop
              playsInline
              preload="none"
              poster="/media/brain-v3-poster.webp"
              aria-hidden="true"
            >
              <source data-src="/media/brain-v3.webm" type="video/webm" />
              <source data-src="/media/brain-v3.mp4" type="video/mp4" />
            </video>
            <i className="sc-orb__pulse" aria-hidden="true" />
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="sc-orb__tag" aria-hidden="true" />
            ))}
            <p className="sc-visually-hidden">{BRAIN.tags.join("، ")}</p>
          </div>

          <div className="sc-brain__panel">
            <div className="sc-dots" aria-hidden="true">
              {Array.from({ length: STAGES }, (_, i) => (
                <span key={i} className={`sc-dots__dot${i <= stage ? " is-lit" : ""}`} />
              ))}
              <span className="sc-dots__fill" style={{ ["--p" as string]: stage / (STAGES - 1) }} />
            </div>
            <p className="sc-brain__num">{NUM[stage]}</p>

            <div className="sc-stages">
              <article className={`sc-stage${cls(0)}`}>
                <h3>{BRAIN.what.h}</h3>
                <p>{BRAIN.what.p}</p>
              </article>

              <article className={`sc-stage${cls(1)}`} id="brain-how">
                <h3>{BRAIN.how.h}</h3>
                <ol className="sc-steps">
                  {BRAIN.how.steps.map((s, i) => (
                    <li key={s.b}>
                      <span className="sc-steps__n">{i + 1}</span>
                      <p><b>{s.b}</b>{s.t}</p>
                    </li>
                  ))}
                </ol>
              </article>

              <article className={`sc-stage${cls(2)}`}>
                <h3>{BRAIN.why.h}</h3>
                <p>
                  {BRAIN.why.pA}
                  <em>{BRAIN.why.pHi}</em>
                  {BRAIN.why.pB}
                </p>
              </article>

              {[0, 2].map((k, j) => (
                <div key={k} className={`sc-stage sc-stage--cards${cls(3 + j)}`}>
                  {BRAIN.why.cards.slice(k, k + 2).map((c) => (
                    <div key={c.h} className="sc-why">
                      <h4>{c.h}</h4>
                      <p>{c.p}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <p className={`sc-brain__hint${stage === STAGES - 1 ? " is-gone" : ""}`}>{BRAIN.hint}</p>
        </div>
      </div>

      <div className="sc-promise">
        <h2 className="sc-promise__h">{BRAIN.promise}</h2>
        <p className="sc-promise__sub">{BRAIN.promiseSub}</p>
        <button type="button" className="sc-glow" onClick={onCta}>
          <span className="sc-glow__label">{BRAIN.cta}</span>
          <span className="sc-glow__arrow"><ArrowLeft size={17} /></span>
        </button>
      </div>
    </section>
  );
}
