"use client";

import { useEffect, useRef, useState } from "react";
import { BRIDGE, CALL_ME, EMPLOYEES } from "@/lib/v2-content";
import { hasMinPhoneDigits, isInternationalWhatsApp } from "@/lib/validation";
import { Close } from "./Icons";

/* ============ التنقّل بين الأقسام (طلبته 12-21)
   كل نزلة (عجلة، سحبة إصبع، سهم لوحة المفاتيح) تنقل للقسم التالي وتوصل على أوله بالزبط،
   وكل طلعة للقسم السابق. خطّ ضوء ينمو بنص الشاشة ويوصلك. القسم الأطول من الشاشة
   يُقرأ على مراحل، ومراحل «عقل الشركة» الخمس كل وحدة وقفة. */
const SECTIONS = ".sc-hero-wrap, #employees, .sc-bridge, #brain, #about, #founder, #clients, #faq, .sc-foot";
const STAGES = 5; // مراحل عقل الشركة (Brain.tsx)

function stops(): { y: number; el: Element | null }[] {
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  const out: { y: number; el: Element | null }[] = [];
  const top = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  document.querySelectorAll(SECTIONS).forEach((el) => {
    const t = top(el);
    const h = el.getBoundingClientRect().height;
    out.push({ y: t, el });
    if (el.id === "brain") {
      const tr = el.querySelector(".sc-brain__track");
      if (tr) {
        const run = tr.getBoundingClientRect().height - vh;
        const t0 = top(tr);
        for (let k = 0; k < STAGES; k++) out.push({ y: k === 0 ? t0 : t0 + ((k + 0.5) / STAGES) * run, el: k === 0 ? el : null });
      }
      return;
    }
    if (h > vh * 1.1) {
      for (let y = t + vh * 0.85; y < t + h - vh - 40; y += vh * 0.85) out.push({ y, el: null });
      out.push({ y: t + h - vh, el: null });
    }
  });
  const list = out.map((s) => ({ ...s, y: Math.round(Math.min(max, Math.max(0, s.y))) })).sort((x, z) => x.y - z.y);
  return list.filter((s, i) => i === 0 || s.y - list[i - 1].y > 24);
}

/* كل قسم بشاشة وحدة بالزبط (12-21): لو القسم أطول من الشاشة (لابتوب قصير، تكبير ويندوز،
   هاتف صغير) نصغّر محتواه شوي لحد ما يدخل، فتوصل كل نزلة على قسم كامل من أول مرة */
const FIT: [string, string][] = [[".sc-hero-wrap", ".sc-hero"], ["#employees", ".sc-wheel"]];
function fitAll() {
  const vh = window.innerHeight;
  for (const [s, i] of FIT) {
    const sec = document.querySelector<HTMLElement>(s);
    const inn = sec?.querySelector<HTMLElement>(i);
    if (!sec || !inn) continue;
    inn.style.zoom = "";
    const h = sec.getBoundingClientRect().height;
    if (h <= vh + 1) continue;
    const ih = inn.getBoundingClientRect().height;
    inn.style.zoom = String(Math.max(0.55, (ih - (h - vh) - 2) / ih));
  }
}

