---
title: "Environment variables"
summary: "Process configuration can be supplied when the application starts."
section: "fundamentals"
topic: "Backend concepts"
tech: ["prisma"]
---

## How it works

Process configuration can be supplied when the application starts.

## Follow the data

Deployment → process environment → connection

## Practical example

Read a database URL on the server. Validate that it exists before opening a connection.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
