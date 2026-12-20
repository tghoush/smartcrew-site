"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EMPLOYEES, GOALS, TEAM, type Employee } from "@/lib/v2-content";
import { ArrowLeft, ArrowRight, Close } from "./Icons";

const deptName = (e: Employee) => e.dept.split(" · ")[0];
const N = EMPLOYEES.length;
const STEP_MS = 4200;

/* روبوت كل موظف: صورة ثابتة (webp) لكل البطاقات، والفيديو القصير يتحمّل ويشتغل
   للبطاقة اللي بالنص بس، وبس لمّا القسم يظهر (طلبتها 12-20). */
function BotClip({ i, on, load }: { i: number; on: boolean; load: boolean }) {
  const src = `/media/team/bot-${i}`;
  return (
    <div className="sc-bot" aria-hidden="true">
      {load && <img className="sc-bot__art" src={`${src}.webp`} alt="" loading="lazy" decoding="async" />}
      {load && on && (
        <video className="sc-bot__art" src={`${src}.mp4`} poster={`${src}.webp`} muted loop playsInline autoPlay preload="auto" />
      )}
    </div>
  );
}

/* القسم الثاني: موظفو AI على «دولاب». البطاقات مصفوفة على قوس وتلفّ حوالين نقطة تحت،
   والبطاقة التي في الأعلى فقط روبوتها يتحرّك وحوالين إطارها ضوء يدور.
   يلفّ لحاله كل 4 ثوانٍ، ويوقف لمّا الماوس فوقه أو السيرة مفتوحة أو القسم مش ظاهر. */
