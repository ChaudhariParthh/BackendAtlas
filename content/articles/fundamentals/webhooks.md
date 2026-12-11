---
title: "Webhooks"
summary: "A webhook sends an HTTP request when an event occurs."
section: "fundamentals"
topic: "Backend concepts"
tech: ["express"]
---

## How it works

A webhook sends an HTTP request when an event occurs.

## Follow the data

Provider → signed event → handler

## Practical example

A payment provider reports a settled payment. Verify its signature and deduplicate its event ID before updating the order.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
