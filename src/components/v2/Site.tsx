"use client";

import "@/app/v2.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { LangProvider } from "@/lib/lang-context";
import { WHATSAPP } from "@/lib/strings";
import { BRANDS } from "@/lib/brands";
import { NAV } from "@/lib/v2-content";
import { LeadForm } from "../LeadForm";
import { Hero, type CallChoice } from "./Hero";
import { Employees } from "./Employees";
import { Brain } from "./Brain";
import { About } from "./About";
import { Bridge, CallMe, Warp } from "./Extra";
import { Burger, Chevrons, Close, WhatsApp } from "./Icons";

/* الصفحة الجديدة عربية فقط حالياً: لا نترك لغة إنجليزية محفوظة من الموقع
   القديم تقلب اتجاه الصفحة. */
if (typeof window !== "undefined") {
  try { localStorage.setItem("sc-lang", "ar"); } catch { /* وضع خاص */ }
}

const WA_HREF = WHATSAPP ? `https://wa.me/${WHATSAPP}` : "";

function Brand() {
  return (
    <a className="sc-brand" href="#top" aria-label="سمارت كرو">
      <span className="sc-brand__mark"><Chevrons size={22} /></span>
      <span className="sc-brand__txt">
        <b>سمارت كرو</b>
        <small>SMARTCREW</small>
      </span>
    </a>
  );
}

function TopBar({ onWrite }: { onWrite: () => void }) {
  const [open, setOpen] = useState(false);
  const wa = (cls: string) =>
    WA_HREF ? (
      <a className={cls} href={WA_HREF} target="_blank" rel="noopener">
        <WhatsApp size={17} /> واتساب
      </a>
    ) : (
      <button type="button" className={cls} onClick={onWrite}>
        <WhatsApp size={17} /> واتساب
      </button>
    );
  return (
    <header className="sc-top">
      <Brand />
      <nav className="sc-links" aria-label="أقسام الصفحة">
        {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
      </nav>
      {wa("sc-wa")}
      <button
        type="button"
        className="sc-burger"
        aria-label={open ? "إغلاق القائمة" : "القائمة"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <Close /> : <Burger />}
      </button>
      {open && (
        <div className="sc-menu" onClick={() => setOpen(false)}>
          {NAV.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
          {wa("sc-menu__wa")}
        </div>
      )}
    </header>
  );
}

function Clients() {
  return (
    <section className="sc-clients" id="clients" aria-labelledby="clients-h">
      <h2 id="clients-h" className="sc-eyebrow">عملاؤنا</h2>
      <ul className="sc-clients__row">
        {BRANDS.map((b) => (
          <li key={b.file} style={{ ["--s" as string]: b.scale }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/brands/${b.file}.png`} alt={b.ar} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Foot() {
  return (
    <footer className="sc-foot">
      <Brand />
      <p>© {new Date().getFullYear()} سمارت كرو</p>
    </footer>
  );
}

/* موظّف الـ AI بالخلفية (طلبته 12-21): فيديو يتحرّك وواضح، على الكمبيوتر فقط، ويوقف لمّا القسم مش ظاهر */
function HeroRobot() {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || !window.matchMedia("(min-width:900px)").matches) return;
    setOn(true);
    const v = () => el.querySelector("video");
    const io = new IntersectionObserver(([en]) => {
      const vid = v();
      if (!vid) return;
      if (en.isIntersecting) vid.play().catch(() => {});
      else vid.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="sc-hero__robot" ref={box} aria-hidden="true">
      <link rel="preload" as="image" href="/media/hero-robot.jpg" media="(min-width: 900px)" fetchPriority="high" />
      {on && (
        <video muted loop playsInline autoPlay preload="auto" poster="/media/hero-robot.jpg">
          <source src="/media/hero-robot.webm" type="video/webm" />
          <source src="/media/hero-robot.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}

function Page() {
  const ready = true; /* بلا حركة افتتاح (طلبتها 12-21): الصفحة تفتح جاهزة */
  const [formOpen, setFormOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  const openForm = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setFormOpen(true);
  }, []);
  const closeForm = useCallback(() => {
    setFormOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);
  const write = useCallback(() => {
    if (WA_HREF) window.open(WA_HREF, "_blank", "noopener");
    else openForm();
  }, [openForm]);

  const choose = useCallback(
    (c: CallChoice) => {
      if (c === "call") setCallOpen(true);
      else if (c === "write") write();
      else openForm();
    },
    [openForm, write],
  );

  const closeCall = useCallback(() => setCallOpen(false), []);

  return (
    <div className="sc-site">
      <div className="sc-hero-wrap">
        <HeroRobot />
        <TopBar onWrite={write} />
        <Hero onChoose={choose} ready={ready} />
      </div>
      <Employees onHire={openForm} />
      <Bridge />
      <Brain onCta={openForm} />
      <About onCta={openForm} />
      <Clients />
      <Foot />

      <CallMe open={callOpen} onClose={closeCall} />
      <Warp />
      <LeadForm open={formOpen} onClose={closeForm} />
    </div>
  );
}

export function Site() {
  return (
    <LangProvider>
      <Page />
    </LangProvider>
  );
}
