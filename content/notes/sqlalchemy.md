---
title: SQLAlchemy quick start
prerequisites: Python 3.10 and an isolated Python environment
example:
  versions: SQLAlchemy 2.0.59; Python 3.10.6
  status: tested
  checked: "2026-12-12"
  details: The SQLite example inserted one row and read back Atlas.
---

Install the pinned maintenance release, save the example as `notes.py`, and run `python notes.py`. Expect `Atlas`. The bundled Python driver supplies SQLite.

```bash
python -m pip install SQLAlchemy==2.0.59
```

```python
from sqlalchemy import create_engine, text

engine = create_engine("sqlite://")
with engine.begin() as connection:
    connection.execute(text("CREATE TABLE notes (title TEXT NOT NULL)"))
    connection.execute(text("INSERT INTO notes VALUES (:title)"), {"title": "Atlas"})
    print(connection.execute(text("SELECT title FROM notes")).scalar_one())
engine.dispose()
```

The example is intentionally in memory. For persistent data, set a file-backed URL and apply schema migrations before running application queries.
