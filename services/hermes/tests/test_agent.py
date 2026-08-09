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
    address_reply,
    detect_language,
    normalize_calling_code,
    normalize_whatsapp,
    next_required_field,
    parse_model_result,
    public_guardrail_reply,
    ready_for_submission,
    validate_chat_request,
)


def qualified_fields(**overrides):
    fields = {
        "name": "أحمد",
        "whatsapp": "+962795906347",
        "email": "ahmad@example.com",
        "company": "شركة ألف",
        "industry": "مقاولات",
        "teamSize": "6–15",
        "painTask": "إعداد العروض والفواتير",
        "focus": "أتمتة إعداد عروض الأسعار",
        "customerManagement": "واتساب والرسائل",
        "aiUsage": "نعم بشكل بسيط",
        "readiness": "جاهز الآن",
        "budget": "5,000–15,000 دولار",
        "decisionRole": "نعم، صاحب القرار",
    }
    fields.update(overrides)
    return fields


class PromptContractTests(unittest.TestCase):
    def test_prompt_contains_owner_approved_service_and_qualification_contract(self):
        prompt = Path(__file__).resolve().parents[1].joinpath("PROMPT.md").read_text(encoding="utf-8")
        required = [
            "أهلاً وسهلاً في سمارت كرو",
            "Claude Skills",
            "مهارات Claude",
            "integrate AI across internal company operations",
            "next_required_field",
            "ما المهام المتكررة التي تستهلك وقت فريقك أكثر؟",
            "ما نطاق الاستثمار التقريبي المناسب لتحسين عمليات شركتك؟",
            "السيد",
            "السيدة",
            "SmartCrew Assistant",
            "Never call yourself Hermes",
            "السيد ثائر، مدير الشركة",
            "Wolfsburg",
            "فولفسبورغ",
            "الكويت",
            "السعودية",
            "Do not invent or promise sector-specific solutions",
            "budget",
            "decisionRole",
        ]
        for phrase in required:
            self.assertIn(phrase, prompt)


class PublicReplyGuardrailTests(unittest.TestCase):
    def test_sector_specific_capability_question_uses_diplomatic_handoff(self):
        reply = public_guardrail_reply("احنا بنشتغل بالمقاولات شو بتقدروا تعملو لنا", "ar")
        self.assertIn("قطاعات مختلفة", reply)
        self.assertIn("السيد ثائر، مدير الشركة", reply)
        self.assertIn("مكالمة استكشافية قصيرة ومجانية", reply)
        self.assertNotIn("تتبع المهام", reply)
        self.assertNotIn("بنك معرفة", reply)

    def test_location_reply_uses_only_approved_location_and_market(self):
        reply = public_guardrail_reply("وين شركتكم؟", "ar")
        self.assertIn("ألمانيا", reply)
        self.assertIn("فولفسبورغ", reply)
        self.assertIn("الكويت", reply)
        self.assertIn("السعودية", reply)

    def test_general_service_question_stays_with_model(self):
        self.assertIsNone(public_guardrail_reply("شو خدماتكم؟", "ar"))


