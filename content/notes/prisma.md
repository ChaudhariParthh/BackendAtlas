---
title: Prisma quick start
prerequisites: Node.js 24 and npm; SQLite adapter; an empty project
example:
  versions: Prisma CLI, client and SQLite adapter 7.10.1; Node.js 24.18.0
  status: tested
  checked: "2026-12-12"
  details: Generated the Prisma 7 client and ran the disposable SQLite setup, upsert and read; the query printed Atlas.
---

Install matching Prisma ORM 7 packages in an empty project. Save the schema as `prisma/schema.prisma` and the configuration as `prisma7.config.ts`.

```bash
npm init -y
npm pkg set type=module
npm install --save-exact @prisma/client@7.10.1 @prisma/adapter-better-sqlite3@7.10.1
npm install --save-dev --save-exact prisma@7.10.1
```

```prisma
generator client {
  provider = "prisma-client"
  output = "../generated/prisma"
  importFileExtension = "ts"
}

datasource db {
  provider = "sqlite"
}

model Note {
  id Int @id
  title String
}
```

```typescript
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: "file:./prisma-notes.db" },
});
```

Generate the client. The example creates its table directly in a disposable database.

```bash
npx prisma generate
```

Save the program as `notes.ts`, run `node notes.ts` from the project root, and expect `Atlas`.

```typescript
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client.ts";

const adapter = new PrismaBetterSqlite3({ url: "file:./prisma-notes.db" });
const db = new PrismaClient({ adapter });

try {
  await db.$executeRaw`CREATE TABLE IF NOT EXISTS "Note" ("id" INTEGER NOT NULL PRIMARY KEY, "title" TEXT NOT NULL)`;
  await db.note.upsert({
    where: { id: 1 },
    create: { id: 1, title: "Atlas" },
    update: { title: "Atlas" },
  });
  const row = await db.note.findUniqueOrThrow({ where: { id: 1 } });
  console.log(row.title);
} finally {
  await db.$disconnect();
}
```

If the client import fails, run generation from the project root. Use tracked migrations in a shared deployment; the static CREATE statement is only for this local example.
