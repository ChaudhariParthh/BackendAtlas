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
  details: Ran twice against a disposable file; both runs printed Atlas.
sources: ["https://docs.python.org/3/library/sqlite3.html"]
---

## Prepare your environment

Start in an empty writable folder. Python’s standard sqlite3 module supplies the driver. No service account, password or environment variable is required.

```bash
python --version
```

## Write and read a record

```python
import sqlite3
with sqlite3.connect('atlas-python-guide.db') as db:
    db.execute('CREATE TABLE IF NOT EXISTS notes (title TEXT UNIQUE)')
    db.execute('INSERT OR IGNORE INTO notes VALUES (?)', ('Atlas',))
    row = db.execute('SELECT title FROM notes WHERE title = ?', ('Atlas',)).fetchone()
    print(row[0])
```

## Verify the result

Save the example as read_notes.py and run `python read_notes.py`. Run it twice. Each run should print Atlas.

## Application boundary

Keep the database file on the application host. A browser can request a record through an HTTP handler that validates input and queries the file on its behalf.

## Security and troubleshooting

Bind user input as query parameters. Restrict file access to the application user. If the table is missing, check the working directory and database filename.
