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
- `npm run build` renders the site to dist and generates Pagefind.
- `npm run preview` serves the built site locally.
- `npm run test` runs unit tests.
- `npx playwright install chromium` installs the test browser.
- `npm run test:e2e` runs browser checks against a local production preview after building.

## Content and deployment

Technology records and notes use matching filenames in content/technologies and content/notes. Taxonomy and library pages are generated from content/taxonomy and content/articles. Read CONTRIBUTING.md before submitting changes.

For a future Cloudflare Pages deployment use npm ci, npm run build and publish dist. Set SITE_URL to the public origin for canonicals and the sitemap and PUBLIC_REPO_URL to the project's GitHub URL. The local defaults use localhost and a GitHub repository search. CI tests changes without publishing.

The project license awaits maintainer selection. Self-hosted Fontsource packages include upstream font licenses. Brand vector outlines were traced from the supplied Concept 05 sheets.

