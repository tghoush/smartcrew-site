"use client";

import { useCallback, useEffect, useRef } from "react";
import { useLang } from "@/lib/lang-context";
import { stagger, useEscape, useScrollLock } from "@/lib/motion";
import { SECTIONS } from "@/lib/sections";
import { ChevronMark, CloseMark } from "./Marks";
import { Scene } from "./Media";

export function Menu({
  open,
  onClose,
  onCta,
}: {
  open: boolean;
  onClose: () => void;
  onCta: () => void;
}) {
  const { t, lang } = useLang();
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useScrollLock(open);
  useEscape(open, onClose);

  /* نحفظ من فتح القائمة ونرجّع له الفوكس عند الإغلاق */
  useEffect(() => {
    if (open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const id = setTimeout(() => closeRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
    opener.current?.focus();
  }, [open]);

  const go = useCallback(() => onClose(), [onClose]);

  return (
    <div
      className={`menu${open ? " is-open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.mc.menuAria}
      aria-hidden={open ? undefined : true}
    >
      <Scene scene="north" className="menu__scene" />

      <div className="menu__head">
        <a className="brand" href="#home" onClick={go}>
          <ChevronMark size={26} />
          <span className="brand__word">
            <span>{t.brandName}</span>
            {lang === "ar" && <small className="lat">{t.brandSub}</small>}
          </span>
        </a>
        <button type="button" className="menu__close" ref={closeRef} onClick={onClose}>
          <span>{t.mc.close}</span>
          <CloseMark size={14} />
        </button>
      </div>

      <nav className="menu__nav" aria-label={t.mc.deckAria}>
        {SECTIONS.map((s, i) => (
          <a key={s.id} className="menu__link" href={`#${s.id}`} style={stagger(i)} onClick={go}>
            {s.label(t)}
          </a>
        ))}
      </nav>

      <div className="menu__foot">
        <span className="micro">{t.footTag}</span>
        <button type="button" className="btn btn--solid" onClick={() => { onClose(); onCta(); }}>
          {t.navCta}
        </button>
      </div>
    </div>
  );
}
