from __future__ import annotations

import hmac
import json
import re
import sqlite3
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Protocol

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
CALLING_CODE_RE = re.compile(r"^\+?[1-9]\d{0,3}$")
PHONE_ALLOWED_RE = re.compile(r"^[+\d\s().-]+$")
ALLOWED_FIELDS = {
    "name",
    "company",
    "industry",
    "teamSize",
    "painTask",
    "focus",
    "customerManagement",
    "aiUsage",
    "readiness",
    "budget",
    "decisionRole",
    "whatsapp",
    "email",
    "calling_code",
    "whatsapp_declined",
    "title",
    "booking_intent",
    "lang",
}

CANONICAL_CHOICE_OPTIONS = {
    "industry": {
        "تجارة إلكترونية", "عيادات وخدمات طبية", "مطاعم وضيافة", "عقارات", "تعليم وتدريب",
        "خدمات مهنية", "وكالات تسويق", "مقاولات", "تقنية", "مجال آخر",
        "E-commerce", "Medical clinics & services", "Restaurants & hospitality", "Real estate",
        "Education & training", "Professional services", "Marketing agencies", "Construction",
        "Technology", "Other industry",
    },
    "teamSize": {"أعمل بمفردي", "2–5", "6–15", "16–50", "أكثر من 50", "I work alone", "More than 50"},
    "customerManagement": {
        "واتساب والرسائل", "جداول Excel/Google Sheets", "نظام CRM", "لا يوجد نظام منظّم", "نظام آخر",
        "WhatsApp & messages", "Excel/Google Sheets", "CRM system", "No organized system", "Another system",
    },
    "aiUsage": {
        "نعم بشكل منظّم", "نعم بشكل بسيط", "لا، لكن مهتم جداً", "لا، ولا أعرف من أين أبدأ",
        "Yes, systematically", "Yes, in a basic way", "No, but very interested", "No, and unsure where to start",
    },
    "readiness": {"جاهز الآن", "خلال 1–3 أشهر", "في مرحلة استكشاف", "Ready now", "Within 1–3 months", "Exploring"},
    "budget": {
        "أقل من 5,000 دولار", "5,000–15,000 دولار", "15,000–35,000 دولار", "أكثر من 35,000 دولار",
        "Less than $5,000", "$5,000–$15,000", "$15,000–$35,000", "More than $35,000",
    },
    "decisionRole": {
        "نعم، صاحب القرار", "أحد صنّاع القرار", "أقدّم التوصية والقرار لغيري",
        "Yes, I am the decision-maker", "One of the decision-makers", "I recommend; someone else decides",
    },
}


def normalize_calling_code(value: Any) -> str:
    if not isinstance(value, str):
        return ""
    clean = re.sub(r"[\s()-]", "", value.strip())
    if not CALLING_CODE_RE.fullmatch(clean):
        return ""
    return clean if clean.startswith("+") else f"+{clean}"


def normalize_whatsapp(value: Any, calling_code: Any = "") -> tuple[str, bool]:
    if not isinstance(value, str):
        return "", False
    raw = value.strip()
    if not raw:
        return "", False
    if not PHONE_ALLOWED_RE.fullmatch(raw):
        return "", False
    compact = re.sub(r"[\s().-]", "", raw)
    if compact.startswith("00"):
        compact = "+" + compact[2:]
    if compact.startswith("+"):
        digits = re.sub(r"\D", "", compact[1:])
        if 8 <= len(digits) <= 15:
            return f"+{digits}", False
        return "", False
    digits = re.sub(r"\D", "", compact)
    code = normalize_calling_code(calling_code)
    if code and 7 <= len(digits) <= 15:
        local = digits[1:] if digits.startswith("0") else digits
        combined = code + local
        return combined, not (8 <= len(re.sub(r"\D", "", combined)) <= 15)
    return digits, bool(digits)


