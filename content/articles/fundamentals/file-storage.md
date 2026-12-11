---
title: "File storage"
summary: "Store file bytes separately from the metadata your application searches."
section: "fundamentals"
topic: "Backend concepts"
tech: ["postgresql"]
---

## How it works

Store file bytes separately from the metadata your application searches.

## Follow the data

Upload → object key → metadata row

## Practical example

Save a private attachment under a generated key. Store its owner and key in the database.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
