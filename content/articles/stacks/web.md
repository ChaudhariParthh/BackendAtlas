---
title: "Relational web application"
summary: "Handle form submissions with a shared database and independent HTTP handlers."
section: "stacks"
topic: "Full-stack web applications"
tech: ["express", "postgresql"]
---

## Components and data flow

express manages application-side request handling. postgresql stores form submissions.

## Integration order

1. Create the database and define record identifiers.
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for form submissions and test its failure path.

## Fit and limitations

This design supports a shared database and independent HTTP handlers. Provision the database separately and budget for connection limits, migrations and backups.
