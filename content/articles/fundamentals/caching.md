---
title: "Caching"
summary: "A cache reuses a computed value until a freshness rule calls for another read."
section: "fundamentals"
topic: "Backend concepts"
tech: ["postgresql"]
---

## How it works

A cache reuses a computed value until a freshness rule calls for another read.

## Follow the data

Request → cached result or fresh query

## Practical example

Cache the public category listing. Invalidate it when a category changes.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
