import { appendFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { hasMinPhoneDigits, isInternationalWhatsApp } from "@/lib/validation";

/**
 * «موظّفنا الـ AI يتّصل بك»: الزائر يترك اسمه ورقمه فقط.
 * يصل الطلب لتيليغرام الفريق فوراً (ويُحفظ بملف محلي إن لم يُضبط تيليغرام).
 * الاتصال الصوتي الآلي نفسه يُربط لاحقاً بخدمة اتصال؛ هذا المسار هو نقطة الربط.
 */

const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((ts) => ts > now - 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.length || v[v.length - 1] < now - 60_000) hits.delete(k);
  return list.length > 3;
}

const clean = (v: unknown, max = 80) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request): Promise<NextResponse> {
  const ip =
    req.headers.get("x-real-ip")?.trim() ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > 2_000) {
    return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 }); }

  if (clean(body.website)) return NextResponse.json({ ok: true }); // فخ السبام

  const name = clean(body.name);
  const phone = clean(body.phone, 30);
  if (!name) return NextResponse.json({ ok: false, error: "missing_name" }, { status: 422 });
  if (!hasMinPhoneDigits(phone) || !isInternationalWhatsApp(phone)) {
    return NextResponse.json({ ok: false, error: "bad_phone" }, { status: 422 });
  }
  const at = new Date().toISOString();
  const page = clean(body.page, 300);

  let notified = false;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (token && chatId) {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const text = ["📞 <b>طلب اتصال من الموقع — موظّفنا الـ AI يتّصل بك</b>", `👤 ${esc(name)}`, `📱 ${esc(phone)}`, `🌐 ${esc(page)}`].join("\n");
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        signal: AbortSignal.timeout(10_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
      });
      notified = res.ok;
    } catch (err) {
      console.error("SmartCrew call: Telegram failed", err);
    }
  }

  let stored = false;
  if (!notified) {
    try {
      await appendFile(join(process.cwd(), ".calls-dev.jsonl"), JSON.stringify({ name, phone, page, at }) + "\n", "utf-8");
      stored = true;
    } catch (err) {
      console.error("SmartCrew call: file fallback failed", err);
    }
  }
  if (!notified && !stored) return NextResponse.json({ ok: false, error: "storage_failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
