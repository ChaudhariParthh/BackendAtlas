---
title: "Databases"
summary: "A database keeps records available across requests and process restarts."
section: "fundamentals"
topic: "Backend concepts"
tech: ["sqlite"]
---

## How it works

A database keeps records available across requests and process restarts.

## Follow the data

Write → transaction → durable record

## Practical example

Store note titles in a table with a primary key. Query one row by its key.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
