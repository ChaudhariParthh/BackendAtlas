import devSearch from "./scripts/dev-search.mjs";
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import node from "@astrojs/node";
export default defineConfig({
  devToolbar: { enabled: false },
  site: process.env.SITE_URL || "http://localhost:4321",
  output: "static",
  adapter: node({ mode: "standalone" }),
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwind(), devSearch()] },
});
