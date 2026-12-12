# BackendAtlas

Everything beyond the frontend. A static technology directory built with Astro, YAML content collections and Pagefind.

## Local development

Use Node.js 24 and npm. From the project root:

```sh
npm install
npm run check
npm run build
npm run dev
```

Open http://localhost:4321 or the address printed by Astro. Build once before searching in development. Rebuild to refresh the search index after editing content.

- `npm run check` checks TypeScript, content schemas and catalog integrity.
- `npm run build` prerenders the site into `dist/client`, generates Pagefind and builds the Ask AI server route.
- `npm run preview` serves the built site locally.
- `npm run test` runs unit tests.
- `npx playwright install chromium` installs the test browser.
- `npm run test:e2e` runs browser checks against a local production preview after building.

## Content and deployment

Technology records and notes use matching filenames in content/technologies and content/notes. Taxonomy and library pages are generated from content/taxonomy and content/articles. Read CONTRIBUTING.md before submitting changes.

For a future Cloudflare Pages deployment use npm ci, npm run build and publish `dist/client`. Set SITE_URL to the public origin for canonicals and the sitemap. The site links to the BackendAtlas GitHub repository by default. Set PUBLIC_REPO_URL to override that link for a fork. CI tests changes without publishing.

BackendAtlas is licensed under the [Apache License 2.0](LICENSE). Self-hosted Fontsource packages include upstream font licenses. Brand vector outlines were traced from the supplied Concept 05 sheets.

## Ask AI

For local development, copy `.env.example` to `.env` if needed and fill in the private provider settings. Set `AI_ASSISTANT_ENABLED=true` to enable the launcher. `npm run dev` loads this file server-side. The OpenAI-compatible provider must be reachable from the Astro server. Web Research requires a separate search integration.

To serve the prerendered site with Ask AI, start the Node server from the project root with `node --env-file-if-exists=.env dist/server/entry.mjs`. Static hosting can publish `dist/client`. Ask AI requires the server route at the same origin. The Node process enforces per-IP and concurrent request limits. Set `AI_REQUESTS_PER_MINUTE` and `AI_MAX_CONCURRENT` in the runtime environment to adjust them.
