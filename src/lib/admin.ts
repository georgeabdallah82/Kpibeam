import "server-only";
import { notFound } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireSession } from "./auth";

/** ADMIN_EMAILS: comma-separated, set as a Cloudflare secret (kept out of the repo). */
export function isAdminEmail(email?: string | null) {
  if (!email) return false;
  const raw = (getCloudflareContext().env as unknown as { ADMIN_EMAILS?: string }).ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/** 404 for everyone else, so the page's existence isn't revealed. */
export async function requireAdmin() {
  const session = await requireSession();
  if (!isAdminEmail(session.user.email)) notFound();
  return session;
}
