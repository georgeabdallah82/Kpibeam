// Used only by `npx auth generate` to (re)produce src/db/schema/auth.ts. Not part of the app bundle.
import { drizzle } from "drizzle-orm/d1";
import { createAuth } from "./src/lib/auth-config";
import * as schema from "./src/db/schema";

export const auth = createAuth({ APP_URL: "http://localhost:3000" }, drizzle({} as D1Database, { schema }));