export function Warp() {
  const [run, setRun] = useState<{ k: number; dir: 1 | -1; x?: number; h?: number } | null>(null);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let moving = false;
    let quietUntil = 0; // بعد الوصول: ننتظر لحد ما توقف دفعة لوحة اللمس
    let k = 0;
    const locked = () =>
      document.documentElement.style.overflow === "hidden" || !!document.querySelector('[aria-modal="true"]');
    const free = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el?.closest?.("input, textarea, select, [contenteditable], .sc-sheet, .sc-modal");
    };

    fitAll();
    let fitT = 0;
    const refit = () => { clearTimeout(fitT); fitT = window.setTimeout(fitAll, 120); };
    window.addEventListener("resize", refit);
    document.fonts?.ready.then(fitAll).catch(() => {});
    const fitLater = window.setTimeout(fitAll, 1500);

    const go = (dir: 1 | -1): boolean => {
      fitAll();
      const y = window.scrollY;
      const list = stops();
      const next = dir === 1 ? list.find((s) => s.y > y + 4) : [...list].reverse().find((s) => s.y < y - 4);
      if (!next) return false;
      moving = true;
      const to = next.y;
      const D = still ? 0 : 640;
      /* لقسم ثائر (12-22): الخط بينزل ورا ثائر بالزبط، مش بنص الشاشة */
      const ph = dir === 1 && (next.el as HTMLElement | null)?.id === "about" ? document.querySelector(".sc-talk__photo") : null;
      /* الخط بينزل لفوق راس ثائر ويوقف قبله بشوي: ما بيمرّ على وجهه أبداً */
      const ab = ph ? (next.el as HTMLElement) : null;
      const bx = ab ? ab.getBoundingClientRect().left + parseFloat(getComputedStyle(ab).getPropertyValue("--hx") || "0") + (ph as HTMLElement).offsetLeft : undefined;
      const bh = ab ? Math.max(0, parseFloat(getComputedStyle(ab).getPropertyValue("--crown") || "0") - 14) : undefined;
      /* المراجعات (12-22): الخط بينزل لأوّل خط الضوّ اللي بيمرّ بالبطاقات */
      const cl = dir === 1 && (next.el as HTMLElement | null)?.id === "clients" ? (next.el as HTMLElement) : null;
      const cx = cl ? cl.getBoundingClientRect().left + parseFloat(cl.style.getPropertyValue("--sx") || "NaN") : NaN;
      const cy = cl ? parseFloat(cl.style.getPropertyValue("--sy") || "NaN") : NaN;
      /* للأسئلة (12-22): ما في خط من نص الشاشة؛ خط المراجعات نفسه بيكمّل نازل لهناك */
      const toFaq = dir === 1 && (next.el as HTMLElement | null)?.id === "faq";
      if (!still && !toFaq) setRun({ k: ++k, dir, x: bx ?? (isNaN(cx) ? undefined : cx), h: bh ?? (isNaN(cy) ? undefined : cy) });
      const t0 = performance.now();
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const step = (now: number) => {
        const p = D ? Math.min(1, (now - t0) / D) : 1;
        window.scrollTo({ top: y + (to - y) * ease(p), behavior: "instant" as ScrollBehavior });
        if (p < 1) { requestAnimationFrame(step); return; }
        window.scrollTo({ top: to, behavior: "instant" as ScrollBehavior });
        moving = false;
        quietUntil = performance.now() + 220;
        const sec = next.el as HTMLElement | null;
        if (sec && !still) { sec.classList.remove("is-arrive"); void sec.offsetWidth; sec.classList.add("is-arrive"); }
      };
      requestAnimationFrame(step);
      return true;
    };
    const busy = () => moving || performance.now() < quietUntil;

    const onWheel = (e: WheelEvent) => {
      if (locked() || e.ctrlKey || free(e.target)) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // سحب أفقي (دولاب الموظفين)
      e.preventDefault();
      if (busy()) { quietUntil = Math.max(quietUntil, performance.now() + 220); return; }
      if (Math.abs(e.deltaY) < 3) return;
      go(e.deltaY > 0 ? 1 : -1);
    };
    let x0 = 0;
    let y0 = 0;
    let fired = false;
    const onStart = (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; fired = false; };
    const onMove = (e: TouchEvent) => {
      if (locked() || free(e.target)) return;
      const dx = x0 - e.touches[0].clientX;
      const dy = y0 - e.touches[0].clientY;
      if (Math.abs(dx) > Math.abs(dy)) return; // سحب أفقي
      if (e.cancelable) e.preventDefault();
      if (fired || moving || Math.abs(dy) < 22) return;
      fired = true;
      go(dy > 0 ? 1 : -1);
    };
    const onKey = (e: KeyboardEvent) => {
      if (locked() || free(e.target)) return;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      if (!down && !up) return;
      e.preventDefault();
      if (!moving) go(down ? 1 : -1);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", refit);
      clearTimeout(fitT);
      clearTimeout(fitLater);
    };
  }, []);

  if (!run) return null;
  return (
    <div key={run.k} className={`sc-beam sc-beam--${run.dir === 1 ? "down" : "up"}`} style={run.x !== undefined ? ({ ["--bx" as string]: `${run.x}px`, ["--bh" as string]: `${run.h ?? 0}px` }) : undefined} aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setRun(null); }}>
      <i className="sc-beam__line" />
      <i className="sc-beam__head" />
    </div>
  );
}

