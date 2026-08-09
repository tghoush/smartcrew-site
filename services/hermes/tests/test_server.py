import json
import os
import threading
import unittest
import urllib.error
import urllib.request

from unittest.mock import patch

from server import RateLimiter, create_server, session_ttl_seconds


class RuntimeConfigTests(unittest.TestCase):
    def test_site_session_state_defaults_to_thirty_days_and_is_configurable(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(session_ttl_seconds(), 30 * 24 * 60 * 60)
        with patch.dict(os.environ, {"SMARTCREW_SESSION_TTL_SECONDS": "86400"}, clear=True):
            self.assertEqual(session_ttl_seconds(), 86400)


class ApiServerIntegrationTests(unittest.TestCase):
    def setUp(self):
        class Engine:
            def handle(self, message, session_id):
                return {"reply": f"reply:{message}:{session_id}", "submitted": False}
        self.server = create_server(Engine(), "api-secret-123456789", "127.0.0.1", 0)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)

    def test_health_is_public_and_chat_requires_bearer_token(self):
        with urllib.request.urlopen(self.base + "/health", timeout=2) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.load(response), {"ok": True})

        req = urllib.request.Request(
            self.base + "/chat",
            data=b'{"message":"hello","sessionId":"session-123"}',
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req, timeout=2)
        self.assertEqual(ctx.exception.code, 401)

    def test_chat_returns_generic_reply_contract(self):
        req = urllib.request.Request(
            self.base + "/chat",
            data=b'{"message":"hello","sessionId":"session-123"}',
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer api-secret-123456789",
            },
        )
        with urllib.request.urlopen(req, timeout=2) as response:
            body = json.load(response)
        self.assertEqual(body["reply"], "reply:hello:session-123")
        self.assertNotIn("submitted", body)

    def test_unknown_path_and_oversized_body_are_rejected(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(self.base + "/missing", timeout=2)
        self.assertEqual(ctx.exception.code, 404)
        req = urllib.request.Request(
            self.base + "/chat",
            data=b"x" * 10001,
            method="POST",
            headers={"Authorization": "Bearer api-secret-123456789"},
        )
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req, timeout=2)
        self.assertEqual(ctx.exception.code, 413)


class RateLimiterTests(unittest.TestCase):
    def test_limits_each_session_and_total_then_recovers(self):
        now = [1000.0]
        limiter = RateLimiter(per_key=2, global_limit=3, window_seconds=60, clock=lambda: now[0])
        self.assertTrue(limiter.allow("a"))
        self.assertTrue(limiter.allow("a"))
        self.assertFalse(limiter.allow("a"))
        self.assertTrue(limiter.allow("b"))
        self.assertFalse(limiter.allow("c"))
        now[0] += 61
        self.assertTrue(limiter.allow("a"))

    def test_server_returns_429_before_calling_engine(self):
        class Engine:
            calls = 0
            def handle(self, message, session_id):
                self.calls += 1
                return {"reply": "ok"}
        engine = Engine()
        server = create_server(
            engine,
            "api-secret-123456789",
            "127.0.0.1",
            0,
            limiter=RateLimiter(per_key=1, global_limit=2, window_seconds=60),
        )
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            url = f"http://127.0.0.1:{server.server_port}/chat"
            def request():
                return urllib.request.urlopen(urllib.request.Request(
                    url,
                    data=b'{"message":"hello","sessionId":"rate-session"}',
                    method="POST",
                    headers={"Authorization": "Bearer api-secret-123456789"},
                ), timeout=2)
            with request() as response:
                self.assertEqual(response.status, 200)
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                request()
            self.assertEqual(ctx.exception.code, 429)
            self.assertEqual(engine.calls, 1)
        finally:
            server.shutdown(); server.server_close(); thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
