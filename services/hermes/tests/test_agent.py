import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from smartcrew_agent import (
    ChatEngine,
    HttpLeadClient,
    OpenRouterClient,
    SessionStore,
    apply_model_result,
    detect_language,
    normalize_calling_code,
    normalize_whatsapp,
    parse_model_result,
    ready_for_submission,
    validate_chat_request,
)


class ContactRulesTests(unittest.TestCase):
    def test_whatsapp_without_calling_code_is_not_ready(self):
        number, needs_code = normalize_whatsapp("079 123 4567", "")
        self.assertEqual(number, "0791234567")
        self.assertTrue(needs_code)

    def test_calling_code_combines_with_local_number_and_drops_trunk_zero(self):
        number, needs_code = normalize_whatsapp("079 123 4567", "+962")
        self.assertEqual(number, "+962791234567")
        self.assertFalse(needs_code)

    def test_existing_international_whatsapp_is_preserved(self):
        number, needs_code = normalize_whatsapp("+49 151 2345 6789", "")
        self.assertEqual(number, "+4915123456789")
        self.assertFalse(needs_code)

    def test_calling_code_requires_plus_and_digits(self):
        self.assertEqual(normalize_calling_code("962"), "+962")
        self.assertEqual(normalize_calling_code("Jordan"), "")

    def test_submission_requires_name_company_and_full_whatsapp(self):
        base = {"name": "أحمد", "company": "شركة", "whatsapp": "0791234567", "email": ""}
        self.assertFalse(ready_for_submission(base))
        base["whatsapp"] = "+962791234567"
        self.assertTrue(ready_for_submission(base))

    def test_email_is_fallback_only_when_visitor_declines_whatsapp(self):
        state = {"name": "Ahmad", "company": "Co", "whatsapp": "", "email": "a@co.com", "whatsapp_declined": False}
        self.assertFalse(ready_for_submission(state))
        state["whatsapp_declined"] = True
        self.assertTrue(ready_for_submission(state))


class ModelBoundaryTests(unittest.TestCase):
    def test_model_result_rejects_markdown_or_unknown_fields(self):
        with self.assertRaises(ValueError):
            parse_model_result('```json\n{"reply":"x","fields":{}}\n```')
        with self.assertRaises(ValueError):
            parse_model_result(json.dumps({"reply": "x", "fields": {"price": "100"}}))

    def test_local_whatsapp_forces_country_code_question(self):
        state = {"lang": "ar"}
        result = parse_model_result(json.dumps({
            "reply": "شكراً",
            "fields": {"whatsapp": "0791234567"},
        }))
        updated, reply = apply_model_result(state, result)
        self.assertEqual(updated["whatsapp"], "0791234567")
        self.assertIn("رمز الدولة", reply)

    def test_calling_code_update_completes_existing_number(self):
        state = {"lang": "ar", "whatsapp": "0791234567"}
        result = parse_model_result(json.dumps({
            "reply": "تم",
            "fields": {"calling_code": "+962"},
        }))
        updated, reply = apply_model_result(state, result)
        self.assertEqual(updated["whatsapp"], "+962791234567")
        self.assertEqual(reply, "تم")


    def test_masked_model_phone_cannot_replace_real_local_number(self):
        state = {"lang": "ar", "whatsapp": "0791234567"}
        result = parse_model_result(json.dumps({
            "reply": "تم",
            "fields": {"calling_code": "+962", "whatsapp": "+962****4567"},
        }))
        updated, _ = apply_model_result(state, result)
        self.assertEqual(updated["whatsapp"], "+962791234567")
        self.assertTrue(ready_for_submission({"name": "أ", "company": "ب", **updated}))

    def test_language_detection_uses_visitor_text(self):
        self.assertEqual(detect_language("How much does it cost?"), "en")
        self.assertEqual(detect_language("شو بتعملوا؟"), "ar")
        self.assertEqual(
            detect_language("اسمي أحمد من شركة SmartCrew International ورقمي 0790000000"),
            "ar",
        )
        self.assertEqual(
            detect_language("My name is John from شركة SmartCrew and I need help."),
            "en",
        )


class SessionStoreTests(unittest.TestCase):
    def test_sessions_expire_after_one_hour(self):
        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "sessions.db", ttl_seconds=3600)
            with patch("smartcrew_agent.time.time", return_value=1000):
                store.save("abc", {"name": "A"})
            with patch("smartcrew_agent.time.time", return_value=4601):
                self.assertIsNone(store.load("abc"))
                self.assertEqual(store.cleanup(), 1)

    def test_submitted_session_stays_locked(self):
        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "sessions.db")
            store.save("abc", {"submitted": True, "name": "A"})
            loaded = store.load("abc")
            self.assertTrue(loaded["submitted"])