/* ============ سؤال بين قسم الموظفين وعقل الشركة (طلبته 12-21):
   ثمانية أسماء تتجمّع بنقطة ضو واحدة = عقل واحد، وتنزل لقسم «نبني عقلاً لشركتك». */
export function Bridge() {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0); // 0 مخفي · 1 السؤال والأسماء · 2 تتجمّع · 3 الجواب
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const timers: number[] = [];
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      setStep(1);
      timers.push(window.setTimeout(() => setStep(2), 1700), window.setTimeout(() => setStep(3), 2400));
    }, { threshold: 0.45 });
    io.observe(el);
    return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, []);
  const n = EMPLOYEES.length;
  return (
    <section ref={ref} className={`sc-bridge is-s${step}`} aria-labelledby="bridge-h">
      <h2 id="bridge-h" className="sc-bridge__q">
        <span>{BRIDGE.q}</span> <span className="sc-bridge__q2">{BRIDGE.q2}</span>
      </h2>
      <div className="sc-bridge__crew" aria-hidden="true">
        {EMPLOYEES.map((e, i) => (
          <span key={e.name} className="sc-bridge__chip" style={{ ["--i" as string]: i, ["--x" as string]: i - (n - 1) / 2, ["--mx" as string]: (i % 4) - 1.5, ["--my" as string]: Math.floor(i / 4) - 0.5 }}>{e.name}</span>
        ))}
        <span className="sc-bridge__core" />
      </div>
      <p className="sc-bridge__a">
        {BRIDGE.aA}<em>{BRIDGE.aHi1}</em>{BRIDGE.aB}<em>{BRIDGE.aHi2}</em>{BRIDGE.aC}
      </p>
    </section>
  );
}

/* ============ «موظّفنا الـ AI يتّصل بك»: نافذة صغيرة للاسم والرقم */
export function CallMe({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const hp = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    setTimeout(() => first.current?.focus(), 60);
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { html.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  useEffect(() => { if (!open) { setErr(""); if (state === "done") { setState("idle"); setName(""); setPhone(""); } } }, [open, state]);

  if (!open) return null;

  const send = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) { setErr(CALL_ME.needName); return; }
    if (!hasMinPhoneDigits(phone) || !isInternationalWhatsApp(phone)) { setErr(CALL_ME.badPhone); return; }
    setErr("");
    setState("sending");
    try {
      const res = await fetch("/api/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, page: location.href, website: hp.current?.value ?? "" }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setState("done");
    } catch {
      setState("idle");
      setErr(CALL_ME.failed);
    }
  };

  return (
    <div className="sc-modal sc-callme" role="dialog" aria-modal="true" aria-label={CALL_ME.title} onClick={onClose}>
      <div className="sc-callme__box" onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className="sc-callme__x" aria-label={CALL_ME.close} onClick={onClose}><Close /></button>
        <span className="sc-callme__wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {state === "done" ? (
          <div className="sc-callme__done" role="status">
            <h3>{CALL_ME.doneH}</h3>
            <p>{CALL_ME.doneP}</p>
            <p className="sc-callme__num" dir="ltr">{phone}</p>
            <button type="button" className="sc-callme__go" onClick={onClose}>{CALL_ME.close}</button>
          </div>
        ) : (
          <form onSubmit={send} noValidate>
            <h3>{CALL_ME.title}</h3>
            <p className="sc-callme__sub">{CALL_ME.sub}</p>
            <label className="sc-callme__f">
              <span>{CALL_ME.name}</span>
              <input ref={first} value={name} onChange={(e) => setName(e.target.value)} placeholder={CALL_ME.namePh} autoComplete="name" maxLength={80} />
            </label>
            <label className="sc-callme__f">
              <span>{CALL_ME.phone}</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={CALL_ME.phonePh} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" maxLength={30} />
            </label>
            <input ref={hp} className="sc-callme__hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" />
            {err && <p className="sc-callme__err" role="alert">{err}</p>}
            <button type="submit" className="sc-callme__go" disabled={state === "sending"}>
              {state === "sending" ? CALL_ME.sending : CALL_ME.go}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
