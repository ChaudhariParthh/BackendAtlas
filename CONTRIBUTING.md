# Contributing to BackendAtlas

Use stable lowercase IDs and existing category IDs. Keep technology facts in `content/technologies` and companion profile notes in `content/notes`. Place articles at `content/articles/<section>/<slug>.md` or `.mdx` and match the directory to the frontmatter section.

## Editorial levels

- **Understand.** Explain the problem, when to use the technology, and the main trade-offs. Identify the specific offering, deployment model, licensing, limits, and sources.
- **Implement.** Give the guide a concrete outcome, prerequisites, relevant versions, reproducible steps, and expected results. Link to existing setup guides where they apply.
- **Engineer.** Explain component roles, data flow, integration order, failure checks, and production limits. Cover access control, persistence, concurrency, and operations where they affect the design.

## Evidence and review

- Cite primary sources that support the exact claim. Use official release notes for versions, upstream license text for licensing, official integration or driver docs for compatibility, and provider pricing and terms for hosted offerings. State the relevant versions, adapters, or deployment conditions.
- Mark claims `verified` after reviewing sources for the stated scope, `unverified` when confirmation is missing, and `outdated` when evidence has been superseded. Use `Unknown` where the available evidence cannot establish a value.
- Mark examples `tested` only after execution and include the `checked` date in `YYYY-MM-DD` format. Record the relevant environment and versions, what ran, and the actual result. Keep expected output alongside the steps. Identify partial coverage and deployment checks separately. Use disposable data.
- Recheck sources when releases, support, pricing, or terms change. Rerun affected examples when steps or versions change. Update dates only after completing the corresponding review or execution.

## Practical content

- **AI prompts** should state the project context, permitted changes, behavior to preserve, checks to run, and when to stop and report a blocker.
- **Troubleshooting** should name an observable symptom, show how to confirm the cause, give a safe correction, and explain how to verify recovery.

Run `npm run check`, `npm run build`, and `npm run test:e2e`. Submit a focused pull request with sources and actual test results.

