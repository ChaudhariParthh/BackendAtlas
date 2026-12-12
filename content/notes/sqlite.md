---
title: SQLite quick start
prerequisites: SQLite CLI and a writable scratch directory
example:
  versions: SQLite CLI 3.55.0
  status: unverified
  details: The SQL returned Atlas on SQLite 3.37.2 through Python 3.10.6. The SQLite 3.55.0 shell invocation was not tested.
---

Install the SQLite command-line shell and choose a writable directory.

```bash
sqlite3 atlas-profile.db "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL); INSERT OR IGNORE INTO notes VALUES (1, 'Atlas'); SELECT title FROM notes WHERE id = 1;"
```

### Configuration and troubleshooting

Check the database name and the process’s connection or file permissions before retrying a failed query. This example requires no environment variables. Keep deployment credentials in server-side configuration.
