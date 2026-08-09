/* قواعد تحقق مشتركة بين الفورم (عميل) و /api/lead (خادم) — مصدر واحد، لا انجراف */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MIN_PHONE_DIGITS = 8;

export function isValidEmail(v: string): boolean {
  return EMAIL_RE.test(v);
}

export function hasMinPhoneDigits(v: string): boolean {
  return v.replace(/[^\d]/g, "").length >= MIN_PHONE_DIGITS;
}

export function isInternationalWhatsApp(v: string): boolean {
  const compact = v.trim().replace(/[\s().-]/g, "");
  return (compact.startsWith("+") || compact.startsWith("00")) && hasMinPhoneDigits(compact);
}