class ContactRulesTests(unittest.TestCase):
    def test_whatsapp_without_calling_code_is_not_ready(self):
        number, needs_code = normalize_whatsapp("079 123 4567", "")
        self.assertEqual(number, "0791234567")
        self.assertTrue(needs_code)

    def test_any_number_without_plus_or_double_zero_needs_country_code(self):
        for raw in ("0795906347", "971501234567", "4915123456789"):
            with self.subTest(raw=raw):
                number, needs_code = normalize_whatsapp(raw, "")
                self.assertEqual(number, raw)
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

    def test_submission_requires_every_form_step_and_full_whatsapp(self):
        complete = qualified_fields()
        self.assertTrue(ready_for_submission(complete))
        for key in (
            "name", "whatsapp", "email", "company", "industry", "teamSize",
            "painTask", "focus", "customerManagement", "aiUsage", "readiness",
            "budget", "decisionRole",
        ):
            with self.subTest(key=key):
                state = dict(complete)
                state[key] = ""
                self.assertFalse(ready_for_submission(state))

    def test_local_whatsapp_keeps_full_form_unready(self):
        self.assertFalse(ready_for_submission(qualified_fields(whatsapp="0791234567")))

    def test_next_required_field_follows_site_form_order(self):
        state = {}
        ordered = [
            "name", "whatsapp", "email", "company", "industry", "teamSize",
            "painTask", "focus", "customerManagement", "aiUsage", "readiness",
            "budget", "decisionRole",
        ]
        values = qualified_fields()
        for key in ordered:
            self.assertEqual(next_required_field(state), key)
            state[key] = values[key]
        self.assertIsNone(next_required_field(state))

    def test_local_phone_inserts_calling_code_immediately_after_whatsapp(self):
        state = {"name": "خالد", "whatsapp": "0791234567"}
        self.assertEqual(next_required_field(state), "calling_code")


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
        updated, reply = apply_model_result(state, result, current_message="0791234567")
        self.assertEqual(updated["whatsapp"], "0791234567")
        self.assertIn("رمز الدولة", reply)

    def test_booking_words_cannot_be_saved_as_visitor_name(self):
        state = {"lang": "ar"}
        result = parse_model_result(json.dumps({
            "reply": "ما اسمك الكامل؟",
            "fields": {"booking_intent": True, "name": "أحجز مكالمة"},
        }))
        updated, _ = apply_model_result(state, result, current_message="بدي أحجز مكالمة")
        self.assertNotIn("name", updated)
        self.assertTrue(updated["booking_intent"])

    def test_exact_current_choice_cannot_be_misclassified_as_later_field(self):
        state = {
            "lang": "ar",
            "name": "رائد الاختبار",
            "whatsapp": "+999790000000",
            "email": "qa@example.com",
            "company": "شركة اختبار",
            "industry": "مقاولات",
            "teamSize": "6–15",
            "painTask": "متابعة العملاء المحتملين",
            "focus": "أتمتة تجهيز عروض الأسعار",
        }
        result = parse_model_result(json.dumps({
            "reply": "هل تستخدم أدوات ذكاء اصطناعي؟",
            "fields": {"aiUsage": "لا، لكن مهتم جداً"},
        }, ensure_ascii=False))
        updated, _ = apply_model_result(
            state,
            result,
            current_message="واتساب والرسائل",
        )
        self.assertEqual(updated["customerManagement"], "واتساب والرسائل")
        self.assertNotIn("aiUsage", updated)

    def test_email_digits_cannot_replace_existing_whatsapp(self):
        state = {"lang": "ar", "whatsapp": "+999790000000", "calling_code": "+999"}
        result = parse_model_result(json.dumps({
            "reply": "ما اسم شركتك؟",
            "fields": {"email": "qa-20260809t200323z@example.com"},
        }))
        updated, _ = apply_model_result(
            state,
            result,
            current_message="qa-20260809t200323z@example.com",
        )
        self.assertEqual(updated["whatsapp"], "+999790000000")

    def test_user_phone_wins_over_truncated_local_model_extraction(self):
        state = {"lang": "ar"}
        result = parse_model_result(json.dumps({
            "reply": "شكراً",
            "fields": {"whatsapp": "795906347"},
        }))
        updated, reply = apply_model_result(state, result, current_message="0795906347")
        self.assertEqual(updated["whatsapp"], "0795906347")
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
        self.assertTrue(ready_for_submission(qualified_fields(**updated)))

    def test_model_cannot_guess_calling_code_not_present_in_user_message(self):
        state = {"lang": "ar", "whatsapp": "0791234567"}
        result = parse_model_result(json.dumps({
            "reply": "تم",
            "fields": {"calling_code": "+962"},
        }))
        updated, reply = apply_model_result(state, result, current_message="الأردن")
        self.assertEqual(updated["whatsapp"], "0791234567")
        self.assertIn("رمز الدولة", reply)

    def test_model_cannot_internationalize_local_number_without_user_code(self):
        state = {"lang": "ar"}
        result = parse_model_result(json.dumps({
            "reply": "تم",
            "fields": {"whatsapp": "+962791234567"},
        }))
        updated, reply = apply_model_result(state, result, current_message="0791234567")
        self.assertEqual(updated["whatsapp"], "0791234567")
        self.assertIn("رمز الدولة", reply)

    def test_address_reply_uses_requested_arabic_honorific(self):
        self.assertEqual(
            address_reply({"lang": "ar", "name": "خالد تجربة", "title": "mr"}, "ما حجم فريقكم؟"),
            "السيد خالد، ما حجم فريقكم؟",
        )
        self.assertEqual(
            address_reply({"lang": "ar", "name": "سارة أحمد", "title": "ms"}, "ما حجم فريقكم؟"),
            "السيدة سارة، ما حجم فريقكم؟",
        )

    def test_address_reply_does_not_duplicate_existing_honorific(self):
        reply = "السيد خالد، ما حجم فريقكم؟"
        self.assertEqual(address_reply({"lang": "ar", "name": "خالد", "title": "mr"}, reply), reply)
        embedded = "أهلاً بك يا سيد خالد. ما اسم شركتك؟"
        self.assertEqual(address_reply({"lang": "ar", "name": "خالد", "title": "mr"}, embedded), embedded)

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
    def test_session_database_permissions_are_owner_only(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "sessions.db"
            path.touch(mode=0o644)
            path.chmod(0o644)
            SessionStore(path)
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)

    def test_sessions_expire_after_one_hour(self):
        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "sessions.db", ttl_seconds=3600)
            with patch("smartcrew_agent.time.time", return_value=1000):
                store.save("abc", {"name": "A"})
            with patch("smartcrew_agent.time.time", return_value=4601):
                self.assertIsNone(store.load("abc"))
                self.assertEqual(store.cleanup(), 1)

    def test_full_conversation_archive_survives_session_cleanup(self):
        with tempfile.TemporaryDirectory() as d:
            store = SessionStore(Path(d) / "sessions.db", ttl_seconds=3600)
            with patch("smartcrew_agent.time.time", return_value=1000):
                store.save("abc", {"history": []})
                store.append_turn("abc", "user", "مرحبا")
                store.append_turn("abc", "assistant", "أهلاً وسهلاً في سمارت كرو")
            with patch("smartcrew_agent.time.time", return_value=4601):
                self.assertEqual(store.cleanup(), 1)
            self.assertEqual(
                [(row["role"], row["text"]) for row in store.list_messages("abc")],
                [("user", "مرحبا"), ("assistant", "أهلاً وسهلاً في سمارت كرو")],
            )

    def test_existing_session_history_is_backfilled_into_archive(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "sessions.db"
            store = SessionStore(path, ttl_seconds=3600)
            store.save("legacy-session", {
                "history": [
                    {"role": "user", "text": "مرحبا"},
                    {"role": "assistant", "text": "أهلاً وسهلاً في سمارت كرو"},
                ]
            })
            reopened = SessionStore(path, ttl_seconds=3600)
            self.assertEqual(
                [(item["role"], item["text"]) for item in reopened.list_messages("legacy-session")],
                [("user", "مرحبا"), ("assistant", "أهلاً وسهلاً في سمارت كرو")],
            )
            SessionStore(path, ttl_seconds=3600)
            self.assertEqual(len(reopened.list_messages("legacy-session")), 2)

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
                    "fields": {**qualified_fields(), "lang": "ar"},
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
            first_message = (
                "أنا أحمد من شركة ألف، واتساب +962****6347 والبريد ahmad@example.com. "
                "المجال مقاولات، الفريق 6–15، والمهام إعداد العروض والفواتير. "
                "الأولوية أتمتة إعداد عروض الأسعار، وندير العملاء عبر واتساب والرسائل، "
                "ونستخدم AI نعم بشكل بسيط، وجاهز الآن، والاستثمار 5,000–15,000 دولار، "
                "ونعم، صاحب القرار."
            )
            first = engine.handle(first_message, "session-123")
            second = engine.handle("شكراً", "session-123")
            self.assertTrue(first["submitted"])
            self.assertTrue(second["submitted"])
            self.assertEqual(model.calls, 1)
            self.assertEqual(leads.calls, 1)
            self.assertEqual(leads.last["page"], "hermes:web")
            self.assertEqual(leads.last["budget"], "5,000–15,000 دولار")
            self.assertEqual(leads.last["industry"], "مقاولات")
            self.assertNotIn("website", leads.last)
            archived = store.list_messages("session-123")
            self.assertEqual([turn["role"] for turn in archived], ["user", "assistant", "user", "assistant"])
            self.assertEqual(archived[0]["text"], first_message)
            self.assertEqual(archived[-1]["text"], second["reply"])

    def test_local_number_does_not_submit_until_calling_code_arrives(self):
        class Model:
            def __init__(self): self.index = 0
            def complete(self, message, state):
                outputs = [
                    {"reply": "شكراً", "fields": {"whatsapp": "0791234567", "lang": "ar"}},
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
            store = SessionStore(Path(d) / "db")
            seeded = qualified_fields(whatsapp="")
            seeded.update({"lang": "ar", "booking_intent": True, "submitted": False, "history": []})
            store.save("session-456", seeded)
            engine = ChatEngine(store, Model(), leads)
            first = engine.handle("0791234567", "session-456")
            self.assertIn("رمز الدولة", first["reply"])
            self.assertEqual(leads.calls, 0)
            second = engine.handle("+962", "session-456")
            self.assertTrue(second["submitted"])
            self.assertEqual(leads.calls, 1)

    def test_chat_engine_rejects_model_guessed_country_code(self):
        class Model:
            def complete(self, message, state):
                return json.dumps({
                    "reply": "تم",
                    "fields": {
                        **qualified_fields(whatsapp="+962795906347"),
                        "calling_code": "+962",
                        "lang": "ar",
                    },
                }, ensure_ascii=False)
        class Leads:
            calls = 0
            def submit(self, lead):
                self.calls += 1
                return {"ok": True}

        with tempfile.TemporaryDirectory() as d:
            leads = Leads()
            engine = ChatEngine(SessionStore(Path(d) / "db"), Model(), leads)
            result = engine.handle("0795906347", "session-guess1")
            self.assertIn("رمز الدولة", result["reply"])
            self.assertFalse(result["submitted"])
            self.assertEqual(leads.calls, 0)

    def test_chat_engine_addresses_named_visitor_with_title(self):
        class Model:
            def complete(self, message, state):
                return json.dumps({
                    "reply": "ما اسم شركتك؟",
                    "fields": {"name": "خالد تجربة", "title": "mr", "lang": "ar"},
                }, ensure_ascii=False)
        class Leads:
            def submit(self, lead): raise AssertionError("must not submit")

        with tempfile.TemporaryDirectory() as d:
            engine = ChatEngine(SessionStore(Path(d) / "db"), Model(), Leads())
            result = engine.handle("اسمي خالد تجربة", "session-title1")
            self.assertEqual(result["reply"], "السيد خالد، ما اسم شركتك؟")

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
        system_message = seen["payload"]["messages"][0]["content"]
        self.assertIn('"next_required_field": "whatsapp"', system_message)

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
