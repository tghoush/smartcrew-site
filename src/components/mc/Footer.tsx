"use client";

import { useLang } from "@/lib/lang-context";
import { WHATSAPP } from "@/lib/strings";
import { ChatMark, ChevronMark, WhatsAppMark } from "./Marks";

/* التذييل — صار مرسى كل ما نزل عن الشرائح:
   · قنوات التواصل الثانوية (المساعد + واتساب) بعد رفعها عن شريحة التواصل.
   · العنوان الألماني الكامل كما تكتبه الشركات هناك — عنوان حقيقي معلن
     يقول «شركة قائمة في مكان معروف» أكثر مما يقوله أي سطر تسويقي.
   قائمة روابط الأقسام وسطر «مقرّنا فولفسبورغ…» موقوفتان مؤقتاً بطلب المالك
   (2026-08-10) — الكود محفوظ أدناه بلا حذف، ويعود بإزالة التعليق. */
export function Footer({ onCta, onChat }: { onCta: () => void; onChat: () => void }) {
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
            <button type="button" className="btn btn--quiet" onClick={onChat}>
              <ChatMark size={13} />
              <span>{t.mc.hermesCta}</span>
            </button>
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

        {/* العنوان لاتيني في اللغتين — اسم شارع ألماني لا يُترجم ولا يُقلب */}
        <address className="foot__addr">
          <span className="label">{t.addrLabel}</span>
          <span className="lat">{t.addr1}</span>
          <span className="lat">{t.addr2}</span>
        </address>
      </div>

      {/* park — قائمة أقسام الصفحة، موقوفة بطلب المالك 2026-08-10
      <nav className="foot__links" aria-label={t.mc.deckAria}>
        {SECTIONS.slice(1).map((s) => (
          <a key={s.id} href={`#${s.id}`}>{s.label(t)}</a>
        ))}
      </nav>
      <div className="foot__bottom">{t.clientsLabel}</div>
      */}
    </footer>
  );
}
