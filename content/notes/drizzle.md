---
title: Drizzle quick start
---

Install drizzle-orm in a TypeScript project. Save the table definition in the schema module used by your SQLite driver.

```typescript
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey(),
  title: text("title").notNull(),
});
```

### Configuration and troubleshooting

Check that the runtime and installed package match the version in the linked documentation. This example requires no environment variables. Keep deployment credentials in server-side configuration.
