---
title: "APIs"
summary: "An API defines the requests a service accepts and the responses callers can rely on."
section: "fundamentals"
topic: "Backend concepts"
tech: ["express"]
---

## How it works

An API defines the requests a service accepts and the responses callers can rely on.

## Follow the data

Browser → HTTP handler → database

## Practical example

A browser requests GET /notes/7. The handler looks up record 7 and returns its title as JSON.

## Check your understanding

Identify which component owns the data in this example and what the caller should see if that component is unavailable.
