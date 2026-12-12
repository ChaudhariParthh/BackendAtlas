import type { APIRoute } from "astro";
import { buildKnowledge } from "../assistant/knowledge";
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildKnowledge()), {
    headers: { "Content-Type": "application/json" },
  });
