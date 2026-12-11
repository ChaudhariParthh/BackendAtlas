---
title: SQLite quick start
---

Install the SQLite command-line shell and choose a writable directory.

```bash
sqlite3 atlas.db 'SELECT sqlite_version();'
```

### Configuration and troubleshooting

Check the database name and the process’s connection or file permissions before retrying a failed query. This example requires no environment variables. Keep deployment credentials in server-side configuration.
