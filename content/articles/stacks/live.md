---
title: "Live activity feed"
summary: "Handle activity events with an HTTP event stream backed by a durable event log."
section: "stacks"
topic: "Real-time applications"
tech: ["express", "postgresql"]
---

## Components and data flow

express manages application-side request handling. postgresql stores activity events.

## Integration order

1. Create the database and define record identifiers.
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for activity events and test its failure path.

## Fit and limitations

This design supports an HTTP event stream backed by a durable event log. Provision the database separately and budget for connection limits, migrations and backups. Reconnect clients using a durable event cursor.
