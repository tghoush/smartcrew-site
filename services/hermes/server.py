from __future__ import annotations

import json
import os
import threading
import time
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Callable

from smartcrew_agent import ChatEngine, HttpLeadClient, OpenRouterClient, SessionStore, validate_chat_request

MAX_BODY = 10_000
DEFAULT_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60


def session_ttl_seconds() -> int:
    try:
        value = int(os.environ.get("SMARTCREW_SESSION_TTL_SECONDS", str(DEFAULT_SESSION_TTL_SECONDS)))
    except ValueError:
        return DEFAULT_SESSION_TTL_SECONDS
    return min(DEFAULT_SESSION_TTL_SECONDS, max(3600, value))


class RateLimiter:
    def __init__(
        self,
        per_key: int = 12,
        global_limit: int = 120,
        window_seconds: int = 60,
        clock: Callable[[], float] = time.monotonic,
    ):
        self.per_key = per_key
        self.global_limit = global_limit
        self.window_seconds = window_seconds
        self.clock = clock
        self._global: deque[float] = deque()
        self._keys: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        now = self.clock()
        cutoff = now - self.window_seconds
        with self._lock:
            while self._global and self._global[0] <= cutoff:
                self._global.popleft()
            bucket = self._keys[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.per_key or len(self._global) >= self.global_limit:
                return False
            bucket.append(now)
            self._global.append(now)
            return True


def create_server(
    engine: Any,
    token: str,
    host: str = "127.0.0.1",
    port: int = 8765,
    limiter: RateLimiter | None = None,
) -> ThreadingHTTPServer:
    if len(token) < 16:
        raise ValueError("API token too short")

    rate_limiter = limiter or RateLimiter()

    class Handler(BaseHTTPRequestHandler):
        server_version = "SmartCrewHermes/1"
        sys_version = ""

        def log_message(self, fmt: str, *args: Any) -> None:
            # Keep access logs bounded and free of bodies, tokens, and query strings.
            print(f"http {self.command} {self.path.split('?', 1)[0]} {args[1] if len(args) > 1 else '-'}")

        def _json(self, status: int, payload: dict[str, Any]) -> None:
            raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self) -> None:
            if self.path == "/health":
                self._json(200, {"ok": True})
            else:
                self._json(404, {"ok": False, "error": "not_found"})

        def do_POST(self) -> None:
            if self.path != "/chat":
                self._json(404, {"ok": False, "error": "not_found"})
                return
            try:
                length = int(self.headers.get("Content-Length", "-1"))
            except ValueError:
                length = -1
            if length < 0:
                self._json(411, {"ok": False, "error": "length_required"})
                return
            if length > MAX_BODY:
                self._json(413, {"ok": False, "error": "too_large"})
                return
            body = self.rfile.read(length)
            try:
                message, session_id = validate_chat_request(
                    body,
                    self.headers.get("Authorization", ""),
                    token,
                )
            except PermissionError:
                self._json(401, {"ok": False, "error": "unauthorized"})
                return
            except ValueError:
                self._json(400, {"ok": False, "error": "bad_request"})
                return
            if not rate_limiter.allow(session_id):
                self._json(429, {"ok": False, "error": "rate_limited"})
                return
            try:
                result = engine.handle(message, session_id)
            except Exception:
                self._json(502, {"ok": False, "error": "upstream"})
                return
            reply = result.get("reply")
            if not isinstance(reply, str) or not reply.strip():
                self._json(502, {"ok": False, "error": "empty_reply"})
                return
            self._json(200, {"reply": reply.strip()})

    server = ThreadingHTTPServer((host, port), Handler)
    server.daemon_threads = True
    return server


def main() -> None:
    root = Path(__file__).resolve().parent
    state_dir = Path(os.environ.get("SMARTCREW_STATE_DIR", root / "state"))
    token = os.environ.get("SMARTCREW_API_TOKEN", "")
    prompt = (root / "PROMPT.md").read_text(encoding="utf-8")
    store = SessionStore(state_dir / "sessions.db", ttl_seconds=session_ttl_seconds())
    model = OpenRouterClient(
        api_key=os.environ.get("OPENROUTER_API_KEY", ""),
        model=os.environ.get("SMARTCREW_MODEL", "google/gemini-2.5-flash-lite"),
        system_prompt=prompt,
    )
    leads = HttpLeadClient(
        os.environ.get("LEAD_API_URL", "https://smartcrew.tech/api/lead"),
        os.environ.get("LEAD_API_TOKEN", ""),
    )
    engine = ChatEngine(store, model, leads)

    stop = threading.Event()
    def cleanup_loop() -> None:
        while not stop.wait(300):
            store.cleanup()
    threading.Thread(target=cleanup_loop, name="session-cleanup", daemon=True).start()

    server = create_server(
        engine,
        token,
        os.environ.get("SMARTCREW_HOST", "127.0.0.1"),
        int(os.environ.get("SMARTCREW_PORT", "8765")),
    )
    try:
        server.serve_forever(poll_interval=0.5)
    finally:
        stop.set()
        server.server_close()


if __name__ == "__main__":
    main()
