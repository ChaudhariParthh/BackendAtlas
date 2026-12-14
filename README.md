<div align="center">

# B A C K E N D A T L A S

### Everything beyond the frontend.

**A field guide to backend engineering for the AI-assisted builder.**

[![Explore BackendAtlas](https://img.shields.io/badge/EXPLORE-BACKENDATLAS-795437?style=for-the-badge)](https://backendatlas-biib.onrender.com/)

![Astro](https://img.shields.io/badge/Astro-181818?style=flat-square&logo=astro&logoColor=E6B888)
![TypeScript](https://img.shields.io/badge/TypeScript-181818?style=flat-square&logo=typescript&logoColor=E6B888)
![Node.js](https://img.shields.io/badge/Node.js-181818?style=flat-square&logo=nodedotjs&logoColor=E6B888)
![License](https://img.shields.io/badge/License-Apache%202.0-795437?style=flat-square)

[Overview](#01--overview) · [Explore](#02--explore-the-atlas) · [Roadmaps](#03--your-backend-roadmap) · [Intelligence](#04--atlas-intelligence) · [Architecture](#05--architecture) · [Setup](#06--local-development) · [Contribute](#08--contributing)

</div>

---

## 01 / Overview

Building a frontend has never been more accessible. Understanding what happens behind it is another challenge entirely.

BackendAtlas is a free backend knowledge platform for developers and AI-assisted builders who want to understand what to use, why to use it, how to connect it, and how to verify that it works.

It combines structured technical knowledge, practical implementation guidance, personalized roadmaps and context-aware AI assistance in one place.

> From a working interface to a working system — understand every layer in between.

| Understand | Implement | Verify |
| :--- | :--- | :--- |
| Discover technologies and their trade-offs. | Connect services with practical guidance and AI handoff prompts. | Check behavior, integration boundaries and deployment readiness. |

## 02 / Explore the Atlas

Choose a destination to begin exploring.

| Destination | What you will find |
| :--- | :--- |
| [Explore technologies ↗](https://backendatlas-biib.onrender.com/explore/) | Technology profiles, use cases and integration guidance. |
| [Categories ↗](https://backendatlas-biib.onrender.com/categories/) | A structured map of backend engineering domains. |
| [Compare ↗](https://backendatlas-biib.onrender.com/compare/) | Technology trade-offs and compatibility context. |
| [Guides ↗](https://backendatlas-biib.onrender.com/guides/) | Practical, focused implementation walkthroughs. |
| [Stacks ↗](https://backendatlas-biib.onrender.com/stacks/) | Architecture patterns for different application needs. |
| [Fundamentals ↗](https://backendatlas-biib.onrender.com/fundamentals/) | Core concepts behind reliable backend systems. |
| [Roadmap builder ↗](https://backendatlas-biib.onrender.com/roadmap/) | A personalized path from requirements to implementation. |

<details>
<summary><b>Explore the knowledge domains</b></summary>

BackendAtlas organizes backend engineering into domains including frameworks, databases, authentication, APIs, storage, payments, messaging, caching, deployment, security, observability and AI infrastructure.

The taxonomy is broader than the current collection of detailed technology profiles. Coverage grows incrementally as new material is reviewed.

</details>

<details>
<summary><b>Discover the interface</b></summary>

- Atlas Carbon visual identity with Day, Night and System themes.
- Animated Atlas Materialization hero.
- Pagefind-powered search and keyboard navigation.
- Atlas Spotlight guided tours: Essential and Extended.
- Responsive technology profiles and contextual cross-links.

</details>

## 03 / Your backend roadmap

Not every application needs the same backend. The roadmap builder turns project requirements into an actionable implementation plan.

```mermaid
flowchart LR
    A[Project type] --> B[Building tool]
    B --> C[Existing stack]
    C --> D[Required capabilities]
    D --> E[Personalized roadmap]
```

<details open>
<summary><b>What your roadmap contains</b></summary>

| Workspace | Purpose |
| :--- | :--- |
| Roadmap | Ordered implementation steps and prerequisites. |
| AI Handoff Prompts | Contextual instructions for your coding assistant. |
| Verification | Checks to help validate implementation. |
| Resources | Relevant Atlas knowledge and supporting references. |

Optional AI enrichment adds project-specific guidance. The deterministic roadmap remains available without AI inference.

</details>

<details>
<summary><b>Supported project and workflow choices</b></summary>

Plan web applications, SaaS products, e-commerce, AI applications, mobile backends, internal tools, community platforms, data applications and custom projects.

Choose an AI-assisted workflow or manual development. The selected tool influences handoff prompts, not the underlying architecture requirements.

</details>

[**Create your backend roadmap →**](https://backendatlas-biib.onrender.com/roadmap/)

## 04 / Atlas Intelligence

Ask AI is an integrated assistant designed to make backend knowledge easier to navigate and apply.

| Atlas Knowledge | Web Research workspace |
| :--- | :--- |
| Retrieves relevant Atlas content and supporting references. | Provides general AI assistance. |
| Uses conversational context to refine retrieval. | Live general web search is not currently enabled. |
| Prioritizes the platform's curated knowledge. | Keeps its conversation separate from Atlas Knowledge. |

<details>
<summary><b>How an AI request works</b></summary>

```mermaid
sequenceDiagram
    participant U as Visitor
    participant A as Ask AI
    participant K as Atlas Knowledge
    participant O as OpenRouter
    U->>A: Ask a backend question
    A->>K: Retrieve relevant evidence
    K-->>A: Context and references
    A->>O: Server-side model request
    O-->>A: Generated response
    A-->>U: Stream answer and references
```

The API key remains server-side. The configured free-model route is `openrouter/free`. AI availability depends on server configuration and upstream provider availability.

</details>

<details>
<summary><b>AI boundaries and verification</b></summary>

AI responses are guidance, not proof that an implementation is correct or secure. Review references, test changes in your environment and verify deployment assumptions. Atlas distinguishes documented guidance from execution-tested examples.

</details>

## 05 / Architecture

BackendAtlas uses a static-first content architecture with server-side endpoints for AI features.

```mermaid
flowchart TD
    U[Browser] --> R[Astro application on Render]
    R --> P[Pre-rendered pages and assets]
    P --> S[Pagefind search]
    R --> A[Ask AI API]
    R --> M[Roadmap enrichment API]
    C[Astro content collections] --> P
    C --> K[Generated knowledge index]
    K --> A
    K --> M
    A --> O[OpenRouter]
    M --> O
```

<details>
<summary><b>Technology stack</b></summary>

| Layer | Technology |
| :--- | :--- |
| Application | Astro, TypeScript |
| Styling | Tailwind CSS |
| Knowledge | Astro content collections, Markdown, MDX, YAML |
| Validation | Zod-backed content schemas |
| Search | Pagefind |
| Server | Astro Node adapter |
| AI | OpenRouter |
| Testing | Vitest, Playwright |
| Hosting | Render Web Service |
| Version control | GitHub |

</details>

<details>
<summary><b>Key implementation locations</b></summary>

| Path | Responsibility |
| :--- | :--- |
| `src/pages/` | Application routes and pages |
| `src/pages/api/ask.ts` | Ask AI endpoint |
| `src/pages/api/roadmap.ts` | AI roadmap endpoint |
| `src/assistant/` | Knowledge retrieval and AI provider integration |
| `tests/unit/` | Unit tests |
| `public/` | Public assets |
| `astro.config.mjs` | Astro configuration |
| `package.json` | Dependencies and project commands |

</details>

## 06 / Local development

Use a Node.js version compatible with the repository's dependencies and lockfile.

```bash
git clone https://github.com/ChaudhariParthh/BackendAtlas.git
cd BackendAtlas
npm ci
npm run dev
```

Open [localhost:4321](http://localhost:4321). Repository access is required if the repository is private.

<details>
<summary><b>Enable local AI assistance</b></summary>

Create a local `.env` file using the repository's environment example as a reference.

```dotenv
AI_ASSISTANT_ENABLED=true
OPENROUTER_API_KEY=your_key_here
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=openrouter/free
AI_REQUESTS_PER_MINUTE=6
AI_MAX_CONCURRENT=2
```

Never commit actual credentials. Restart the development server after changing environment variables.

</details>

<details>
<summary><b>Build and verify</b></summary>

```bash
npm run check
npm run build
npm run test:e2e
```

The production build generates the static content, server bundle and Pagefind search index. Browser tests may require Playwright browser installation according to the repository setup.

</details>

## 07 / Deployment

The live application runs as a Render **Web Service**, allowing both static content and Node.js API routes to work together.

<details>
<summary><b>Render configuration</b></summary>

| Setting | Value |
| :--- | :--- |
| Branch | `main` |
| Runtime | Node |
| Build | `npm ci && SITE_URL="$RENDER_EXTERNAL_URL" npm run build` |
| Start | `node dist/server/entry.mjs` |
| Host environment variable | `HOST=0.0.0.0` |

Configure AI environment variables in the hosting dashboard, not in the repository. Render supplies the service port. With auto-deploy enabled, pushes to the deployment branch trigger new deployments.

The free hosting instance may sleep during inactivity. AI requests are subject to provider limits.

</details>

## 08 / Contributing

BackendAtlas is built around practical, evidence-backed knowledge. Contributions should improve clarity, accuracy, implementation guidance or accessibility.

- Prefer official documentation and clearly scoped technical claims.
- Distinguish documented compatibility from execution-tested behavior.
- Explain prerequisites, integration boundaries and verification steps.
- Keep changes focused and consistent with the existing visual identity.
- Run relevant checks before submitting changes.

See [CONTRIBUTING.md](CONTRIBUTING.md) for repository-specific guidance.

## 09 / License

BackendAtlas is licensed under the [Apache License 2.0](LICENSE). Third-party assets and referenced technologies may have their own licenses.

---

<div align="center">

**B A C K E N D A T L A S**

Understand the system. Build with intention. Verify the result.

[Explore the Atlas](https://backendatlas-biib.onrender.com/) · [Back to top](#b-a-c-k-e-n-d-a-t-l-a-s)

</div>