def valid_email(value: Any) -> bool:
    return isinstance(value, str) and bool(EMAIL_RE.fullmatch(value.strip()))


def detect_language(text: str) -> str:
    # Count script runs (roughly words), not letters. This lets Arabic remain
    # Arabic around Latin brand names while an English sentence containing one
    # Arabic company word still stays English.
    arabic_words = len(re.findall(r"[\u0600-\u06FF]+", text or ""))
    latin_words = len(re.findall(r"[A-Za-z]+", text or ""))
    if arabic_words == latin_words == 0:
        return "ar"
    return "ar" if arabic_words >= latin_words else "en"


def public_guardrail_reply(message: str, lang: str) -> str | None:
    """Pin high-risk public facts and prevent speculative sector promises."""
    text = " ".join(str(message or "").lower().split())
    if not text:
        return None

    location_question = (
        any(token in text for token in ("وين", "أين", "اين", "where", "located", "based"))
        and any(token in text for token in ("شرك", "مقر", "موقع", "office", "company", "you"))
    )
    if location_question:
        if lang == "en":
            return "SmartCrew is based in Wolfsburg, Germany. Our client focus is the Arabian Gulf, especially Kuwait and Saudi Arabia."
        return "مقرّ سمارت كرو في ألمانيا، بمدينة فولفسبورغ، وشريحة عملائنا في الخليج العربي، وبالتحديد الكويت والسعودية."

    capability_question = any(
        token in text
        for token in (
            "شو بتقدر", "شو تقدر", "ماذا تستطيع", "ماذا تقدم", "كيف تساعد",
            "what can you", "what could you", "how can you help", "what do you offer us",
        )
    )
    company_specific = any(
        token in text
        for token in (
            "لنا", "إلنا", "النا", "لشركتنا", "شركتنا", "بنشتغل", "نعمل في", "مجالنا", "قطاعنا",
            "for us", "our company", "we work", "we are in", "our sector", "our business",
        )
    )
    if capability_question and company_specific:
        if lang == "en":
            return (
                "SmartCrew serves companies across many sectors, and we can certainly explore how to help you. "
                "Rather than give you a generic or speculative answer, Mr. Thaer, the company director, should first understand your operation and needs. "
                "If you like, I can arrange a short free discovery call with him."
            )
        return (
            "سمارت كرو بتخدم شركات من قطاعات مختلفة، وبالتأكيد ممكن نساعدكم. "
            "لكن حتى ما أعطيكم جواباً عاماً أو افتراضياً، الأفضل يفهم السيد ثائر، مدير الشركة، طبيعة عملكم واحتياجكم أولاً ويحدد الأنسب. "
            "إذا بتحبوا، بحجز لكم معه مكالمة استكشافية قصيرة ومجانية."
        )
    return None


def address_reply(state: dict[str, Any], reply: str) -> str:
    name = str(state.get("name", "")).strip()
    title = state.get("title")
    if not name or title not in ("mr", "ms"):
        return reply
    first_name = name.split()[0]
    if state.get("lang") == "en":
        honorific = "Mr." if title == "mr" else "Ms."
        address = f"{honorific} {first_name}"
        already_addressed = re.search(rf"\b{re.escape(honorific)}\s+{re.escape(first_name)}\b", reply, re.IGNORECASE)
    else:
        honorific = "السيد" if title == "mr" else "السيدة"
        short_honorific = "سيد" if title == "mr" else "سيدة"
        address = f"{honorific} {first_name}"
        already_addressed = re.search(
            rf"(?:{honorific}|{short_honorific})\s+{re.escape(first_name)}",
            reply,
        )
    if already_addressed:
        return reply
    return f"{address}، {reply}"


