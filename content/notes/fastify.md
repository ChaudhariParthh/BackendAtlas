---
title: Fastify quick start
---

Install Node.js. Run the server locally, then request the root route.

```bash
npm install fastify
node -e "const app=require('fastify')();app.get('/',async()=>({ok:true}));app.listen({port:3000})"
```

### Configuration and troubleshooting

Check that the runtime and installed package match the version in the linked documentation. This example requires no environment variables. Keep deployment credentials in server-side configuration.
