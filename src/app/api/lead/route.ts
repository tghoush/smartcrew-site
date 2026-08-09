import { appendFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { isValidEmail, hasMinPhoneDigits, isInternationalWhatsApp } from "@/lib/validation";

/**
 * استقبال الليدز — بديل TypeScript عن Edge Function/السيرفر المحلي القديم.
 * الأسرار كلها server-side من .env.local — لا شيء يظهر في المتصفح.
 * التخزين: Supabase (service_role) + إشعار تيليغرام. فشل تيليغرام لا يُفشل الطلب.
 * بلا إعدادات (تطوير محلي): يخزّن في .leads-dev.jsonl حتى لا يضيع أي ليد.
 */

interface LeadPayload {
  name: string;
  company: string;
  industry: string;
  teamSize: string;
  painTask: string;
  focus: string;
  customerManagement: string;
  aiUsage: string;
  readiness: string;
  budget: string;
  decisionRole: string;
  whatsapp: string;
  email: string;
  lang: string;
  page: string;
  submittedAt: string;
  /* من أين جاء الليد: الفورم على الموقع، أم محادثة هيرميس. يسافر داخل raw
     في سوبابيس وفي إشعار تيليغرام، فلا يحتاج هجرة عمود. */
  source: "site" | "hermes";
}

const MAX_FIELD = 500;

/* حدّ معدل بسيط بالذاكرة: 5 طلبات/دقيقة لكل IP.
   حماية best-effort ضد السكربتات الغبية — العنوان قابل للتزوير خلف self-host بلا proxy موثوق،
   والعدّاد لكل instance على serverless. الفخ + تحقق الخادم هما خط الدفاع الفعلي. */
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  /* كنس دوري — عناوين قديمة لا تتراكم للأبد على سيرفر طويل العمر */
  if (hits.size > 500) {
    for (const [k, v] of hits) {
      if (!v.length || v[v.length - 1] < windowStart) hits.delete(k);
    }
  }
  const list = (hits.get(ip) ?? []).filter((ts) => ts > windowStart);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

function clean(v: unknown): string {
  return typeof v === "string" ? v.trim().slice(0, MAX_FIELD) : "";
}

/* قيمة العميل تدخل عمود timestamp في Supabase — تاريخ فاسد يُفشل الإدخال كله ويضيع ليد صحيح */
function cleanTimestamp(v: unknown): string {
  const s = clean(v);
  return Number.isFinite(Date.parse(s)) ? s : new Date().toISOString();
}

function validate(
  body: Record<string, unknown>,
  source: LeadPayload["source"],
): { lead: LeadPayload | null; error?: string } {
  const lead: LeadPayload = {
    name: clean(body.name),
    company: clean(body.company),
    industry: clean(body.industry),
    teamSize: clean(body.teamSize),
    painTask: clean(body.painTask),
    focus: clean(body.focus),
    customerManagement: clean(body.customerManagement),
    aiUsage: clean(body.aiUsage),
    readiness: clean(body.readiness),
    budget: clean(body.budget),
    decisionRole: clean(body.decisionRole),
    whatsapp: clean(body.whatsapp),
    email: clean(body.email),
    lang: clean(body.lang) === "en" ? "en" : "ar",
    page: clean(body.page),
    submittedAt: cleanTimestamp(body.submittedAt),
    /* المصدر يقرّره التوكن لا الحمولة — وإلا ادّعى أي زائر أنه هيرميس */
    source,
  };
  const required = [
    lead.name, lead.company, lead.industry, lead.teamSize, lead.painTask, lead.focus,
    lead.customerManagement, lead.aiUsage, lead.readiness, lead.budget, lead.decisionRole,
  ];
  if (required.some((value) => !value)) return { lead: null, error: "missing qualification fields" };
  if (!isValidEmail(lead.email)) return { lead: null, error: "missing valid email" };
  if (!hasMinPhoneDigits(lead.whatsapp) || !isInternationalWhatsApp(lead.whatsapp)) {
    return { lead: null, error: "missing international WhatsApp" };
  }
  return { lead };
}

async function storeSupabase(lead: LeadPayload): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const res = await fetch(`${url}/rest/v1/leads`, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      name: lead.name,
      company: lead.company,
      focus: lead.focus,
      team_size: lead.teamSize,
      whatsapp: lead.whatsapp,
      email: lead.email,
      lang: lead.lang,
      page: lead.page,
      submitted_at: lead.submittedAt,
      raw: lead, /* عمود الاحتياط بالجدول — نسخة كاملة كما في الـ Edge Function القديمة */
    }),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return true;
}