def next_required_field(state: dict[str, Any]) -> str | None:
    if not str(state.get("name", "")).strip():
        return "name"
    whatsapp, needs_code = normalize_whatsapp(state.get("whatsapp", ""))
    if not whatsapp:
        return "whatsapp"
    if needs_code or not whatsapp.startswith("+"):
        return "calling_code"
    for key in (
        "email",
        "company",
        "industry",
        "teamSize",
        "painTask",
        "focus",
        "customerManagement",
        "aiUsage",
        "readiness",
        "budget",
        "decisionRole",
    ):
        if key == "email":
            if not valid_email(state.get(key, "")):
                return key
        elif not str(state.get(key, "")).strip():
            return key
    return None


def ready_for_submission(state: dict[str, Any]) -> bool:
    required = (
        "name",
        "company",
        "industry",
        "teamSize",
        "painTask",
        "focus",
        "customerManagement",
        "aiUsage",
        "readiness",
        "budget",
        "decisionRole",
    )
    if any(not str(state.get(key, "")).strip() for key in required):
        return False
    if not valid_email(state.get("email", "")):
        return False
    whatsapp, needs_code = normalize_whatsapp(state.get("whatsapp", ""))
    return bool(whatsapp and not needs_code and whatsapp.startswith("+"))


def parse_model_result(raw: str) -> dict[str, Any]:
    if not isinstance(raw, str) or not raw.strip() or raw.lstrip().startswith("```"):
        raise ValueError("invalid model response")
    try:
        result = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError("invalid model response") from exc
    if not isinstance(result, dict) or set(result) != {"reply", "fields"}:
        raise ValueError("invalid model response")
    if not isinstance(result["reply"], str) or not result["reply"].strip():
        raise ValueError("invalid model response")
    fields = result["fields"]
    if not isinstance(fields, dict) or not set(fields).issubset(ALLOWED_FIELDS):
        raise ValueError("invalid model response")
    return {"reply": result["reply"].strip(), "fields": fields}


def _phone_from_message(message: str) -> str:
    # A long digit run inside an email, URL, or alphanumeric identifier is not a
    # phone number. Bound candidates away from ASCII letters/digits/@ so later
    # qualification answers cannot overwrite an already canonical WhatsApp.
    matches = re.findall(
        r"(?<![A-Za-z0-9@])(?:\+|00)?\d[\d\s().-]{5,}\d(?![A-Za-z0-9@])",
        message or "",
    )
    if not matches:
        return ""
    return max(matches, key=lambda value: len(re.sub(r"\D", "", value))).strip()


def _message_contains_code(message: str, code: str) -> bool:
    digits = re.sub(r"\D", "", code)
    if not digits:
        return False
    return bool(re.search(rf"(?<!\d)(?:\+|00)?{re.escape(digits)}(?!\d)", message or ""))


def _supported_name(message: str, candidate: str) -> bool:
    clean = " ".join(candidate.strip().split())
    if not clean or len(clean.split()) > 6 or clean.lower() not in (message or "").lower():
        return False
    forbidden = {
        "حجز", "أحجز", "احجز", "مكالمة", "موعد", "اتصال", "تواصل",
        "book", "booking", "call", "meeting", "contact",
    }
    words = {word.strip(".,!?؟،:;()[]").lower() for word in clean.split()}
    return words.isdisjoint(forbidden)


