---
title: Fastify quick start
prerequisites: Node.js 24 and npm
example:
  versions: Fastify 5.12.9; Node.js 24.18.0
  status: tested
  checked: "2026-12-12"
  details: The server returned HTTP 200 with ok=true on /health.
---

In an empty project, install the pinned dependency, save the route as `server.cjs`, and run `node server.cjs`. Request `http://127.0.0.1:3000/health` and expect `{"ok":true}`.

```bash
npm install --save-exact fastify@5.12.9
```

```javascript
const app = require("fastify")();
app.get("/health", async () => ({ ok: true }));
app.listen({ port: 3000, host: "127.0.0.1" }).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

If it cannot bind, confirm Node meets the Fastify 5 minimum and that another process is not listening on port 3000.
