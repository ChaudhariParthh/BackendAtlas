---
title: Verify a PostgreSQL application connection
summary: Test the same database connection your backend will use and verify the database, role and transaction boundary.
section: guides
topic: Database integration
tech: [postgresql]
requires: PostgreSQL server, an application role and the psql client
version: PostgreSQL and psql 19.0 (reference baseline, unverified on a live server)
difficulty: Intermediate
verified: "2026-12-12"
example:
  versions: PostgreSQL and psql 19.0
  status: unverified
  checked: "2026-12-12"
  details: Reviewed against the PostgreSQL 19 documentation. No local PostgreSQL server or psql binary was available.
sources:
  - https://www.postgresql.org/docs/19/app-psql.html
  - https://www.postgresql.org/docs/19/libpq-envars.html
---

## Prepare the connection

Install the PostgreSQL command-line client for your platform. Obtain the hostname, port, database name and role from your database administrator. The example assumes a local server and an existing role named atlas_reader with connection permission.

## Configure the client

The backend owns the connection. Keep its credentials on the server. For local development, the following command prompts for a password if required.

```bash
psql --host=localhost --port=5432 --username=atlas_reader --dbname=atlas
```

When your runtime supplies configuration through environment variables, use PGHOST, PGPORT, PGUSER and PGDATABASE for these four values. Follow the provider's TLS and certificate requirements for remote connections.

## Verify a transaction

```sql
BEGIN READ ONLY;
SELECT current_database(), current_user;
ROLLBACK;
```

The result should identify the intended database and application role. The transaction leaves the database unchanged.

## Connect the backend

Pass the verified connection settings to the PostgreSQL driver your backend uses. Keep a connection pool per application process where supported. A browser sends requests to that application's HTTP endpoint. The endpoint checks permissions, executes a parameterized query and returns only the required fields.

## Troubleshoot

A connection refusal generally means that the address is unreachable or no server is listening there. An authentication failure means the server responded but rejected the role or credentials. A permission error after connecting indicates that the role needs the appropriate operation on the relevant object. Grant only the access required.

