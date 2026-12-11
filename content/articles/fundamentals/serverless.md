---
title: "Serverless functions"
summary: "A provider runs a handler in response to an event and manages the execution environment."
section: "fundamentals"
topic: "Backend concepts"
tech: ["postgresql"]
---

## How it works

A provider runs a handler in response to an event and manages the execution environment.

## Follow the data

Event → function → durable store

## Practical example

Keep order data in durable storage so a later invocation can retrieve it.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
