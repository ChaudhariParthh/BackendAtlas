---
title: "Model-assisted notes"
summary: "Handle notes and model summaries with a server-side adapter to a separately configured local model."
section: "stacks"
topic: "AI-powered applications"
tech: ["flask", "sqlite"]
---

## Components and data flow

flask manages application-side request handling. sqlite stores notes and model summaries. The application must supply its own model adapter and execution environment.

## Integration order

1. Create the database and define record identifiers.
2. Configure the application’s database driver and test one parameterized read.
3. Implement the operation for notes and model summaries and test its failure path.

## Fit and limitations

This design supports a server-side adapter to a separately configured local model. Keep the database file on persistent local storage and plan for serialized writes.
