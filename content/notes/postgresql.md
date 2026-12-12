---
title: PostgreSQL quick start
prerequisites: PostgreSQL 19.0 server, matching psql and createdb clients, and a local role allowed to create a scratch database
example:
  versions: PostgreSQL and client tools 19.0
  status: unverified
  details: Reviewed against the PostgreSQL 19 client documentation; no live PostgreSQL server was used.
---

Install PostgreSQL and start the server. Use a role with database creation privileges for this example.

```bash
createdb atlas_profile
psql atlas_profile -c 'SELECT current_database();'
```

### Configuration and troubleshooting

Check the database name and the process’s connection or file permissions before retrying a failed query. This example requires no environment variables. Keep deployment credentials in server-side configuration.
