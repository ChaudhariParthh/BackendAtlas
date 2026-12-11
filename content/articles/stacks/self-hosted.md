---
title: "Single-host notes"
summary: "Handle private notes with one application process and a local database file."
section: "stacks"
topic: "Self-hosted applications"
tech: ["flask", "sqlite"]
---

## Components and data flow

flask manages application-side request handling. sqlite stores private notes.

## Integration order

1. Create the database and define record identifiers.
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for private notes and test its failure path.

## Fit and limitations

This design supports one application process and a local database file. Keep the database file on persistent local storage and plan for serialized writes.