def apply_model_result(
    state: dict[str, Any],
    result: dict[str, Any],
    current_message: str | None = None,
) -> tuple[dict[str, Any], str]:
    updated = dict(state)
    fields = result["fields"]
    expected_field = next_required_field(state)
    message_text = (current_message or "").strip()
    for key, value in fields.items():
        if key in ("whatsapp_declined", "booking_intent"):
            updated[key] = bool(value)
        elif key == "title":
            if value in ("mr", "ms"):
                updated[key] = value
        elif key == "lang":
            if value in ("ar", "en"):
                updated[key] = value
        elif key == "name" and isinstance(value, str):
            if current_message is None or _supported_name(current_message, value):
                updated[key] = value.strip()[:500]
        elif key in CANONICAL_CHOICE_OPTIONS and isinstance(value, str):
            # A model may hallucinate a later multiple-choice answer. Accept an
            # out-of-order choice only when the visitor literally supplied it.
            if key == expected_field or value.strip().lower() in message_text.lower():
                updated[key] = value.strip()[:500]
        elif key not in ("whatsapp", "calling_code") and isinstance(value, str):
            updated[key] = value.strip()[:500]

    if expected_field in CANONICAL_CHOICE_OPTIONS and message_text:
        for option in CANONICAL_CHOICE_OPTIONS[expected_field]:
            if message_text.casefold() == option.casefold():
                updated[expected_field] = option
                break

    incoming_code = fields.get("calling_code", updated.get("calling_code", ""))
    code = normalize_calling_code(incoming_code)
    if current_message is not None and code and not _message_contains_code(current_message, code):
        code = normalize_calling_code(updated.get("calling_code", ""))

    existing = updated.get("whatsapp", "")
    candidate = fields.get("whatsapp", "")
    candidate_number, _ = normalize_whatsapp(candidate)
    if current_message is not None:
        raw_number = _phone_from_message(current_message)
        raw_candidate, _ = normalize_whatsapp(raw_number)
        if raw_candidate:
            # The visitor's literal number is authoritative. Model extraction may
            # reformat or drop a leading trunk zero and must never cost us the lead.
            candidate_number = raw_candidate
    base_number = candidate_number or existing
    whatsapp, needs_code = normalize_whatsapp(base_number, code)
    if whatsapp:
        updated["whatsapp"] = whatsapp
    if code:
        updated["calling_code"] = code

    if needs_code:
        lang = updated.get("lang", "ar")
        reply = (
            "حتى نتواصل معك على واتساب، شو رمز الدولة للرقم؟ مثلاً +962 أو +966."
            if lang != "en"
            else "What is the country calling code for your WhatsApp number, for example +962 or +966?"
        )
        return updated, reply
    return updated, result["reply"]


