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
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for orders and order lines and test its failure path.

## Fit and limitations

This design supports atomic updates to inventory and order state. Provision the database separately and budget for connection limits, migrations and backups. Coordinate payment updates through verified, idempotent events.
