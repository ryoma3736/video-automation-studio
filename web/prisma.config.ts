import path from "node:path";
import { defineConfig } from "prisma/config";

// Absolute SQLite path so `prisma migrate` (CLI) and the runtime client
// (lib/prisma.ts, via driver adapter) always resolve the same web/prisma/dev.db,
// regardless of CWD. Avoids the SQLite relative-path footgun.
const url = `file:${path.join(import.meta.dirname, "prisma", "dev.db")}`;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url,
  },
});
