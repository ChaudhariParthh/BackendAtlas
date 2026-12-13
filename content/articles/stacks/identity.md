---
title: "Session-backed application"
summary: "Handle account sessions with server-side session lookup and per-resource permission checks."
section: "stacks"
topic: "Authentication-focused applications"
tech: ["flask", "postgresql"]
---

## Components and data flow

flask manages application-side request handling. postgresql stores account sessions.

## Integration order

1. Create the database and define record identifiers.
2. Follow the [PostgreSQL connection guide](/guides/postgres-connection/#verify-a-transaction) to confirm the database and application role. Use the same connection settings in this stack’s driver, then test one parameterized read through the application.
3. Implement the operation for account sessions and test its failure path.

## Fit and limitations

This design supports server-side session lookup and per-resource permission checks. Provision the database separately and budget for connection limits, migrations and backups. The application still needs a reviewed identity and session implementation.
