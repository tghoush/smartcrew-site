"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useScrollLock } from "@/lib/motion";
import { BOOKING_URL, WHATSAPP, type Question } from "@/lib/strings";
import { isValidEmail, hasMinPhoneDigits, isInternationalWhatsApp } from "@/lib/validation";
import { ArrowMark, CheckMark, ChevronMark, CloseMark, WhatsAppMark } from "./mc/Marks";
import { Scene } from "./mc/Media";

type Answers = Partial<Record<Question["key"], string>>;
type SendState = "idle" | "sending" | "failed" | "rate_limited";
const MULTI_SEPARATOR = " | ";

export function LeadForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useLang();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [shake, setShake] = useState(0);
  const [sendState, setSendState] = useState<SendState>("idle");
  const overlayRef = useRef<HTMLDivElement>(null);
  const hpRef = useRef<HTMLInputElement>(null);

  const total = t.questions.length;
  const isSuccess = current >= total;

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setCurrent(0);
    setSendState("idle");
    setErrors({}); /* لا رسالة خطأ قديمة تستقبل الزائر عند إعادة الفتح */
  }, [open]);

  /* تركيز حقل الإدخال عند تغيّر الخطوة */
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      overlayRef.current
        ?.querySelector<HTMLInputElement>(".q.is-active .q__input")
        ?.focus();
    }, 480);
    return () => clearTimeout(id);
  }, [open, current]);

  const showError = (i: number, msg: string) => {
    setErrors((e) => ({ ...e, [i]: msg }));
    setShake((s) => s + 1);
  };
  const hideError = (i: number) =>
    setErrors((e) => { const n = { ...e }; delete n[i]; return n; });

  /* تبديل اللغة يجب ألّا يُبقي رسالة خطأ باللغة القديمة */
  useEffect(() => { setErrors({}); }, [t]);

  const validate = useCallback((i: number): boolean => {
    const q = t.questions[i];
    if (!q) return true;
    const v = (answers[q.key] ?? "").trim();
    if (!v) { showError(i, t.required); return false; }
    if (q.type === "email" && !isValidEmail(v)) { showError(i, t.badEmail); return false; }
    if (q.type === "tel" && !hasMinPhoneDigits(v)) { showError(i, t.badTel); return false; }
    if (q.type === "tel" && !isInternationalWhatsApp(v)) { showError(i, t.badIntlTel); return false; }
    return true;
  }, [answers, t]);

  /* الإرسال — نفس الحمولة، عبر /api/lead بانتظار ردّ حقيقي */
  const submit = useCallback(async (): Promise<boolean> => {
    if (hpRef.current?.value) return true; /* فخ السبام: نتجاهل بصمت */
    const payload = {
      ...answers, lang,
      page: location.href,
      submittedAt: new Date().toISOString(),
      website: hpRef.current?.value ?? "",
    };
    try { localStorage.setItem("sc-last-lead", JSON.stringify(payload)); } catch { /* تخزين محلي اختياري */ }
    setSendState("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12_000), /* شبكة معلّقة ≠ زر مقفول للأبد */
      });
      if (res.status === 429) { setSendState("rate_limited"); return false; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSendState("idle");
      setAnswers({}); /* نجح؟ نفرّغ الإجابات — إعادة الفتح لا تعيد إرسال نفس الليد بالغلط */
      return true;
    } catch (err) {
      console.warn("SmartCrew: فشل الإرسال", err);
      setSendState("failed");
      return false;
    }
  }, [answers, lang]);

  const advance = useCallback(async () => {
    if (current >= total || sendState === "sending") return;
    if (!validate(current)) return;
    if (current === total - 1) {
      const ok = await submit();
      if (!ok) return; /* نبقى على الخطوة الأخيرة ونعرض الخطأ — لا ضياع صامت */
    }
    setCurrent((c) => c + 1);
  }, [current, total, validate, submit, sendState]);

  /* مرجع حي لآخر advance — حتى يعمل التقدّم التلقائي حتى لو صار سؤال الاختيار أخيراً يوماً ما */
  const advanceRef = useRef(advance);
  useEffect(() => { advanceRef.current = advance; }, [advance]);
  const currentRef = useRef(current);
  useEffect(() => { currentRef.current = current; }, [current]);

  const selectChoice = useCallback((q: Question, value: string) => {
    const i = t.questions.indexOf(q);
    if (q.type === "multiChoice") {
      setAnswers((a) => {
        const selected = (a[q.key] ?? "").split(MULTI_SEPARATOR).filter(Boolean);
        const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
        return { ...a, [q.key]: next.join(MULTI_SEPARATOR) };
      });
      hideError(i);
      return; /* متعدد الخيارات: زر «حسناً» هو الذي ينقل للخطوة التالية */
    }
    setAnswers((a) => ({ ...a, [q.key]: value }));
    hideError(i);
    /* تقدّم تلقائي بعد لحظة — فقط إذا ما زلنا على نفس الخطوة */
    setTimeout(() => {
      if (currentRef.current !== i) return;
      if (i < total - 1) setCurrent(i + 1);
      else void advanceRef.current(); /* سؤال أخير من نوع اختيار → يمرّ بالتحقق والإرسال */
    }, 280);
  }, [t, total]);

  /* لوحة المفاتيح: Esc إغلاق، Enter تقدّم، أرقام للاختيارات، حبس Tab */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key === "Tab") {
        /* :not([tabindex="-1"]) يستثني فخ السبام — وإلا وقع Shift+Tab بحقل مخفي وضاع الليد */
        const focusable = [...(overlayRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]):not([tabindex="-1"]), iframe') ?? [])]
          .filter((el) => getComputedStyle(el).visibility !== "hidden" && el.offsetParent !== null);
        if (focusable.length) {
          const first = focusable[0], last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); return; }
          if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); return; }
        }
      }
      if (e.key === "Enter" && current < total) {
        /* فوكس على زر/رابط؟ خلّي Enter يفعّله طبيعياً (إغلاق، رجوع…) بدل خطفه للتقدّم */
        const el = document.activeElement;
        if (el instanceof HTMLButtonElement || el instanceof HTMLAnchorElement) return;
        e.preventDefault(); void advance(); return;
      }
      const q = t.questions[current];
      if (q && (q.type === "choice" || q.type === "multiChoice") && /^[1-9]$/.test(e.key)) {
        const idx = +e.key - 1;
        if (idx < q.choices.length) selectChoice(q, q.choices[idx]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, current, total, advance, t, onClose, selectChoice]);

  const progress = Math.round((Math.min(current, total) / total) * 100);

  if (!open) return null;

  return (
    <div className="overlay" ref={overlayRef} role="dialog" aria-modal="true" aria-label={t.formAria}>
      <Scene scene="approach" className="overlay__scene" />
      <div className="overlay__progress" style={{ width: `${progress}%` }} />

      <div className="overlay__head">
        <span className="brand">
          <ChevronMark size={24} />
        </span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t.mc.close}>
          <CloseMark size={14} />
        </button>
      </div>

      <div className="overlay__steps">
        {t.questions.map((q, i) => (
          <div key={q.key} className={`q${i === current ? " is-active" : ""}${i < current ? " is-above" : ""}`}>
            <div className="q__title">{q.title}</div>
            {q.hint && <div className="q__hint">{q.hint}</div>}

            {q.type === "choice" || q.type === "multiChoice" ? (
              <div className="q__choices">
                {q.choices.map((c) => {
                  const selected = q.type === "multiChoice"
                    ? (answers[q.key] ?? "").split(MULTI_SEPARATOR).includes(c)
                    : answers[q.key] === c;
                  return (
                  <button
                    key={c} type="button"
                    className={`choice${selected ? " is-selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => selectChoice(q, c)}
                  >
                    <span dir="auto">{c}</span>
                  </button>
                  );
                })}
              </div>
            ) : (
              <div className="q__field">
                <input
                  className={`q__input${q.type === "tel" || q.type === "email" ? " is-ltr" : ""}`}
                  type={q.type}
                  inputMode={q.type === "tel" ? "tel" : q.type === "email" ? "email" : "text"}
                  placeholder={q.ph}
                  autoComplete="off"
                  value={answers[q.key] ?? ""}
                  onChange={(e) => { setAnswers((a) => ({ ...a, [q.key]: e.target.value })); hideError(i); }}
                />
              </div>
            )}

            {(() => {
              const sendMsg =
                sendState === "failed" ? t.sendFailed :
                sendState === "rate_limited" ? t.rateLimited : "";
              const msg = errors[i] ?? (i === total - 1 ? sendMsg : "");
              return (
                <div className={`q__error${msg ? " is-shown" : ""}`} key={`err-${shake}`}>{msg}</div>
              );
            })()}

            <div className="q__actions">
              <button type="button" className="btn btn--solid" disabled={sendState === "sending"} onClick={() => void advance()}>
                <span>{sendState === "sending" && i === total - 1 ? t.sending : t.ok}</span>
                <CheckMark size={13} />
              </button>
              <span className="q__enter">{t.enterHint}</span>
            </div>
          </div>
        ))}

        {/* خطوة النجاح */}
        <div className={`q success${isSuccess ? " is-active" : ""}`}>
          <div className="success__title">{t.successTitle}</div>
          <p className="success__body">{t.successBody}</p>
          {BOOKING_URL ? (
            <div className="booking-wrap"><iframe src={BOOKING_URL} loading="lazy" title="Booking" /></div>
          ) : (
            <div className="success__box">
              <div className="big">{t.fallbackBig}</div>
              <div className="small">{t.fallbackSmall}</div>
              {WHATSAPP && (
                <a className="btn btn--quiet wa-btn" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
                  <WhatsAppMark size={13} />
                  <span>{t.waBtn}</span>
                </a>
              )}
            </div>
          )}
          <a className="return" href="#" onClick={(e) => { e.preventDefault(); onClose(); }}>{t.returnLink}</a>
        </div>
      </div>

      {!isSuccess && (
        <div className="overlay__arrows">
          <button type="button" className="icon-btn" aria-label="Previous" disabled={current === 0} onClick={() => setCurrent((c) => Math.max(0, c - 1))}>
            <ArrowMark size={14} dir="up" />
          </button>
          <button type="button" className="icon-btn" aria-label="Next" disabled={current >= total} onClick={() => void advance()}>
            <ArrowMark size={14} dir="down" />
          </button>
        </div>
      )}

      {/* فخ السبام — مخفي عن البشر. الاسم لا يشبه حقول العناوين حتى لا يعبّئه autofill
          المتصفح لزائر حقيقي، و one-time-code هي القيمة الوحيدة التي يحترمها لتعطيل الملء التلقائي. */}
      <input
        ref={hpRef} type="text" name="form_extra_note" tabIndex={-1} autoComplete="one-time-code"
        aria-hidden="true"
        style={{ position: "absolute", opacity: 0, height: 0, width: 0, pointerEvents: "none" }}
      />
    </div>
  );
}
