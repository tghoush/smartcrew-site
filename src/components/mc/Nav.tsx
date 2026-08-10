"use client";

import { useLang } from "@/lib/lang-context";
import { ChevronMark } from "./Marks";

/* الهيدر يعيش في الشريحة الأولى فقط. بعدها تصير الصفحة عرضاً سينمائياً:
   مشهد ونصّ ونداء واحد، بلا أي شريط فوقه. `quiet` هو هذا الانسحاب. */
export function Nav({
  quiet,
  menuOpen,
  onCta,
  onMenu,
}: {
  quiet: boolean;
  menuOpen: boolean;
  onCta: () => void;
  onMenu: () => void;
}) {
  const { t, lang, toggle } = useLang();

  return (
    <nav className={`nav${quiet ? " is-quiet" : ""}`} aria-label={t.navAria}>
      <a className="brand" href="#home">
        <ChevronMark size={28} />
        <span className="brand__word">
          <span>{t.brandName}</span>
          {/* السطر اللاتيني المُتباعد يظهر في العربية فقط — لا تباعد على حروف عربية أبداً */}
          {lang === "ar" && <small className="lat">{t.brandSub}</small>}
        </span>
      </a>

      <div className="nav__links" aria-label={t.navLinksAria}>
        <a href="#knowledge">{t.navWork}</a>
        {/* «كيف نعمل» يقصد الآن الشريحة التي تحمل هذا الاسم حرفياً (الثانية)،
            لا شريحة الخطوات الأربع في العمق — كان الرابط يقفز فوقها */}
        <a href="#how">{t.navProcess}</a>
        <a href="#outcomes">{t.navResults}</a>
      </div>

      <div className="nav__actions">
        <button type="button" className="btn" onClick={onCta}>{t.navCta}</button>
        <button
          type="button"
          /* بالعربية يكون النص «EN» لاتينياً؛ بالإنجليزية يكون «عربي» — فالتنسيق بالحرف لا باللغة */
          className={`btn lang-toggle${lang === "ar" ? " lang-toggle--lat" : ""}`}
          onClick={toggle}
          aria-label={t.langAria}
        >
          {t.toggle}
        </button>
        <button
          type="button"
          className="menu-btn"
          onClick={onMenu}
          aria-label={t.mc.menu}
          aria-expanded={menuOpen}
        >
          <i /><i /><i />
        </button>
      </div>
    </nav>
  );
}