async function notifyTelegram(lead: LeadPayload): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const text = [
    lead.source === "hermes"
      ? "🤖 <b>ليد جديد من مساعد سمارت كرو</b>"
      : "🟢 <b>ليد جديد — سمارت كرو</b>",
    `👤 ${esc(lead.name)} — ${esc(lead.company)}`,
    `🏢 ${esc(lead.industry)} · فريق ${esc(lead.teamSize)}`,
    `⏳ ${esc(lead.painTask)}`,
    `⚙️ الأولوية: ${esc(lead.focus)}`,
    `🗂 العملاء: ${esc(lead.customerManagement)} · AI: ${esc(lead.aiUsage)}`,
    `🚀 ${esc(lead.readiness)} · 💰 ${esc(lead.budget)} · القرار: ${esc(lead.decisionRole)}`,
    `📱 ${esc(lead.whatsapp)}`,
    `✉️ ${esc(lead.email)}`,
    `🌐 ${esc(lead.lang)} · ${esc(lead.page)}`,
  ].join("\n");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  return res.ok;
}

/* شبكة أمان للتطوير المحلي بلا Supabase. ⚠️ على استضافة serverless/حاوية القرص مؤقت أو
   للقراءة فقط — هذا ليس تخزيناً حقيقياً للإنتاج؛ اضبط متغيرات Supabase قبل الإطلاق. */
async function storeFile(lead: LeadPayload): Promise<void> {
  console.warn("SmartCrew lead: Supabase غير مضبوط — تخزين احتياطي بملف محلي فقط!");
  await appendFile(join(process.cwd(), ".leads-dev.jsonl"), JSON.stringify(lead) + "\n", "utf-8");
}

/* مقارنة بزمن ثابت: مقارنة النصوص العادية تنهار عند أول حرف مختلف، فيُستدلّ
   على التوكن حرفاً حرفاً من فروق التوقيت. */
function tokenMatches(given: string, expected: string): boolean {
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function POST(req: Request): Promise<NextResponse> {
  /* مسار الخادم-إلى-خادم لهيرميس. سبب وجوده: كل ليدز البوت تصل من عنوان الـVPS
     نفسه، فحدّ الـ5/دقيقة لكل IP كان سيخنق محادثات حقيقية متتالية. التوكن يثبت
     أنه هو، فيُعفى من الحدّ ويُوسم مصدره — والزائر العادي يبقى تحت الحدّ. */
  const expected = process.env.LEAD_API_TOKEN ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const trusted = expected.length >= 24 && tokenMatches(given, expected);
  const source: LeadPayload["source"] = trusted ? "hermes" : "site";

  /* x-real-ip يضبطه الـ proxy الموثوق إن وُجد؛ وإلا أول قفزة من XFF (best-effort) */
  const ip =
    req.headers.get("x-real-ip")?.trim() ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";
  if (!trusted && rateLimited(ip)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  /* توكن أُرسل لكنه خاطئ = محاولة انتحال، لا زائر عادي. نرفض بدل أن نعامله كزائر. */
  if (given && !trusted) {
    return NextResponse.json({ ok: false, error: "bad_token" }, { status: 401 });
  }

  /* الحمولة الشرعية < 1KB — سقف سخي ضد أجسام عملاقة تستهلك الذاكرة (best-effort مثل حدّ المعدل) */
  if (Number(req.headers.get("content-length") ?? 0) > 10_000) {
    return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  /* فخ السبام: حقل مخفي مليء = بوت. نرد بنجاح صوري ولا نخزّن شيئاً. */
  if (clean(body.website)) return NextResponse.json({ ok: true });

  const { lead, error } = validate(body, source);
  if (!lead) return NextResponse.json({ ok: false, error }, { status: 422 });

  let stored: "supabase" | "file" | "none" = "none";
  try {
    stored = (await storeSupabase(lead)) ? "supabase" : "none";
  } catch (err) {
    console.error("SmartCrew lead: Supabase failed", err);
  }
  if (stored === "none") {
    try {
      await storeFile(lead);
      stored = "file";
    } catch (err) {
      console.error("SmartCrew lead: file fallback failed", err);
    }
  }

  let notified = false;
  try {
    notified = await notifyTelegram(lead);
  } catch (err) {
    console.error("SmartCrew lead: Telegram failed", err);
  }

  if (stored === "none" && !notified) {
    /* لم ننجح بتخزينه بأي مكان — نُعلم الواجهة بصدق حتى تعرض الخطأ للزائر */
    return NextResponse.json({ ok: false, error: "storage_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, stored, notified, source });
}
