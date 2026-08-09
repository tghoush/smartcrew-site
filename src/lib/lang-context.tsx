"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { STRINGS, type Lang, type Strings } from "./strings";

interface LangValue {
  lang: Lang;
  t: Strings;
  toggle: () => void;
}

const LangContext = createContext<LangValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");

  /* استرجاع اللغة المحفوظة بعد أول رندر (تجنّب اختلاف SSR/عميل) */
  useEffect(() => {
    const saved = localStorage.getItem("sc-lang");
    if (saved === "en") setLang("en");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title =
      lang === "ar"
        ? "سمارت كرو SmartCrew — فريقك يقود، والذكاء الاصطناعي ينفّذ بلا توقّف."
        : "SmartCrew — Your team leads. AI executes, without pause.";
    localStorage.setItem("sc-lang", lang);
  }, [lang]);

  const value: LangValue = {
    lang,
    t: STRINGS[lang],
    toggle: () => setLang((l) => (l === "ar" ? "en" : "ar")),
  };

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used within LangProvider");
  return ctx;
}
