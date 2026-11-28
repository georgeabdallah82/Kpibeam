import { defineConfig } from "drizzle-kit";

// Generates SQL migrations into ./migrations; they are applied with
//   npx wrangler d1 migrations apply kpibeam-db --local|--remote
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema/index.ts",
  out: "./migrations",
});
