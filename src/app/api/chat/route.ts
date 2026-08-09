import { NextResponse } from "next/server";

/**
 * وسيط المحادثة بين لوحة هيرميس في الموقع ومحرّك هيرميس على الـVPS.
 *
 * لماذا وسيط ولا نناديه من المتصفّح مباشرة؟ ثلاثة أسباب، كلها تنهار بدونه:
 *   1. التوكن يبقى على خادمنا. النداء المباشر يكشفه لكل زائر يفتح أدوات المطوّر.
 *   2. لا حاجة لإعداد CORS على الـVPS — الطلب يخرج من خادم إلى خادم.
 *   3. عنوان المحرّك لا يظهر للعلن، فلا يُقصف مباشرة.
 *
 * الإعداد في .env.local:
 *   HERMES_API_URL=https://hermes.example.com/chat   ← عنوان المحرّك
 *   HERMES_API_TOKEN=...                             ← اختياري، إن كان يطلبه
 *   HERMES_API_SHAPE=generic                         ← شكل الطلب/الرد (أدناه)
 *
 * غير مضبوط؟ يردّ 503 بوضوح، واللوحة تعرض حالتها الصادقة بدل واجهة معطّلة.
 */

const TIMEOUT_MS = 30_000;
const MAX_CHARS = 2_000;

/* ------------------------------------------------------------- المُهايئ
   الجزء الوحيد الذي يتغيّر باختلاف ما يعمل عليه هيرميس. كل ما نحتاجه من أي
   محرّك: يأخذ نصّاً ومعرّف جلسة، ويعيد نصّاً. إن كانت أسماء الحقول عنده
   مختلفة فالتعديل هنا وحده — لا في الواجهة ولا في أي مكان آخر. */

type Shape = "generic" | "openai" | "n8n";

function buildRequest(shape: Shape, message: string, sessionId: string): unknown {
  switch (shape) {
    /* واجهة متوافقة مع OpenAI (‏Ollama · LM Studio · vLLM · OpenWebUI …) */
    case "openai":
      return { model: process.env.HERMES_MODEL ?? "gpt-4o-mini", messages: [{ role: "user", content: message }], user: sessionId };
    /* ويبهوك n8n / Flowise وما شابه */
    case "n8n":
      return { chatInput: message, sessionId };
    default:
      return { message, sessionId };
  }
}

function readReply(shape: Shape, body: unknown): string {
  const b = body as Record<string, unknown>;
  if (shape === "openai") {
    const choices = b?.choices as Array<{ message?: { content?: string } }> | undefined;
    return choices?.[0]?.message?.content?.trim() ?? "";
  }
  /* نقبل الأسماء الشائعة كلها بدل أن نفشل على اختلاف اسم حقل */
  for (const k of ["reply", "text", "output", "answer", "response", "message"]) {
    const v = b?.[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

/* ---------------------------------------------------------------- المسار */

export async function POST(req: Request): Promise<NextResponse> {
  const url = process.env.HERMES_API_URL;
  if (!url) {
    /* ليست حالة خطأ — هيرميس ببساطة لم يُوصَل بعد. اللوحة تعرف كيف تتصرّف. */
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  let body: { message?: unknown; sessionId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim().slice(0, MAX_CHARS) : "";
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.slice(0, 64) : "";
  if (!message) return NextResponse.json({ ok: false, error: "empty" }, { status: 422 });

  const shape = (process.env.HERMES_API_SHAPE as Shape) ?? "generic";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.HERMES_API_TOKEN) {
    headers.Authorization = `Bearer ${process.env.HERMES_API_TOKEN}`;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(buildRequest(shape, message, sessionId)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      /* نُسجّل التفصيل عندنا ولا نُسرّبه للزائر — قد يحمل مسارات أو أسماء داخلية */
      console.error("Hermes upstream", res.status, (await res.text()).slice(0, 300));
      return NextResponse.json({ ok: false, error: "upstream" }, { status: 502 });
    }

    const reply = readReply(shape, await res.json().catch(() => ({})));
    if (!reply) {
      console.error("Hermes: رد فارغ أو باسم حقل غير متوقّع. عدّل readReply.");
      return NextResponse.json({ ok: false, error: "empty_reply" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, reply });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    console.error("Hermes fetch failed", err);
    return NextResponse.json(
      { ok: false, error: timedOut ? "timeout" : "unreachable" },
      { status: 504 },
    );
  }
}
