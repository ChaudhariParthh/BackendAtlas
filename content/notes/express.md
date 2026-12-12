---
title: Express quick start
prerequisites: Node.js 24 and npm
example:
  versions: Express 5.3.0; Node.js 24.18.0
  status: tested
  checked: "2026-12-12"
  details: The server returned HTTP 200 with ok=true on /health.
---

In an empty project, install the pinned dependency and save the JavaScript as `server.cjs`. Start it with `node server.cjs`, then visit `http://127.0.0.1:3000/health` to see `{"ok":true}`.

```bash
npm install --save-exact express@5.3.0
```

```javascript
const express = require("express");
const app = express();
app.get("/health", (_request, response) => response.json({ ok: true }));
app.listen(3000, "127.0.0.1");
```

If port 3000 is occupied, stop the other local server or update both the bind port and the request URL.
