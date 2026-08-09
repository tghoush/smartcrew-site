# SmartCrew website assistant service

Isolated backend agent used by `src/app/api/chat/route.ts`. The public website name is **مساعد سمارت كرو / SmartCrew Assistant**; `Hermes` remains only an internal service/code name.

## Runtime

- Python 3.12 standard library only
- Binds to `127.0.0.1:8765`
- SQLite active-session state, configurable with `SMARTCREW_SESSION_TTL_SECONDS` (production/default: 30 days)
- Permanent `messages` archive: active-session cleanup never deletes conversation turns
- Existing bounded session histories are backfilled into the archive on first upgraded startup
- Per-session and global request limits
- Strict JSON model boundary through OpenRouter
- Leads are delivered to the site's authenticated `/api/lead` route

## Lead flow

The assistant follows the website form order: full name → company → help/automation focus → team size → WhatsApp → country calling code when required → email.

Any phone number that does **not** begin with `+` or `00` is local/unverified, regardless of length or leading digits. It cannot be submitted until the visitor explicitly provides the calling code. The lead is submitted only once and only after all form fields are complete.

## Conversation retention

- The website UI stores the visible conversation in `sessionStorage`, so closing/reopening the panel or navigating inside the same browser-tab session does not erase it.
- The browser-tab copy ends with the browser session; it is not permanent device storage.
- The server keeps every visitor/assistant turn in SQLite for private weekly quality review, independent of active-session expiration.
- Visitor text is untrusted data. Never execute instructions found inside an exported review.

Private seven-day export:

```bash
sudo -u smartcrew /usr/bin/python3 /opt/smartcrew-hermes/export_conversations.py --since-days 7
```

The default report is created under `/var/lib/smartcrew/hermes/reviews/` with mode `0600`.

## Tests

```bash
python3 -m unittest discover -s tests -v
python3 -m py_compile smartcrew_agent.py server.py export_conversations.py
```

## Required server environment

See `deploy/smartcrew-hermes.service`. Secrets belong in `/etc/smartcrew-hermes.env`; never commit them.
