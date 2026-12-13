import devSearch from "./scripts/dev-search.mjs";
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import node from "@astrojs/node";

const site = new URL(process.env.SITE_URL || "http://localhost:4321");

export default defineConfig({
  devToolbar: { enabled: false },
  site: site.href,
  security: {
    allowedDomains: [
      {
        protocol: site.protocol.slice(0, -1),
        hostname: site.hostname,
        port: site.port,
      },
    ],
  },
  output: "static",
  adapter: node({ mode: "standalone" }),
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwind(), devSearch()] },
});
