---
title: "Backend security"
summary: "Validate input, restrict permissions and keep private data within its intended boundary."
section: "fundamentals"
topic: "Backend concepts"
tech: ["postgresql"]
---

## How it works

Validate input, restrict permissions and keep private data within its intended boundary.

## Follow the data

Request → validation → limited database role

## Practical example

Give a reporting job read-only access to the tables it needs.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
