---
title: "Authentication and authorization"
summary: "Authentication establishes identity. Authorization checks permission for a particular operation."
section: "fundamentals"
topic: "Backend concepts"
tech: ["flask"]
---

## How it works

Authentication establishes identity. Authorization checks permission for a particular operation.

## Follow the data

Session → identity → permission check

## Practical example

A signed-in reader may view a note. Editing it also requires ownership or an editor role.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
