---
title: Drizzle quick start
prerequisites: Node.js 24 and npm
example:
  versions: Drizzle ORM 0.45.4; better-sqlite3 12.11.1; Node.js 24.18.0
  status: tested
  checked: "2026-12-12"
  details: The SQLite example inserted one row and read back Atlas.
---

In an empty project, install Drizzle, save the example as `notes.mjs`, and run `node notes.mjs`. The example prints `Atlas` and discards the in-memory database when it exits.

```bash
npm install --save-exact drizzle-orm@0.45.4 better-sqlite3@12.11.1
```

```javascript
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

const notes = sqliteTable("notes", { title: text("title").notNull() });
const client = new Database(":memory:");
const db = drizzle(client);

try {
  client.exec("CREATE TABLE notes (title TEXT NOT NULL)");
  db.insert(notes).values({ title: "Atlas" }).run();
  console.log(db.select().from(notes).get().title);
} finally {
  client.close();
}
```

The table mapping does not create the SQL table by itself. Use migrations for a persistent application database.
