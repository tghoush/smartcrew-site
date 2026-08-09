# SmartCrew Hermes service

Isolated website agent used by `src/app/api/chat/route.ts`.

## Runtime

- Python 3.12 standard library only
- Binds to `127.0.0.1:8765`
- SQLite session state with a one-hour inactivity TTL
- Per-session and global request limits
- Strict JSON model boundary through OpenRouter
- Leads are delivered to the site's authenticated `/api/lead` route

## Test

```bash
python3 -m unittest discover -s tests -v
python3 -m py_compile smartcrew_agent.py server.py
```

## Required server environment

See `deploy/smartcrew-hermes.service`. Secrets belong in `/etc/smartcrew-hermes.env`; never commit them.
