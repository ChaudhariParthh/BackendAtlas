<div align="center">

# B A C K E N D A T L A S

### Contributor Field Guide

**Understand the system. Improve the knowledge. Verify the result.**

[![Editorial standards](https://img.shields.io/badge/EDITORIAL-EVIDENCE_FIRST-795437?style=flat-square&labelColor=181818)](#04--evidence-and-review)
[![Quality gates](https://img.shields.io/badge/QUALITY-VERIFY_EVERY_CHANGE-795437?style=flat-square&labelColor=181818)](#07--quality-gates)

[Explore the Atlas](https://backendatlas-biib.onrender.com/) · [Project README](README.md) · [License](LICENSE)

[Contribute](#01--contribution-pathways) · [Setup](#02--getting-started) · [Content](#03--content-architecture) · [Evidence](#04--evidence-and-review) · [Submit](#08--pull-request-checklist)

</div>

---

## 01 / Contribution pathways

BackendAtlas helps developers understand everything beyond the frontend. Contributions should make backend knowledge more accurate, practical, accessible or easier to navigate.

| Pathway | What to improve |
| :--- | :--- |
| **Knowledge** | Technology profiles, sources, compatibility and technical explanations |
| **Implementation** | Reproducible guides, integration steps and verification examples |
| **Engineering** | Architecture, trade-offs, failure handling and production constraints |
| **Platform** | Bugs, accessibility, usability and maintainability |

```mermaid
flowchart LR
    A[Identify a gap] --> B[Define scope]
    B --> C[Research or implement]
    C --> D[Review evidence]
    D --> E[Run quality gates]
    E --> F[Submit focused PR]
    classDef atlas fill:#181818,stroke:#AB9274,color:#E6B888;
    class A,B,C,D,E,F atlas;
```

## 02 / Getting started

With repository access, clone the project and create a focused working branch.

```bash
git clone https://github.com/ChaudhariParthh/BackendAtlas.git
cd BackendAtlas
npm ci
git switch -c contribution/short-description
npm run dev
```

Use the repository's existing conventions. Keep credentials local and never commit API keys or private environment values. If AI functionality is needed, consult `.env.example` for configuration.

## 03 / Content architecture

| Content | Location |
| :--- | :--- |
| Technology facts | `content/technologies` |
| Companion profile notes | `content/notes` |
| Articles | `content/articles/<section>/<slug>.md` or `.mdx` |

Use stable lowercase IDs and existing category IDs. Match each article directory to its frontmatter section. Preserve existing references and avoid unnecessary identifier changes.

### Editorial framework

<details open>
<summary><strong>01 — Understand</strong> · Establish the context</summary>

Explain the problem, when to use the technology, and its main trade-offs. Identify the specific offering, deployment model, licensing, limits and sources.

</details>

<details>
<summary><strong>02 — Implement</strong> · Make the outcome reproducible</summary>

Give the guide a concrete outcome, prerequisites, relevant versions, reproducible steps and expected results. Link to existing setup guides where applicable.

</details>

<details>
<summary><strong>03 — Engineer</strong> · Explain the complete system</summary>

Explain component roles, data flow, integration order, failure checks and production limits. Cover access control, persistence, concurrency and operations where they affect the design.

</details>

## 04 / Evidence and review

A reviewed source is not the same as an executed example. Keep these distinctions explicit.

| Claim | Preferred primary evidence |
| :--- | :--- |
| Versions | Official release notes |
| Licensing | Upstream license text |
| Compatibility | Official integration or driver documentation |
| Hosted offerings | Provider pricing and terms |

Cite primary sources that support the exact claim. State relevant versions, adapters and deployment conditions.

| Status | Meaning |
| :--- | :--- |
| `verified` | Sources reviewed for the stated scope |
| `unverified` | Confirmation is missing |
| `outdated` | Evidence has been superseded |
| `Unknown` | Available evidence cannot establish a value |
| `tested` | Example actually executed within its recorded scope |

<details open>
<summary><strong>Execution evidence — required for tested examples</strong></summary>

- Include the `checked` date in `YYYY-MM-DD` format.
- Record the relevant environment and versions.
- Describe what ran and the actual result.
- Keep expected output alongside the steps.
- Identify partial coverage and deployment checks separately.
- Use disposable data.

Never mark an example `tested` merely because its code looks correct or an AI assistant predicts success.

</details>

<details>
<summary><strong>Keeping evidence current</strong></summary>

Recheck sources when releases, support, pricing or terms change. Rerun affected examples when steps or versions change. Update dates only after completing the corresponding review or execution.

</details>

## 05 / AI-assisted contributions

AI prompts should state the project context, permitted changes, behavior to preserve, checks to run and when to stop and report a blocker.

<details>
<summary><strong>Reusable contribution prompt structure</strong></summary>

```text
Context: Describe the project and relevant implementation.
Objective: State the specific contribution and expected outcome.
Scope: Identify permitted changes and behavior to preserve.
Evidence: Identify sources and assumptions requiring verification.
Checks: Specify the tests and observable results to verify.
Stop: Report blockers instead of inventing results or expanding scope.
```

Review AI-generated changes yourself. Do not submit fabricated citations, execution results or compatibility claims.

</details>

## 06 / Troubleshooting standards

Every troubleshooting entry should connect an observable symptom to a safe, verifiable recovery.

```mermaid
flowchart LR
    A[Observable symptom] --> B[Confirm cause]
    B --> C[Safe correction]
    C --> D[Verify recovery]
    classDef atlas fill:#181818,stroke:#AB9274,color:#E6B888;
    class A,B,C,D atlas;
```

Avoid speculative fixes and destructive commands without explaining their risks. State the relevant environment and limitations.

## 07 / Quality gates

Run all three checks before submitting a contribution:

```bash
npm run check
npm run build
npm run test:e2e
```

Report actual results. If a check cannot run or fails, describe the blocker and affected coverage rather than claiming success.

## 08 / Pull request checklist

Submit a focused pull request with sources and actual test results.

- [ ] The contribution has a clear purpose and limited scope.
- [ ] Existing IDs, categories and content conventions are preserved.
- [ ] Technical claims cite appropriate primary sources.
- [ ] Verification and execution statuses reflect actual evidence.
- [ ] Tested examples record environment, versions, date and results.
- [ ] Relevant integration limitations and failure checks are documented.
- [ ] No credentials or private data are included.
- [ ] Quality gate results and any blockers are reported.

<details>
<summary><strong>Suggested pull request description</strong></summary>

```markdown
## Summary
What changed and why?

## Scope
What content or behavior is affected?

## Evidence
Primary sources, versions and verification scope.

## Validation
Actual check, build and browser test results.

## Limitations
Untested behavior, unresolved questions or blockers.
```

</details>

---

<div align="center">

**BACKENDATLAS** · Everything beyond the frontend.

[Back to top](#b-a-c-k-e-n-d-a-t-l-a-s) · [Explore the Atlas](https://backendatlas-biib.onrender.com/)

</div>
