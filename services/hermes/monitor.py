#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import os
import time
import urllib.request
from pathlib import Path

CHECKS = {
    "hermes": "http://127.0.0.1:8765/health",
    "website_local": "http://127.0.0.1:4750/",
    "website_public": "https://smartcrew.tech/",
}
STATE = Path(os.environ.get("SMARTCREW_MONITOR_STATE", "/var/lib/smartcrew/monitor.json"))


def run_checks() -> dict[str, object]:
    failures: dict[str, str] = {}
    for name, url in CHECKS.items():
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "SmartCrewMonitor/1"})
            with urllib.request.urlopen(request, timeout=10) as response:
                if response.status != 200:
                    failures[name] = f"HTTP {response.status}"
        except Exception as exc:
            failures[name] = type(exc).__name__
    return {"ok": not failures, "failures": failures, "checked_at": int(time.time())}


def telegram(text: str) -> None:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "")
    if not token or not chat_id:
        raise RuntimeError("Telegram monitor environment missing")
    payload = json.dumps({"chat_id": chat_id, "text": text}).encode()
    request = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        if response.status != 200:
            raise RuntimeError(f"Telegram HTTP {response.status}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    current = run_checks()
    if args.check_only:
        print(json.dumps(current, separators=(",", ":")))
        raise SystemExit(0 if current["ok"] else 1)

    previous = None
    try:
        previous = json.loads(STATE.read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        pass

    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(current, separators=(",", ":")))

    if previous is None or bool(previous.get("ok")) == bool(current["ok"]):
        return
    if current["ok"]:
        telegram("✅ SmartCrew رجع شغّال: الموقع وهيرميس سليمين.")
    else:
        failed = ", ".join(sorted(current["failures"]))
        telegram(f"🚨 عطل SmartCrew: {failed}. systemd سيحاول الاستعادة تلقائياً.")


if __name__ == "__main__":
    main()
