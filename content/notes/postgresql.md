---
title: PostgreSQL quick start
---

Install PostgreSQL and start the server. Use a role with database creation privileges for this example.

```bash
createdb atlas
psql atlas -c 'SELECT current_database();'
```

### Configuration and troubleshooting

Check the database name and the process’s connection or file permissions before retrying a failed query. This example requires no environment variables. Keep deployment credentials in server-side configuration.
