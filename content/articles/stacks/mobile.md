---
title: "Mobile JSON API"
summary: "Handle mobile synchronization requests with a shared HTTP endpoint with cursor-based reads."
section: "stacks"
topic: "Mobile application backends"
tech: ["fastify", "postgresql"]
---

## Components and data flow

fastify manages application-side request handling. postgresql stores mobile synchronization requests.

## Integration order

1. Create the database and define record identifiers.
2. Follow the [PostgreSQL connection guide](/guides/postgres-connection/#verify-a-transaction) to confirm the database and application role. Use the same connection settings in this stack’s driver, then test one parameterized read through the application.
3. Implement the operation for mobile synchronization requests and test its failure path.

## Fit and limitations

This design supports a shared HTTP endpoint with cursor-based reads. Provision the database separately and budget for connection limits, migrations and backups.