export function Employees({ onHire }: { onHire: (name: string) => void }) {
  const sec = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false); // دخول القسم: البطاقات تطلع وحدة ورا التانية
  const [seen, setSeen] = useState(false); // القسم على الشاشة الآن
  const [hold, setHold] = useState(false); // الماوس فوق الدولاب
  const [wide, setWide] = useState(false);
  const [tick, setTick] = useState(0); // كل ضغطة من الزائر تبدأ العدّ من جديد
  const [entered, setEntered] = useState(false); // خلص الدخول: الحركة بعده بلا تأخير
  const x0 = useRef<number | null>(null);
  const dragged = useRef(false); // سحبة، مش ضغطة: ما نفتح السيرة

  const go = useCallback((i: number) => { setAt(((i % N) + N) % N); setTick((t) => t + 1); }, []);

  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 900);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  /* القسم ظهر على الشاشة: نطلّع البطاقات */
  useEffect(() => {
    const el = sec.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => {
      setSeen(en.isIntersecting);
      if (en.isIntersecting) setShown(true);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => setEntered(true), 1500);
    return () => window.clearTimeout(t);
  }, [shown]);

  /* يلفّ لحاله */
  useEffect(() => {
    if (!shown || !seen || hold || open !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setAt((a) => (a + 1) % N), STEP_MS);
    return () => window.clearTimeout(t);
  }, [at, tick, shown, seen, hold, open]);

  const deg = wide ? 21 : 17;

  /* تجربة مؤقتة لاختيار شكل الأسهم والانتقال للقسم التالي (?arw=1..4&tr=1..3). تنشال بعد ما تختار */
  const [arw, setArw] = useState("1");
  const [tr, setTr] = useState("1");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setArw(q.get("arw") || "1");
    setTr(q.get("tr") || "1");
  }, []);
  /* على الكمبيوتر: الكلام على اليمين والدولاب على اليسار (اختارته 12-21، الشكل 2) */
  const dk = wide ? "2" : "0";

  /* مكان كل بطاقة حسب الشكل */
  const place = (d: number, a: number): { transform: string; opacity: number } => {
    const g = dk === "2" ? 15 : deg;
    return { transform: `rotate(${-d * g}deg)`, opacity: a > 2 ? 0 : 1 - a * (dk === "2" ? 0.45 : 0.35) };
  };

  return (
    <section className="sc-team" id="employees" aria-labelledby="team-h" ref={sec} data-arw={arw} data-tr={tr} data-dk={dk}>
      <span className="sc-drop sc-drop--team" aria-hidden="true" />
      <header className="sc-team__head">
        <p className="sc-eyebrow">{TEAM.eyebrow}</p>
        <h2 id="team-h" className="sc-team__h2">{TEAM.h2}</h2>
        <p className="sc-team__lead">{TEAM.lead}</p>
      </header>

      <div
        className="sc-wheel"
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        onPointerDown={(ev) => { x0.current = ev.clientX; }}
        onPointerUp={(ev) => {
          if (x0.current === null) return;
          const dx = ev.clientX - x0.current;
          x0.current = null;
          dragged.current = Math.abs(dx) > 40;
          if (dragged.current) go(at + (dx > 0 ? 1 : -1));
        }}
      >
        {EMPLOYEES.map((e, i) => {
          let d = i - at;
          if (d > N / 2) d -= N;
          if (d < -N / 2) d += N;
          const a = Math.abs(d);
          const on = d === 0;
          return (
            <article
              key={e.name}
              className={"sc-wcv" + (on ? " is-on" : "") + (shown ? "" : " is-out")}
              aria-hidden={!on}
              style={{
                ...place(d, a),
                zIndex: 10 - a,
                transitionDelay: entered ? undefined : `${250 + Math.min(a, 4) * 140}ms`,
              }}
              onClick={() => {
                if (dragged.current) { dragged.current = false; return; }
                if (on) setOpen(i); else go(i);
              }}
            >
              <div className="sc-wcv__top">
                <span className="sc-wcv__badge"><i />{TEAM.aiTag}</span>
                <span className="sc-wcv__dept">{deptName(e)}</span>
              </div>
              <BotClip i={i} on={on} load={shown} />
              <h3 className="sc-wcv__name">{e.name}</h3>
              <p className="sc-wcv__role">{e.role}</p>
              {GOALS[e.name] && (
                <p className="sc-wcv__goal"><b>{TEAM.goal}</b>{GOALS[e.name]}</p>
              )}
              <button
                type="button"
                className="sc-wcv__hire"
                tabIndex={on ? 0 : -1}
                onClick={(ev) => { ev.stopPropagation(); onHire(e.name); }}
              >
                {TEAM.hire(e.name)}
              </button>
              <button
                type="button"
                className="sc-wcv__more"
                tabIndex={on ? 0 : -1}
                onClick={(ev) => { ev.stopPropagation(); setOpen(i); }}
              >
                {TEAM.more}
                <ArrowLeft size={15} />
              </button>
            </article>
          );
        })}

        {/* الأسهم. التالي على اليسار. شكلها من data-arw على القسم */}
        <svg className="sc-wheel__track" viewBox="0 0 400 60" aria-hidden="true">
          <path d="M10 10Q200 70 390 10" fill="none" />
          {EMPLOYEES.map((_, k) => {
            const t = (k + 0.5) / N, x = 390 - 380 * t, y = 10 + 60 * 2 * t * (1 - t);
            return <circle key={k} cx={x} cy={y} r={k === at ? 5 : 2.6} className={k === at ? "is-on" : undefined} />;
          })}
        </svg>
        <div className="sc-wheel__ctrl" style={{ ["--step" as string]: `${STEP_MS}ms` }}>
          <button type="button" className="sc-wheel__arw sc-wheel__arw--next" aria-label="الموظف التالي" onClick={() => go(at + 1)}>
            <svg className="a-line" viewBox="0 0 72 16" aria-hidden="true"><path d="M70 8H2M10 1L2 8l8 7" /></svg>
            <svg className="a-chev" viewBox="0 0 24 48" aria-hidden="true"><path d="M18 4L6 24l12 20" /></svg>
            <ArrowLeft size={22} />
          </button>
          <i className="sc-wheel__sep" aria-hidden="true" />
          <button type="button" className="sc-wheel__arw sc-wheel__arw--prev" aria-label="الموظف السابق" onClick={() => go(at - 1)}>
            <svg className="a-line" viewBox="0 0 72 16" aria-hidden="true"><path d="M2 8h68M62 1l8 7-8 7" /></svg>
            <svg className="a-chev" viewBox="0 0 24 48" aria-hidden="true"><path d="M6 4l12 20L6 44" /></svg>
            <ArrowRight size={22} />
          </button>
          <i key={`${at}-${tick}`} className={"sc-wheel__prog" + (hold || open !== null ? " is-held" : "")} aria-hidden="true" />
        </div>
      </div>

      <i className="sc-team__fade" aria-hidden="true" />

      {open !== null && (
        <CvSheet
          e={EMPLOYEES[open]}
          i={open}
          onClose={() => setOpen(null)}
          onHire={() => { const n = EMPLOYEES[open].name; setOpen(null); onHire(n); }}
        />
      )}
    </section>
  );
}

function ArrowDownIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

/* السيرة الكاملة (12-21): صورة الموظف فوق، بألوان الموقع نفسها (الفيروزي الغامق والكريمي والبرتقالي)،
   وسهم «انزل» تحت لحد ما يبلّش الزائر يقرأ */
function CvSheet({ e, i, onClose, onHire }: { e: Employee; i: number; onClose: () => void; onHire: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [read, setRead] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { html.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return (
    <div className="sc-modal" role="dialog" aria-modal="true" aria-label={`${TEAM.cvTag}: ${e.name}`} onClick={onClose}>
      <div
        className="sc-sheet"
        style={{ ["--c" as string]: "#d9693f" }}
        onClick={(ev) => ev.stopPropagation()}
        onScroll={(ev) => { if (!read && ev.currentTarget.scrollTop > 60) setRead(true); }}
      >
        <header className="sc-sheet__head">
          <button ref={closeRef} type="button" className="sc-sheet__close" aria-label="إغلاق" onClick={onClose}>
            <Close />
          </button>
          <div className="sc-sheet__pic" aria-hidden="true">
            <img src={`/media/team/bot-${i}.webp`} alt="" decoding="async" />
          </div>
          <div className="sc-sheet__who">
            <p className="sc-sheet__tag">{TEAM.cvTag}</p>
            <h3 className="sc-sheet__name">{e.name}</h3>
            <p className="sc-sheet__role">{e.role}</p>
            <p className="sc-sheet__dept">{e.dept}</p>
          </div>
        </header>

        <div className="sc-sheet__body">
          <dl className="sc-sheet__facts">
            {e.facts.map((f) => (
              <div key={f.k}>
                <dt>{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>

          <h4>{TEAM.sections.about}</h4>
          <p>{e.about}</p>

          <h4>{TEAM.sections.tasks}</h4>
          <ol className="sc-sheet__ol">{e.tasks.map((x) => <li key={x}>{x}</li>)}</ol>

          <h4>{TEAM.sections.skills}</h4>
          <ul className="sc-sheet__skills">
            {e.skills.map((s) => (
              <li key={s.k + s.v}>{s.k && <b>{s.k}: </b>}{s.v}</li>
            ))}
          </ul>

          <div className="sc-sheet__two">
            <div>
              <h4>{TEAM.sections.can}</h4>
              <ul className="sc-sheet__yes">{e.can.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h4>{TEAM.sections.cannot}</h4>
              <ul className="sc-sheet__no">{e.cannot.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>

          <h4>{TEAM.sections.onboarding}</h4>
          <ul className="sc-sheet__ul">{e.onboarding.map((x) => <li key={x}>{x}</li>)}</ul>

          <div className="sc-sheet__end">
            <p>{e.closing}</p>
            <button type="button" className="sc-cv__hire sc-sheet__hire" onClick={onHire}>
              {TEAM.hire(e.name)}
            </button>
          </div>
        </div>
        <div className={`sc-sheet__more${read ? " is-gone" : ""}`} aria-hidden="true">
          <span>{TEAM.readMore}<ArrowDownIcon /></span>
        </div>
      </div>
    </div>
  );
}
