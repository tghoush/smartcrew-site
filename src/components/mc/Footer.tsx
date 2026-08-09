"use client";

import { useLang } from "@/lib/lang-context";
import { SECTIONS } from "@/lib/sections";
import { WHATSAPP } from "@/lib/strings";
import { ChevronMark, WhatsAppMark } from "./Marks";

export function Footer({ onCta }: { onCta: () => void }) {
  const { t, lang } = useLang();

  return (
    <footer className="foot">
      <div className="foot__top">
        <div className="stack">
          <a className="brand" href="#home">
            <ChevronMark size={26} />
            <span className="brand__word">
              <span>{t.brandName}</span>
              {lang === "ar" && <small className="lat">{t.brandSub}</small>}
            </span>
          </a>
          <p className="body">{t.footTag}</p>
          <div className="contact__actions">
            <button type="button" className="btn" onClick={onCta}>{t.navCta}</button>
            {WHATSAPP && (
              <a
                className="btn btn--quiet"
                href={`https://wa.me/${WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppMark size={13} />
                <span>{t.mc.whatsapp}</span>
              </a>
            )}
          </div>
        </div>

        <nav className="foot__links" aria-label={t.mc.deckAria}>
          {SECTIONS.slice(1).map((s) => (
            <a key={s.id} href={`#${s.id}`}>{s.label(t)}</a>
          ))}
        </nav>
      </div>

      <div className="foot__bottom">{t.clientsLabel}</div>
    </footer>
  );
}
