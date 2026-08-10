"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useEscape, useScrollLock } from "@/lib/motion";
import { responseDelayMs } from "@/lib/chat-timing";
import { WHATSAPP } from "@/lib/strings";
import { Chevron, CloseMark, WhatsAppMark } from "./Marks";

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
  const session = useRef("");
  const initialized = useRef(false);

  useEffect(() => {
    if (!open || initialized.current) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem("sc-smartcrew-assistant-conversation") ?? "null");
      if (
        saved && typeof saved.sessionId === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(saved.sessionId)
        && Array.isArray(saved.msgs)
      ) {
        const restored = saved.msgs.filter((item: unknown): item is Msg => {
          if (!item || typeof item !== "object") return false;
          const value = item as Partial<Msg>;
          return (value.who === "you" || value.who === "bot")
            && typeof value.text === "string" && value.text.length <= 10_000;
        });
        session.current = saved.sessionId;
        setMsgs(restored.length ? restored : [{ who: "bot", text: t.mc.chatGreeting }]);
      }
    } catch { /* تخزين جلسة المتصفح تالف أو محجوب — نبدأ جلسة سليمة */ }
    if (!session.current) {
      session.current = Math.random().toString(36).slice(2) + Date.now().toString(36);
      setMsgs([{ who: "bot", text: t.mc.chatGreeting }]);
    }
    initialized.current = true;
  }, [open, t.mc.chatGreeting]);

  useEffect(() => {
    if (!initialized.current || !session.current || !msgs.length) return;
    try {
      sessionStorage.setItem("sc-smartcrew-assistant-conversation", JSON.stringify({ sessionId: session.current, msgs }));
    } catch { /* الخادم يحتفظ بالأرشيف حتى لو منع المتصفح التخزين المحلي */ }
  }, [msgs]);

  const send = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setErr("");
    setMsgs((m) => [...m, { who: "you", text: clean }]);
    setBusy(true);
    const minimumDelay = new Promise<void>((resolve) => setTimeout(resolve, responseDelayMs()));
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, sessionId: session.current }),
      });
      const data = await res.json().catch(() => ({}));
      await minimumDelay;
      if (res.ok && data?.reply) {
        setMsgs((m) => [...m, { who: "bot", text: String(data.reply) }]);
      } else {
        /* 503 = لم يُوصَل بعد؛ غير ذلك = عطل. الرسالتان مختلفتان لأن الأولى
           حالة معروفة نوجّه فيها الزائر لبديل، والثانية تستحق إعادة محاولة. */
        setErr(res.status === 503 ? "offline" : "failed");
      }
    } catch {
      await minimumDelay;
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
      {/* الروبوت المتحرّك بدل أيقونة الفقاعة الساكنة. SVG بحركة SMIL داخله،
          فيتحرّك من نفسه بلا أي مكتبة تشغيل — 3KB مضغوطاً، أخفّ من أيقونة.
          و<img> لا <svg> مضمّن: يمنع تسرّب معرّفات التدرّجات (i1، i2…) إلى
          مستند الصفحة حيث قد تصطدم بغيرها، ويُحمّل كسولاً، وتُلوّنه CSS من
          الخارج. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hermes-launch__bot" src="/assistant-robot.svg" alt="" aria-hidden="true" />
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
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { msgs, busy, err, send } = useChat(open);
  const [draft, setDraft] = useState("");

  useEscape(open, onClose);
  useScrollLock(open);

  /* Android Chrome keeps fixed elements attached to the layout viewport while the
     keyboard shrinks and offsets the visual viewport. Size and position the panel
     from VisualViewport, then re-anchor the transcript after every keyboard frame. */
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const viewport = window.visualViewport;
    let frame = 0;

    const syncViewport = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const height = viewport?.height ?? window.innerHeight;
        const top = viewport?.offsetTop ?? 0;
        panel.style.setProperty("--hermes-vv-height", `${height}px`);
        panel.style.setProperty("--hermes-vv-top", `${top}px`);
        const el = logRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      });
    };

    const input = inputRef.current;
    const onFocus = () => { syncViewport(); };
    syncViewport();
    viewport?.addEventListener("resize", syncViewport);
    viewport?.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);
    input?.addEventListener("focus", onFocus);

    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", syncViewport);
      viewport?.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
      input?.removeEventListener("focus", onFocus);
      panel.style.removeProperty("--hermes-vv-height");
      panel.style.removeProperty("--hermes-vv-top");
    };
  }, [open]);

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
      ref={panelRef}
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
        {busy && (
          <p className="bubble bubble--bot is-thinking" aria-label={t.mc.chatThinking}>
            <span>{t.mc.chatThinking}</span>
            <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
          </p>
        )}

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
