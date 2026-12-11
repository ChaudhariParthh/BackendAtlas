---
title: "Message queues"
summary: "A queue holds work until a consumer is ready to handle it."
section: "fundamentals"
topic: "Backend concepts"
tech: ["fastify"]
---

## How it works

A queue holds work until a consumer is ready to handle it.

## Follow the data

Producer → queue → worker

## Practical example

A request enqueues an email. A worker sends it and records completion to handle duplicate deliveries.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
