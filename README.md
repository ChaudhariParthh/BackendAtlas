<div align="center">

<sub>BACKENDATLAS / DEVELOPER FIELD MANUAL</sub>

# Everything beyond<br>the frontend.

**Know what to build. Know how to connect it. Know how to verify it.**

Backend engineering, mapped for developers and AI-assisted builders.

[![Open the Atlas](https://img.shields.io/badge/OPEN_THE_ATLAS-E6B888?style=for-the-badge&logo=astro&logoColor=181818)](https://backendatlas-biib.onrender.com/) [![Build a roadmap](https://img.shields.io/badge/BUILD_A_ROADMAP-181818?style=for-the-badge&logoColor=E6B888)](https://backendatlas-biib.onrender.com/roadmap/)

[Field index](#field-index) &nbsp; / &nbsp; [Roadmaps](#02--plan) &nbsp; / &nbsp; [Intelligence](#03--ask) &nbsp; / &nbsp; [Architecture](#04--under-the-surface) &nbsp; / &nbsp; [Setup](#06--local-development)

</div>

---

## Field index

> A working interface is only the beginning. BackendAtlas maps the systems behind it: data, identity, APIs, infrastructure and the decisions that connect them.

<table>
<tr><td width="33%" valign="top"><sub>01 / DISCOVER</sub><h3>Find your bearings</h3><p>Understand technologies, trade-offs and integration boundaries.</p><a href="https://backendatlas-biib.onrender.com/explore/">Explore technologies ↗</a></td><td width="33%" valign="top"><sub>02 / PLAN</sub><h3>Map your backend</h3><p>Turn project requirements into a structured implementation path.</p><a href="https://backendatlas-biib.onrender.com/roadmap/">Create a roadmap ↗</a></td><td width="33%" valign="top"><sub>03 / ASK</sub><h3>Work with context</h3><p>Ask questions grounded in the Atlas knowledge base.</p><a href="https://backendatlas-biib.onrender.com/">Open Ask AI ↗</a></td></tr>
</table>

## 01 / Discover

Choose your entry point. Each destination is a different way to navigate the same structured knowledge base.

| Destination | Use it when you need to… |
|---|---|
| [**Explore**](https://backendatlas-biib.onrender.com/explore/) | Understand a technology and its integration requirements. |
| [**Categories**](https://backendatlas-biib.onrender.com/categories/) | Find the right class of backend service. |
| [**Compare**](https://backendatlas-biib.onrender.com/compare/) | Evaluate alternatives and trade-offs. |
| [**Guides**](https://backendatlas-biib.onrender.com/guides/) | Follow focused implementation walkthroughs. |
| [**Stacks**](https://backendatlas-biib.onrender.com/stacks/) | Understand architecture patterns for your application. |
| [**Fundamentals**](https://backendatlas-biib.onrender.com/fundamentals/) | Learn the concepts behind the tools. |

<details>
<summary><b>Open the knowledge map</b></summary>

```mermaid
mindmap
  root((BackendAtlas))
    Application
      Frameworks
      APIs
      Identity
    Data
      SQL and NoSQL
      ORM and storage
      Search and caching
    Infrastructure
      Hosting
      Queues and jobs
      Observability
    Integrations
      Payments
      Messaging
      AI services
```

The map represents the scope of the taxonomy, not a claim that every domain already has complete implementation guides.

</details>

<details>
<summary><b>Explore the interface and design system</b></summary>

Atlas Carbon pairs industrial editorial typography with sandstone accents, Day / Night / System themes, a materialization animation, Pagefind search and Atlas Spotlight guided tours. The interface is designed to keep the knowledge, rather than decoration, in focus.

</details>

## 02 / Plan

### From project requirements to a backend blueprint

```mermaid
flowchart LR
    A[01 Project] --> B[02 Tool] --> C[03 Stack] --> D[04 Capabilities] --> E[05 Roadmap]
    classDef accent fill:#795437,color:#fff,stroke:#AB9274
    class E accent
```

The roadmap builder accounts for existing technologies and services, rather than assuming every project starts from scratch. The selected building tool shapes the handoff prompts, not the architecture itself.

<table>
<tr><td width="50%"><b>Implementation roadmap</b><br>Ordered steps, dependencies and decisions.</td><td width="50%"><b>AI handoff prompts</b><br>Contextual instructions for your coding assistant.</td></tr>
<tr><td><b>Verification</b><br>Checks to establish whether integrations work.</td><td><b>Resources</b><br>Relevant Atlas material and supporting references.</td></tr>
</table>

<details>
<summary><b>Walk through an example: a small notes application</b></summary>

For a single-host notes application, start by identifying the existing frontend, API requirements and persistence needs. A Flask and SQLite stack is one possible approach when its runtime and deployment constraints fit. Verify a disposable database write, read and restart before connecting real data. Multi-host deployments require a different persistence decision.

This is an illustrative path, not a generated roadmap or a universal recommendation.

</details>

<details>
<summary><b>What happens when AI enrichment is unavailable?</b></summary>

The deterministic roadmap remains usable. AI enrichment is optional and adds contextual guidance rather than replacing the underlying implementation plan.

</details>

[Build your own roadmap →](https://backendatlas-biib.onrender.com/roadmap/)

## 03 / Ask

### Intelligence grounded in the Atlas

Ask AI provides two separate conversation workspaces. Atlas Knowledge uses retrieved site content and references; Web Research offers general AI assistance, with live general web search currently unavailable.

```mermaid
sequenceDiagram
    actor Builder
    participant Atlas as Ask AI
    participant Index as Knowledge index
    participant Router as OpenRouter
    Builder->>Atlas: Question and context
    opt Atlas Knowledge mode
        Atlas->>Index: Retrieve relevant evidence
        Index-->>Atlas: Sources and excerpts
    end
    Atlas->>Router: Bounded model request
    Router-->>Atlas: Response stream
    Atlas-->>Builder: Answer and available references
```

<details>
<summary><b>What the assistant can and cannot do</b></summary>

It can explain backend concepts, help interpret technology choices and provide contextual implementation guidance. It does not inspect your private application, execute its integrations, or certify production readiness. Verify generated guidance against documentation and actual behavior. AI availability depends on the configured provider and its limits.

</details>

## 04 / Under the surface

```mermaid
flowchart TD
    C[Versioned content collections] --> B[Astro build]
    B --> P[Static pages and Pagefind]
    B --> K[Knowledge index]
    U[Browser] --> R[Render Node service]
    R --> P
    R --> A[Ask AI endpoint]
    R --> M[Roadmap enrichment endpoint]
    K --> A
    K --> M
    A --> O[OpenRouter]
    M --> O
```

<div align="center">

![Astro](https://img.shields.io/badge/Astro-181818?style=flat-square&logo=astro&logoColor=E6B888) ![TypeScript](https://img.shields.io/badge/TypeScript-181818?style=flat-square&logo=typescript&logoColor=E6B888) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-181818?style=flat-square&logo=tailwindcss&logoColor=E6B888) ![Node](https://img.shields.io/badge/Node.js-181818?style=flat-square&logo=nodedotjs&logoColor=E6B888) ![Vitest](https://img.shields.io/badge/Vitest-181818?style=flat-square&logo=vitest&logoColor=E6B888)

</div>

<details>
<summary><b>Inspect the implementation layers</b></summary>

| Layer | Implementation |
|---|---|
| Content | Astro collections, Markdown, MDX, YAML and Zod validation |
| Discovery | Pagefind and structured cross-links |
| Application | Astro, TypeScript and Tailwind CSS |
| Runtime | Astro Node adapter on Render |
| Intelligence | Server-side OpenRouter integration |
| Quality | Vitest and Playwright |

</details>

<details>
<summary><b>Open the source directory map</b></summary>

| Location | Responsibility |
|---|---|
| [`src/pages/`](src/pages/) | Routes and application pages |
| [`src/assistant/`](src/assistant/) | Knowledge retrieval and provider integration |
| [`src/pages/api/ask.ts`](src/pages/api/ask.ts) | Ask AI endpoint |
| [`src/pages/api/roadmap.ts`](src/pages/api/roadmap.ts) | Roadmap enrichment endpoint |
| [`tests/unit/`](tests/unit/) | Unit tests |
| [`public/`](public/) | Public assets |

</details>

## 05 / The standard

| Principle | What it means |
|---|---|
| Knowledge before automation | Explain the system before generating instructions. |
| Evidence before certainty | Distinguish documentation from execution-tested behavior. |
| Context before recommendations | Account for existing services and deployment constraints. |
| Verification before completion | Test actual behavior rather than assume success. |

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

<sub>BACKENDATLAS / END OF FIELD MANUAL</sub>

**Everything beyond the frontend.**

[Return to the field index](#field-index) · [Visit the live Atlas](https://backendatlas-biib.onrender.com/)

</div>
