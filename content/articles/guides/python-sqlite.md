---
title: "Read SQLite records from Python"
summary: "Bind a query parameter and read the matching row from a Python process."
section: "guides"
topic: "Database integration"
tech: ["sqlite"]
requires: "Python 3 with sqlite3"
version: "Python 3.10.6 with SQLite 3.37.2"
difficulty: "Beginner"
verified: "2026-12-12"
example:
  versions: Python 3.10.6 with SQLite 3.37.2
  status: tested
  checked: "2026-12-12"
  details: Both runs printed Atlas. A separate read-only connection confirmed exactly one persisted row.
sources:
  - "https://docs.python.org/3.10/library/sqlite3.html"
  - "https://sqlite.org/whentouse.html"
  - "https://sqlite.org/rescode.html"
  - "https://www.sqlite.org/lang_conflict.html"
---

## Decide whether SQLite fits

Use SQLite for local tools, prototypes, or a backend that queries a persistent file on the same host and can handle short writes taking turns. The Python process opens the database file directly. No separate database server is needed.

Choose a server database such as [PostgreSQL](/technologies/postgresql/) if several application hosts need shared data or if many writes need to proceed concurrently. SQLite allows one writer at a time per database file. Avoid treating a shared network folder as a substitute for a database server.

## Prepare your environment

Create an empty writable folder for this exercise and open your terminal there. Use Python 3 with the `sqlite3` standard library module available. No service account, password, environment variable, or package installation is required. If your Python 3 command is `python3` or `py -3`, use it throughout the guide.

```bash
python -c "import sys, sqlite3; print(sys.version.split()[0], sqlite3.sqlite_version)"
```

This prints the Python and SQLite runtime versions used by that interpreter. The tested versions are listed above.

## Write and read a record

Save this script as `read_notes.py` in the exercise folder. The database filename is relative to the terminal’s working directory.

```python
import sqlite3
from contextlib import closing

with closing(sqlite3.connect('atlas-python-guide.db')) as db:
    with db:
        db.execute('CREATE TABLE IF NOT EXISTS notes (title TEXT UNIQUE)')
        db.execute('INSERT OR IGNORE INTO notes VALUES (?)', ('Atlas',))
        row = db.execute('SELECT title FROM notes WHERE title = ?', ('Atlas',)).fetchone()
    print(row[0])
```

The `?` placeholders bind values separately from SQL. The unique title and `INSERT OR IGNORE` keep the sample row from being added again. The inner `with` commits a successful write or rolls back on an exception. The outer `with` closes the connection.

## Verify the result

Run these commands from the same folder:

```bash
python read_notes.py
python read_notes.py
python -c "import sqlite3; db = sqlite3.connect('file:atlas-python-guide.db?mode=ro', uri=True); print(db.execute('SELECT title FROM notes').fetchall()); db.close()"
```

Expected output, in order:

```text
Atlas
Atlas
[('Atlas',)]
```

The third command opens the existing database read-only and confirms the record persisted without a duplicate. It fails if the file is missing.

## Application boundary

In a notes app, the browser requests a record from an HTTP endpoint. The handler validates the requested title, checks access if notes are private, calls a database function that binds the title as a parameter, and returns JSON or a `404` when no record matches. Keep the database outside public directories on persistent storage writable by the application user. Run schema migrations separately from request handling so a request does not create or seed tables.

## A prompt for your existing project

<div class="article-prompt">
<div class="article-prompt-label">AI prompt</div>

```text
Inspect my Python backend's routes, data layer, migrations, and tests before editing. Propose the smallest change to read an existing note by title using SQLite. Reuse project conventions and preserve existing routes, responses, and authentication. Bind the title as a SQL parameter, handle an absent row using the existing API convention, and use a disposable database fixture to test a hit and a miss. Keep schema changes in the project's migration flow. Ask me to confirm the database path and any schema changes. Do not write to an existing database during tests. Tell me which checks ran and what I need to verify locally.
```

</div>

An AI coding tool can draft the query, route changes, and fixture tests. You choose the storage path and permissions, approve any migration, and run the checks against the intended environment. Confirm existing endpoints still work and the deployed service can read and write its database after a restart.

## Security and troubleshooting

<details class="article-troubleshooting">
<summary>SQLite installation, file access, and writes</summary>

- **`ModuleNotFoundError` when importing `sqlite3`.** Run the version check above with the interpreter that launches your app. If that build lacks SQLite support, select a Python distribution that includes `sqlite3`.
- **`no such table: notes`.** Run `python -c "import os; print(os.getcwd())"` and check the configured filename. A relative path can lead to a newly created empty file. If the intended file is missing its schema, apply the approved migration to that file.
- **`unable to open database file` or `attempt to write a readonly database`.** Check that the intended file and parent directory exist where expected. Check permissions as the application user and look for a read-only connection. Grant only the required access to the intended writable data directory. Keep read-only mode for verification.
- **`database is locked`.** Check for a database viewer or another worker holding an open write transaction. End the transaction you control, close unused connections, and keep writes short. Recurring contention may call for a server database.

</details>
