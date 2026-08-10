"use client";

import { useEffect, useState, type CSSProperties } from "react";

/* ترتيب ظهور العنصر داخل شريحته — تقرأه CSS من --i وتحوّله إلى تأخير */
export const stagger = (i: number): CSSProperties => ({ "--i": i } as CSSProperties);

export interface DeckState {
  /* غادرنا الشريحة الأولى؟ عندها ينسحب الهيدر ويبقى المشهد وحده.
     (حلّ محلّ `scrolled` الذي كان يقود خلفية الهيدر — الخلفية أُزيلت.) */
  pastHero: boolean;
}

/* محرّك الديك — مسار واحد لكل شيء: قياس مباشر للمستطيلات بدل IntersectionObserver.
   السبب: المراقب لا يُطلق إطلاقاً ما دام المستند مخفياً (تبويب في الخلفية، معاينة،
   لقطة زاحف)، فتبقى النصوص شفافة. القياس المباشر يعمل في كل الحالات، ويُستدعى
   عند التمرير (داخل rAF) وعند التحميل والتحجيم وعودة الظهور. */
export function useDeckEngine(ids: string[]): DeckState {
  const [pastHero, setPastHero] = useState(false);
  const key = ids.join(",");

  useEffect(() => {
    const slides = Array.from(document.querySelectorAll<HTMLElement>("[data-slide]"));
    if (!slides.length) return;

    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let ticking = false;
    let max = 1;
    let wasPast = false;

    const measure = () => { max = Math.max(1, root.scrollHeight - innerHeight); };

    const settle = () => {
      const vh = innerHeight;
      /* قبل أن يأخذ الإطار أبعاده الحقيقية، أي قسمة على vh تعطي Infinity */
      if (!vh) return;
      const mid = vh / 2;

      for (const s of slides) {
        const r = s.getBoundingClientRect();
        /* الشريحة لم تأخذ ارتفاعها بعد (قبل تطبيق الستايل)؟ كل الشرائح تبدو داخل الإطار
           فتُثبَّت كلها «ظاهرة» ويضيع الظهور المتدرّج. ننتظر حتى يستقرّ الارتفاع. */
        if (r.height < vh * 0.35) continue;

        const visible = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        const span = Math.min(r.height, vh);
        const ratio = span > 0 ? visible / span : 0;

        /* الدخول يُثبَّت مرة واحدة — لا وميض عند الرجوع للأعلى */
        if (ratio >= 0.22) s.dataset.in = "true";

        if (reduce) continue;
        const inner = s.querySelector<HTMLElement>(".media__inner");
        if (!inner) continue;
        /* خارج النطاق المرئي بهامش؟ لا نلمسه */
        if (r.bottom < -vh * 0.3 || r.top > vh * 1.3) continue;
        const p = (r.top + r.height / 2 - mid) / vh;
        inner.style.setProperty("--par", Math.max(-1.2, Math.min(1.2, p)).toFixed(3));
      }
    };

    const paint = () => {
      ticking = false;
      const y = scrollY;

      /* «غادرنا الشريحة الأولى» يُقاس من الشريحة نفسها لا من رقم ثابت:
         ارتفاعها يختلف بين الهاتف والديسكتوب، وأي عتبة بالبكسل تكذب على أحدهما. */
      const hero = slides[0].getBoundingClientRect();
      const nowPast = hero.bottom < innerHeight * 0.55;
      if (nowPast !== wasPast) { wasPast = nowPast; setPastHero(nowPast); }

      root.style.setProperty("--progress", Math.min(Math.max(y / max, 0), 1).toFixed(4));
      settle();
    };

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    const onResize = () => { measure(); paint(); };
    const onVisible = () => { if (!document.hidden) onResize(); };

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    addEventListener("load", onResize);
    document.addEventListener("visibilitychange", onVisible);

    onResize();
    /* الخطوط والصور تغيّر الارتفاعات بعد أول رسم — نعيد القياس مرتين بهدوء */
    const t1 = setTimeout(onResize, 260);
    const t2 = setTimeout(onResize, 1200);
    document.fonts?.ready.then(onResize).catch(() => {});

    return () => {
      clearTimeout(t1); clearTimeout(t2);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("load", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key]);

  return { pastHero };
}

/* قفل التمرير — عدّاد مشترك حتى لا يفكّ إغلاقُ لوحةٍ قفلَ لوحةٍ أخرى ما زالت مفتوحة */
let locks = 0;
/* موضع التمرير لحظة أول قفل — يُستعاد عند آخر فتح */
let lockedAt = 0;

/* سفاري iOS يتجاهل ‎overflow:hidden‎ على html/body في التمرير باللمس: الصفحة
   تظلّ تنزلق خلف اللوحة، وحين يفتح الكيبورد يزيح سفاري إطار التخطيط ليُظهر
   حقل الكتابة فتنجرف اللوحة الثابتة معه. العلاج الوحيد الذي يصمد هناك هو
   تثبيت body نفسه وإزاحته بمقدار التمرير، ثم إرجاعه عند الفتح.

   ولا يُطبَّق إلا على iOS: تثبيت body تقنية ثقيلة تمسّ القائمة والنموذج
   والشات معاً، ولا داعي لحملها على متصفّحات يكفيها ‎overflow:hidden‎.
   ولا يوجد اختبار قدرة يكشف هذه العلّة — فالكشف بالمنصّة، وiPadOS يعرّف
   نفسه «MacIntel» فيلزم فحص اللمس معه. */
const isIOS = (): boolean => {
  if (typeof navigator === "undefined") return false;
  const p = navigator.platform || "";
  return /iP(hone|ad|od)/.test(p) || (/Mac/.test(p) && navigator.maxTouchPoints > 1);
};

export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const ios = isIOS();
    if (locks === 0) {
      lockedAt = window.scrollY;
      if (ios) {
        const b = document.body.style;
        b.position = "fixed";
        b.top = `-${lockedAt}px`;
        b.insetInline = "0";
        b.width = "100%";
      }
    }
    locks += 1;
    document.documentElement.classList.add("is-locked");
    return () => {
      locks = Math.max(0, locks - 1);
      if (locks > 0) return;
      document.documentElement.classList.remove("is-locked");
      if (!ios) return;
      const b = document.body.style;
      b.position = ""; b.top = ""; b.insetInline = ""; b.width = "";
      /* ‎scroll-behavior:smooth‎ على html يحوّل الإرجاع إلى رحلة مرئية عبر
         الصفحة كلها — الإرجاع يجب أن يكون فورياً وغير مرئي. */
      window.scrollTo({ top: lockedAt, left: 0, behavior: "instant" as ScrollBehavior });
    };
  }, [locked]);
}

/* Esc يغلق — سلوك موحّد للقائمة ولوحة هيرميس */
export function useEscape(active: boolean, onEscape: () => void): void {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onEscape(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, onEscape]);
}