class ChatEngineTests(unittest.TestCase):
    def test_ready_lead_is_delivered_once_and_session_is_locked(self):
        class Model:
            calls = 0
            def complete(self, message, state):
                self.calls += 1
                return json.dumps({
                    "reply": "تم الاستلام، ونتواصل معك اليوم.",
                    "fields": {
                        "name": "أحمد",
                        "company": "شركة ألف",
                        "whatsapp": "+962791234567",
                        "lang": "ar",
                    },
                }, ensure_ascii=False)

        class Leads:
            calls = 0
            def submit(self, lead):
                self.calls += 1
                self.last = lead
                return {"ok": True, "stored": "file", "source": "hermes"}

        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "sessions.db")
            model, leads = Model(), Leads()
            engine = ChatEngine(store, model, leads)
            first = engine.handle("مهتم", "session-123")
            second = engine.handle("شكراً", "session-123")
            self.assertTrue(first["submitted"])
            self.assertTrue(second["submitted"])
            self.assertEqual(model.calls, 1)
            self.assertEqual(leads.calls, 1)
            self.assertEqual(leads.last["page"], "hermes:web")
            self.assertNotIn("website", leads.last)

    def test_local_number_does_not_submit_until_calling_code_arrives(self):
        class Model:
            def __init__(self): self.index = 0
            def complete(self, message, state):
                outputs = [
                    {"reply": "شكراً", "fields": {"name": "أحمد", "company": "ألف", "whatsapp": "0791234567", "lang": "ar"}},
                    {"reply": "تم", "fields": {"calling_code": "+962"}},
                ]
                value = outputs[self.index]
                self.index += 1
                return json.dumps(value, ensure_ascii=False)
        class Leads:
            calls = 0
            def submit(self, lead): self.calls += 1; return {"ok": True}

        with tempfile.TemporaryDirectory() as d:
            leads = Leads()
            engine = ChatEngine(SessionStore(Path(d) / "db"), Model(), leads)
            first = engine.handle("0791234567", "session-456")
            self.assertIn("رمز الدولة", first["reply"])
            self.assertEqual(leads.calls, 0)
            second = engine.handle("+962", "session-456")
            self.assertTrue(second["submitted"])
            self.assertEqual(leads.calls, 1)

    def test_invalid_model_output_returns_safe_retry_without_state_corruption(self):
        class Model:
            def complete(self, message, state): return "not-json"
        class Leads:
            def submit(self, lead): raise AssertionError("must not submit")
        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "db")
            engine = ChatEngine(store, Model(), Leads())
            result = engine.handle("مرحبا", "session-789")
            self.assertIn("حاول", result["reply"])
            self.assertFalse(result["submitted"])


    def test_first_turn_language_is_detected_before_model_call(self):
        class Model:
            seen = None
            def complete(self, message, state):
                self.seen = state["lang"]
                return json.dumps({"reply": "Hello", "fields": {"lang": "en"}})
        class Leads:
            def submit(self, lead): raise AssertionError("must not submit")
        with tempfile.TemporaryDirectory() as d:
            model = Model()
            engine = ChatEngine(SessionStore(Path(d) / "db"), model, Leads())
            result = engine.handle("How much does it cost?", "session-en1")
            self.assertEqual(model.seen, "en")
            self.assertEqual(result["reply"], "Hello")


class TransportClientTests(unittest.TestCase):
    def test_openrouter_uses_structured_json_and_bounded_history(self):
        seen = {}
        def transport(url, headers, payload, timeout):
            seen.update(url=url, headers=headers, payload=payload, timeout=timeout)
            return {"choices": [{"message": {"content": '{"reply":"أهلاً","fields":{"lang":"ar"}}'}}]}

        client = OpenRouterClient(
            api_key="model-secret",
            model="google/gemini-2.5-flash-lite",
            system_prompt="SYSTEM KNOWLEDGE",
            transport=transport,
        )
        state = {"name": "أحمد", "history": [{"role": "user", "text": str(i)} for i in range(30)]}
        raw = client.complete("مرحبا", state)
        self.assertIn('"reply"', raw)
        self.assertEqual(seen["headers"]["Authorization"], "Bearer model-secret")
        self.assertEqual(seen["payload"]["response_format"]["type"], "json_schema")
        self.assertLessEqual(len(seen["payload"]["messages"]), 22)
        self.assertNotIn("model-secret", json.dumps(seen["payload"]))

    def test_lead_client_pins_https_origin_and_authorization(self):
        seen = {}
        def transport(url, headers, payload, timeout):
            seen.update(url=url, headers=headers, payload=payload, timeout=timeout)
            return {"ok": True, "stored": "file", "source": "hermes"}

        client = HttpLeadClient("https://smartcrew.tech/api/lead", "lead-secret-123456789", transport=transport)
        result = client.submit({"name": "A", "company": "B", "whatsapp": "+49123456789"})
        self.assertTrue(result["ok"])
        self.assertEqual(seen["url"], "https://smartcrew.tech/api/lead")
        self.assertEqual(seen["headers"]["Authorization"], "Bearer lead-secret-123456789")
        self.assertNotIn("website", seen["payload"])

    def test_lead_client_rejects_non_https_or_wrong_path(self):
        with self.assertRaises(ValueError):
            HttpLeadClient("http://smartcrew.tech/api/lead", "x" * 24)
        with self.assertRaises(ValueError):
            HttpLeadClient("https://smartcrew.tech/other", "x" * 24)


class RequestBoundaryTests(unittest.TestCase):
    def test_valid_request_is_bounded_and_authenticated(self):
        message, session_id = validate_chat_request(
            b'{"message":"hello","sessionId":"session-123"}',
            "Bearer secret-token-123456",
            "secret-token-123456",
        )
        self.assertEqual(message, "hello")
        self.assertEqual(session_id, "session-123")

    def test_bad_auth_bad_session_and_large_body_fail_closed(self):
        with self.assertRaises(PermissionError):
            validate_chat_request(b'{"message":"x","sessionId":"session-123"}', "Bearer wrong", "secret-token-123456")
        with self.assertRaises(ValueError):
            validate_chat_request(b'{"message":"x","sessionId":"../escape"}', "Bearer secret-token-123456", "secret-token-123456")
        with self.assertRaises(ValueError):
            validate_chat_request(b"x" * 10001, "Bearer secret-token-123456", "secret-token-123456")


if __name__ == "__main__":
    unittest.main()