class SessionStore:
    def __init__(self, path: Path | str, ttl_seconds: int = 3600):
        self.path = str(path)
        self.ttl_seconds = ttl_seconds
        self._lock = threading.RLock()
        Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS sessions ("
                "session_id TEXT PRIMARY KEY, state_json TEXT NOT NULL, updated_at REAL NOT NULL)"
            )
            db.execute(
                "CREATE TABLE IF NOT EXISTS messages ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, "
                "role TEXT NOT NULL CHECK(role IN ('user','assistant')), "
                "text TEXT NOT NULL, created_at REAL NOT NULL)"
            )
            db.execute(
                "CREATE INDEX IF NOT EXISTS messages_session_time "
                "ON messages(session_id, created_at, id)"
            )
            legacy_rows = db.execute(
                "SELECT s.session_id, s.state_json, s.updated_at FROM sessions s "
                "WHERE NOT EXISTS (SELECT 1 FROM messages m WHERE m.session_id = s.session_id)"
            ).fetchall()
            for session_id, state_json, updated_at in legacy_rows:
                try:
                    history = json.loads(state_json).get("history", [])
                except (json.JSONDecodeError, AttributeError):
                    continue
                for position, item in enumerate(history):
                    if not isinstance(item, dict):
                        continue
                    role, text = item.get("role"), item.get("text")
                    if role in ("user", "assistant") and isinstance(text, str) and text.strip():
                        db.execute(
                            "INSERT INTO messages(session_id, role, text, created_at) VALUES(?,?,?,?)",
                            (session_id, role, text.strip(), float(updated_at) + position / 1_000_000),
                        )

    def _connect(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.path, timeout=5)
        db.execute("PRAGMA journal_mode=WAL")
        # Conversation state and archive contain visitor PII. SQLite creates the
        # main file and WAL sidecars using the process umask, which may otherwise
        # leave them group/world-readable. Re-assert owner-only access on every
        # connection so recreated sidecars are protected too.
        for suffix in ("", "-wal", "-shm"):
            file_path = Path(self.path + suffix)
            if file_path.exists():
                file_path.chmod(0o600)
        return db

    def load(self, session_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as db:
            row = db.execute(
                "SELECT state_json, updated_at FROM sessions WHERE session_id = ?", (session_id,)
            ).fetchone()
        if not row or row[1] < time.time() - self.ttl_seconds:
            return None
        try:
            value = json.loads(row[0])
            return value if isinstance(value, dict) else None
        except json.JSONDecodeError:
            return None

    def save(self, session_id: str, state: dict[str, Any]) -> None:
        payload = json.dumps(state, ensure_ascii=False, separators=(",", ":"))
        with self._lock, self._connect() as db:
            db.execute(
                "INSERT INTO sessions(session_id,state_json,updated_at) VALUES(?,?,?) "
                "ON CONFLICT(session_id) DO UPDATE SET state_json=excluded.state_json, updated_at=excluded.updated_at",
                (session_id, payload, time.time()),
            )

    def append_turn(self, session_id: str, role: str, text: str) -> None:
        if role not in ("user", "assistant") or not isinstance(text, str) or not text.strip():
            raise ValueError("invalid archived turn")
        with self._lock, self._connect() as db:
            db.execute(
                "INSERT INTO messages(session_id,role,text,created_at) VALUES(?,?,?,?)",
                (session_id, role, text.strip()[:10_000], time.time()),
            )

    def list_messages(self, session_id: str | None = None, since: float | None = None) -> list[dict[str, Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if session_id is not None:
            clauses.append("session_id = ?")
            params.append(session_id)
        if since is not None:
            clauses.append("created_at >= ?")
            params.append(since)
        where = " WHERE " + " AND ".join(clauses) if clauses else ""
        with self._lock, self._connect() as db:
            rows = db.execute(
                "SELECT session_id, role, text, created_at FROM messages"
                + where
                + " ORDER BY created_at, id",
                params,
            ).fetchall()
        return [
            {"session_id": row[0], "role": row[1], "text": row[2], "created_at": row[3]}
            for row in rows
        ]

    def cleanup(self) -> int:
        with self._lock, self._connect() as db:
            cur = db.execute("DELETE FROM sessions WHERE updated_at < ?", (time.time() - self.ttl_seconds,))
            return cur.rowcount


SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


def validate_chat_request(body: bytes, authorization: str, expected_token: str) -> tuple[str, str]:
    if len(body) > 10_000:
        raise ValueError("request too large")
    if len(expected_token) < 16:
        raise PermissionError("server token unavailable")
    given = authorization.removeprefix("Bearer ") if authorization.startswith("Bearer ") else ""
    if not hmac.compare_digest(given, expected_token):
        raise PermissionError("unauthorized")
    try:
        payload = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError("invalid json") from exc
    if not isinstance(payload, dict) or not set(payload).issubset({"message", "sessionId"}):
        raise ValueError("invalid request")
    message = payload.get("message")
    session_id = payload.get("sessionId")
    if not isinstance(message, str) or not message.strip():
        raise ValueError("empty message")
    if not isinstance(session_id, str) or not SESSION_RE.fullmatch(session_id):
        raise ValueError("invalid session")
    return message.strip()[:2000], session_id


class ModelClient(Protocol):
    def complete(self, message: str, state: dict[str, Any]) -> str: ...


class LeadClient(Protocol):
    def submit(self, lead: dict[str, Any]) -> dict[str, Any]: ...


JsonTransport = Callable[[str, dict[str, str], dict[str, Any], float], dict[str, Any]]


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "redirect refused", headers, fp)


def post_json(url: str, headers: dict[str, str], payload: dict[str, Any], timeout: float) -> dict[str, Any]:
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    req = urllib.request.Request(url, data=body, method="POST", headers={**headers, "Content-Type": "application/json"})
    opener = urllib.request.build_opener(_NoRedirect)
    with opener.open(req, timeout=timeout) as response:
        raw = response.read(1_000_001)
        if len(raw) > 1_000_000:
            raise RuntimeError("upstream response too large")
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise RuntimeError("upstream returned invalid json") from exc
    if not isinstance(parsed, dict):
        raise RuntimeError("upstream returned invalid object")
    return parsed


class OpenRouterClient:
    def __init__(
        self,
        api_key: str,
        model: str,
        system_prompt: str,
        transport: JsonTransport = post_json,
    ):
        if not api_key or not model or not system_prompt.strip():
            raise ValueError("model configuration incomplete")
        self.api_key = api_key
        self.model = model
        self.system_prompt = system_prompt.strip()
        self.transport = transport

    def complete(self, message: str, state: dict[str, Any]) -> str:
        state_without_history = {k: v for k, v in state.items() if k != "history"}
        state_without_history["next_required_field"] = next_required_field(state)
        messages: list[dict[str, str]] = [{
            "role": "system",
            "content": self.system_prompt + "\n\nCURRENT_STATE_JSON:\n" + json.dumps(state_without_history, ensure_ascii=False),
        }]
        for item in list(state.get("history") or [])[-20:]:
            if isinstance(item, dict) and item.get("role") in ("user", "assistant") and isinstance(item.get("text"), str):
                messages.append({"role": item["role"], "content": item["text"][:2000]})
        messages.append({"role": "user", "content": message[:2000]})
        schema = {
            "name": "smartcrew_chat_turn",
            "strict": True,
            "schema": {
                "type": "object",
                "properties": {
                    "reply": {"type": "string"},
                    "fields": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "company": {"type": "string"},
                            "industry": {"type": "string"},
                            "teamSize": {"type": "string"},
                            "painTask": {"type": "string"},
                            "focus": {"type": "string"},
                            "customerManagement": {"type": "string"},
                            "aiUsage": {"type": "string"},
                            "readiness": {"type": "string"},
                            "budget": {"type": "string"},
                            "decisionRole": {"type": "string"},
                            "whatsapp": {"type": "string"},
                            "email": {"type": "string"},
                            "calling_code": {"type": "string"},
                            "whatsapp_declined": {"type": "boolean"},
                            "title": {"type": "string", "enum": ["mr", "ms"]},
                            "booking_intent": {"type": "boolean"},
                            "lang": {"type": "string", "enum": ["ar", "en"]},
                        },
                        "additionalProperties": False,
                    },
                },
                "required": ["reply", "fields"],
                "additionalProperties": False,
            },
        }
        response = self.transport(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                "Authorization": f"Bearer {self.api_key}",
                "HTTP-Referer": "https://smartcrew.tech",
                "X-Title": "SmartCrew Hermes",
            },
            {
                "model": self.model,
                "messages": messages,
                "temperature": 0.2,
                "max_tokens": 500,
                "response_format": {"type": "json_schema", "json_schema": schema},
            },
            22.0,
        )
        try:
            content = response["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError("model response missing content") from exc
        if not isinstance(content, str):
            raise RuntimeError("model response missing content")
        return content


class HttpLeadClient:
    def __init__(self, url: str, token: str, transport: JsonTransport = post_json):
        parsed = urllib.parse.urlsplit(url)
        if parsed.scheme != "https" or parsed.path != "/api/lead" or parsed.query or parsed.fragment or not parsed.hostname:
            raise ValueError("invalid lead URL")
        if len(token) < 16:
            raise ValueError("lead token too short")
        self.url = url
        self.token = token
        self.transport = transport

    def submit(self, lead: dict[str, Any]) -> dict[str, Any]:
        safe = {k: v for k, v in lead.items() if k != "website"}
        response = self.transport(
            self.url,
            {"Authorization": f"Bearer {self.token}"},
            safe,
            12.0,
        )
        if not response.get("ok"):
            raise RuntimeError("lead delivery rejected")
        return response


class ChatEngine:
    def __init__(self, store: SessionStore, model: ModelClient, leads: LeadClient):
        self.store = store
        self.model = model
        self.leads = leads
        self._locks: dict[str, threading.Lock] = {}
        self._locks_guard = threading.Lock()

    def _session_lock(self, session_id: str) -> threading.Lock:
        with self._locks_guard:
            return self._locks.setdefault(session_id, threading.Lock())

    def handle(self, message: str, session_id: str) -> dict[str, Any]:
        with self._session_lock(session_id):
            self.store.append_turn(session_id, "user", message)
            state = self.store.load(session_id) or {
                "lang": detect_language(message),
                "submitted": False,
                "history": [],
            }
            if state.get("submitted"):
                reply = (
                    "Your request is already registered. Our team will contact you today."
                    if state.get("lang") == "en"
                    else "طلبك مسجّل. فريقنا بتواصل معك اليوم."
                )
                reply = address_reply(state, reply)
                self.store.append_turn(session_id, "assistant", reply)
                return {"reply": reply, "submitted": True}

            try:
                result = parse_model_result(self.model.complete(message, state))
                updated, reply = apply_model_result(state, result, current_message=message)
                pinned_reply = public_guardrail_reply(message, str(updated.get("lang", "ar")))
                if pinned_reply is not None:
                    reply = pinned_reply
            except (ValueError, TypeError, RuntimeError):
                reply = (
                    "I couldn't process that. Please try once more."
                    if state.get("lang") == "en"
                    else "ما قدرت أعالج الرسالة. حاول مرة ثانية."
                )
                reply = address_reply(state, reply)
                self.store.append_turn(session_id, "assistant", reply)
                return {"reply": reply, "submitted": False}

            history = list(updated.get("history") or [])[-18:]
            history.extend([{"role": "user", "text": message[:2000]}, {"role": "assistant", "text": reply[:2000]}])
            updated["history"] = history[-20:]
            submitted = False

            if ready_for_submission(updated):
                lead = {
                    "name": str(updated.get("name", ""))[:500],
                    "company": str(updated.get("company", ""))[:500],
                    "industry": str(updated.get("industry", ""))[:500],
                    "teamSize": str(updated.get("teamSize", ""))[:500],
                    "painTask": str(updated.get("painTask", ""))[:500],
                    "focus": str(updated.get("focus", ""))[:500],
                    "customerManagement": str(updated.get("customerManagement", ""))[:500],
                    "aiUsage": str(updated.get("aiUsage", ""))[:500],
                    "readiness": str(updated.get("readiness", ""))[:500],
                    "budget": str(updated.get("budget", ""))[:500],
                    "decisionRole": str(updated.get("decisionRole", ""))[:500],
                    "whatsapp": str(updated.get("whatsapp", ""))[:500],
                    "email": str(updated.get("email", ""))[:500],
                    "lang": "en" if updated.get("lang") == "en" else "ar",
                    "page": "hermes:web",
                    "submittedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                }
                try:
                    response = self.leads.submit(lead)
                    submitted = bool(response.get("ok"))
                except Exception:
                    submitted = False
                if submitted:
                    updated["submitted"] = True
                    reply = (
                        "Received. Our team will contact you on WhatsApp today."
                        if updated.get("lang") == "en"
                        else "تم الاستلام. فريقنا بتواصل معك اليوم على واتساب."
                    )
                    updated["history"][-1]["text"] = reply
                else:
                    reply = (
                        "I couldn't register the request right now. Please try again shortly."
                        if updated.get("lang") == "en"
                        else "تعذّر تسجيل الطلب هسا. حاول بعد شوي."
                    )
                    updated["history"][-1]["text"] = reply

            reply = address_reply(updated, reply)
            updated["history"][-1]["text"] = reply
            self.store.save(session_id, updated)
            self.store.append_turn(session_id, "assistant", reply)
            return {"reply": reply, "submitted": submitted}
