"use client";

import { useCallback, useRef, useState } from "react";
import { LangProvider } from "@/lib/lang-context";
import { useDeckEngine } from "@/lib/motion";
import { SECTION_IDS } from "@/lib/sections";
import { Nav } from "./mc/Nav";
import { Menu } from "./mc/Menu";
import { Footer } from "./mc/Footer";
import { HermesLaunch, HermesPanel } from "./mc/Hermes";
import { Hero } from "./slides/Hero";
import { How } from "./slides/How";
import { Areas } from "./slides/Areas";
import { Problem, Knowledge } from "./slides/Story";
import { Process, Brands, Proof } from "./slides/Method";
import { Contact } from "./slides/Contact";
import { LeadForm } from "./LeadForm";

/* الشرائح المركّبة فعلياً — يقرأها المحرّك */
const RENDERED = SECTION_IDS;

function Deck() {
  const [formOpen, setFormOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const { pastHero } = useDeckEngine(RENDERED);

  /* نلتقط زر الفتح لحظة الضغط، ونرجّع له الفوكس بعد الإغلاق */
  const opener = useRef<HTMLElement | null>(null);
  const openForm = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setFormOpen(true);
  }, []);
  const closeForm = useCallback(() => {
    setFormOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  return (
    <>
      <Nav
        quiet={pastHero && !menuOpen}
        menuOpen={menuOpen}
        onCta={openForm}
        onMenu={() => setMenuOpen(true)}
      />
      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} onCta={openForm} />

      <main className="deck">
        {/* الترتيب هنا هو ترتيب الصفحة الفعلي، و SECTIONS هو ترتيب التنقّل —
            لا بدّ أن يتطابقا. المشكلة ثم الحل أولاً، وبعدهما نعدّد ما نعمله. */}
        <Hero onCta={openForm} />
        <How />
        <Problem />
        <Knowledge />
        <Areas />
        <Process />
        <Brands />
        <Proof />
        <Contact onCta={openForm} />
      </main>

      <Footer onCta={openForm} onChat={() => setChatOpen(true)} />

      <HermesLaunch onOpen={() => setChatOpen(true)} hidden={formOpen || menuOpen || chatOpen} />
      <HermesPanel open={chatOpen} onClose={() => setChatOpen(false)} onCta={openForm} />

      <LeadForm open={formOpen} onClose={closeForm} />
    </>
  );
}

export function Landing() {
  return (
    <LangProvider>
      <Deck />
    </LangProvider>
  );
}
