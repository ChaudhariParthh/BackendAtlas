---
title: Express quick start
---

Install a supported Node.js release. Run the example in an empty project and visit localhost:3000.

```bash
npm install express
node -e "const app=require('express')();app.get('/',(req,res)=>res.json({ok:true}));app.listen(3000,'127.0.0.1')"
```

### Configuration and troubleshooting

Check that the runtime and installed package match the version in the linked documentation. This example requires no environment variables. Keep deployment credentials in server-side configuration.
