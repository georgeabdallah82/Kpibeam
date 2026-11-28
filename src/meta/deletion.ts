import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { metaConnections } from "@/db/schema";
import { getMetaEnv } from "./env";
import { parseSignedRequest } from "./oauth";

/** Handles Meta's deauthorize / data-deletion POSTs: verify signature, delete that FB user's connections (cascade). */
export async function handleMetaDeletion(req: Request) {
  const form = await req.formData().catch(() => null);
  const signed = form?.get("signed_request");
  if (typeof signed !== "string") return null;
  const env = getMetaEnv();
  const payload = await parseSignedRequest(signed, env.META_APP_SECRET);
  if (!payload?.user_id) return null;
  await getDb().delete(metaConnections).where(eq(metaConnections.fbUserId, payload.user_id));
  return { fbUserId: payload.user_id, appUrl: env.APP_URL };
}
