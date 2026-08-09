"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useEscape } from "@/lib/motion";
import { WHATSAPP } from "@/lib/strings";
import { ChatMark, Chevron, CloseMark, WhatsAppMark } from "./Marks";

interface Msg { who: "you" | "bot"; text: string }

/* المحادثة تعيش هنا لا في إطار مضمّن: محرّك هيرميس على الـVPS لا يلزمه أن يملك
   واجهة، ولا أن يفتح CORS، ولا أن يسمح بالتضمين. يكفي أن يأخذ نصّاً ويعيد نصّاً،
   و/api/chat عندنا هو الوسيط الذي يحمل التوكن ويخفي عنوانه.
   والمكسب الثاني أن اللوحة تبقى بلغة الموقع البصرية بدل واجهة طرف ثالث. */
function useChat(open: boolean) {
  const { t } = useLang();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<"" | "offline" | "failed">("");
  /* معرّف الجلسة يبقى في الذاكرة فقط — لا نكتب شيئاً عن الزائر على قرصه */
  const session = useRef("");

  useEffect(() => {
    if (!open || session.current) return;
    session.current = Math.random().toString(36).slice(2) + Date.now().toString(36);
    setMsgs([{ who: "bot", text: t.mc.chatGreeting }]);
  }, [open, t.mc.chatGreeting]);

  const send = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setErr("");
    setMsgs((m) => [...m, { who: "you", text: clean }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, sessionId: session.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.reply) {
        setMsgs((m) => [...m, { who: "bot", text: String(data.reply) }]);
      } else {
        /* 503 = لم يُوصَل بعد؛ غير ذلك = عطل. الرسالتان مختلفتان لأن الأولى
           حالة معروفة نوجّه فيها الزائر لبديل، والثانية تستحق إعادة محاولة. */
        setErr(res.status === 503 ? "offline" : "failed");
      }
    } catch {
      setErr("failed");
    } finally {
      setBusy(false);
    }
  }, [busy]);

  return { msgs, busy, err, send };
}

/* المُطلِق — يبقى تابعاً بصرياً: نص صغير وحدّ رفيع، لا زر أساسي.
   قاعدة الـ CTA الواحد محفوظة: النموذج هو النداء، وهيرميس وواتساب تحته. */
export function HermesLaunch({ onOpen, hidden }: { onOpen: () => void; hidden: boolean }) {
  const { t } = useLang();
  return (
    <button
      type="button"
      className="hermes-launch"
      onClick={onOpen}
      style={hidden ? { opacity: 0, pointerEvents: "none" } : undefined}
      aria-hidden={hidden ? true : undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      <ChatMark size={13} />
      <span>{t.mc.hermesName}</span>
    </button>
  );
}

export function HermesPanel({
  open,
  onClose,
  onCta,
}: {
  open: boolean;
  onClose: () => void;
  onCta: () => void;
}) {
  const { t } = useLang();
  const closeRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { msgs, busy, err, send } = useChat(open);
  const [draft, setDraft] = useState("");

  useEscape(open, onClose);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => closeRef.current?.focus(), 60);
    return () => clearTimeout(id);
  }, [open]);

  /* كل رسالة جديدة تنزل بالسجلّ لأسفله — وإلا بقي الزائر ينظر لرسالة قديمة */
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, busy]);

  const submit = () => {
    const text = draft;
    setDraft("");
    void send(text);
    inputRef.current?.focus();
  };

  return (
    <aside
      className={`hermes${open ? " is-open" : ""}`}
      role="dialog"
      aria-modal="false"
      aria-label={t.mc.hermesAria}
      aria-hidden={open ? undefined : true}
    >
      <div className="hermes__head">
        <span className="hermes__id">
          <b>{t.mc.hermesName}</b>
          <span>{t.mc.hermesRole}</span>
        </span>
        <button type="button" className="icon-btn" ref={closeRef} onClick={onClose} aria-label={t.mc.close}>
          <CloseMark size={14} />
        </button>
      </div>

      <div className="hermes__body" ref={logRef} role="log" aria-label={t.mc.chatLog} aria-live="polite">
        {msgs.map((m, i) => (
          <p key={i} className={`bubble bubble--${m.who}`}>{m.text}</p>
        ))}
        {busy && <p className="bubble bubble--bot is-thinking">{t.mc.chatThinking}</p>}

        {err === "offline" && (
          <>
            <div className="hermes__status">{t.mc.hermesStatus}</div>
            <p className="hermes__note">{t.mc.chatErrOffline}</p>
            <div className="hermes__foot">
              <button type="button" className="btn btn--solid" onClick={() => { onClose(); onCta(); }}>
                {t.cta}
              </button>
              {WHATSAPP && (
                <a className="btn btn--quiet" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                  <WhatsAppMark size={13} />
                  <span>{t.mc.whatsapp}</span>
                </a>
              )}
            </div>
          </>
        )}
        {err === "failed" && <p className="hermes__note">{t.mc.chatErrFailed}</p>}
      </div>

      {/* حقل الكتابة يختفي حين يكون هيرميس غير موصول — لا نعرض حقلاً لا يوصل شيئاً */}
      {err !== "offline" && (
        <form
          className="hermes__ask"
          onSubmit={(e) => { e.preventDefault(); submit(); }}
        >
          <textarea
            ref={inputRef}
            className="hermes__input"
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            /* Enter يرسل، Shift+Enter سطر جديد — عرف المحادثات */
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
            }}
            placeholder={t.mc.chatPlaceholder}
            aria-label={t.mc.chatPlaceholder}
            disabled={busy}
          />
          <button type="submit" className="btn" disabled={busy || !draft.trim()} aria-label={t.mc.chatSend}>
            <Chevron size={13} />
          </button>
        </form>
      )}
    </aside>
  );
}
