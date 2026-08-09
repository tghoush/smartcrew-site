"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS, WHATSAPP } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media } from "../mc/Media";
import { ChatMark, Chevron, WhatsAppMark } from "../mc/Marks";

/* التواصل — النموذج الشغّال هو النداء الوحيد.
   هيرميس وواتساب بحجم أصغر وبلون أخفت: حاضران بلا منافسة. */
export function Contact({ onCta, onChat }: { onCta: () => void; onChat: () => void }) {
  const { t } = useLang();

  return (
    <Slide id="contact" label={t.mc.contact} media={<Media {...CLIPS.contact} scene="approach" />}>
      <div className="split">
        <div className="stack">
          <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t.offerH}</h2>
          <p className="body rv" style={stagger(1)}>{t.offerP}</p>
        </div>

        <div className="stack">
          <ul className="run rv" style={stagger(2)}>
            <li>{t.offer1}</li>
            <li>{t.offer2}</li>
            <li>{t.offer3}</li>
          </ul>

          <div className="contact__actions rv" style={stagger(3)}>
            <button type="button" className="btn btn--solid btn--lg" onClick={onCta}>
              <span>{t.cta}</span>
              <Chevron size={13} />
            </button>
            <span className="micro">{t.micro}</span>
          </div>

          <div className="contact__alt rv" style={stagger(4)}>
            <button type="button" onClick={onChat}>
              <ChatMark size={13} />
              <span>{t.mc.hermesCta}</span>
            </button>
            {WHATSAPP && (
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                <WhatsAppMark size={13} />
                <span>{t.mc.whatsapp}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </Slide>
  );
}
