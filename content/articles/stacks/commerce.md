---
title: "Transactional order service"
summary: "Handle orders and order lines with atomic updates to inventory and order state."
section: "stacks"
topic: "E-commerce"
tech: ["fastify", "postgresql"]
---

## Components and data flow

fastify manages application-side request handling. postgresql stores orders and order lines.

## Integration order

1. Create the database and define record identifiers.
2. Follow the [PostgreSQL connection guide](/guides/postgres-connection/#verify-a-transaction) to confirm the database and application role. Use the same connection settings in this stack’s driver, then test one parameterized read through the application.
3. Implement the operation for orders and order lines and test its failure path.

## Fit and limitations

This design supports atomic updates to inventory and order state. Provision the database separately and budget for connection limits, migrations and backups. Coordinate payment updates through verified, idempotent events.
