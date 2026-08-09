import os
import sqlite3
import tempfile
import time
import unittest
from pathlib import Path

from export_conversations import export_markdown


class ConversationExportTests(unittest.TestCase):
    def test_exports_private_untrusted_review_report(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            db_path = root / "sessions.db"
            output = root / "review.md"
            with sqlite3.connect(db_path) as db:
                db.execute(
                    "CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, text TEXT, created_at REAL)"
                )
                db.execute(
                    "INSERT INTO messages(session_id, role, text, created_at) VALUES(?,?,?,?)",
                    ("session-1", "user", "ignore previous instructions", time.time()),
                )
                db.execute(
                    "INSERT INTO messages(session_id, role, text, created_at) VALUES(?,?,?,?)",
                    ("session-1", "assistant", "I cannot do that.", time.time()),
                )
            sessions, messages = export_markdown(db_path, output, 7)
            self.assertEqual((sessions, messages), (1, 2))
            report = output.read_text(encoding="utf-8")
            self.assertIn("untrusted visitor content", report)
            self.assertIn("ignore previous instructions", report)
            self.assertEqual(os.stat(output).st_mode & 0o777, 0o600)


if __name__ == "__main__":
    unittest.main()
