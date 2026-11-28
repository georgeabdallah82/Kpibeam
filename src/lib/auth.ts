import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/db/client";
import { createAuth, googleEnabled, type AuthEnv } from "./auth-config";

export function getAuthEnv(): AuthEnv {
  return getCloudflareContext().env as unknown as AuthEnv;
}

/** Better Auth instance for the current request (bindings are per-request on Workers). */
export function getAuth() {
  return createAuth(getAuthEnv(), getDb());
}

export const isGoogleEnabled = () => googleEnabled(getAuthEnv());

/** Current session or null. Cached for the duration of one request. */
export const getSession = cache(async () => getAuth().api.getSession({ headers: await headers() }));

/** Use in server components/layouts that require login. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Logged-in user plus their active workspace id. Redirects to /login when logged out. */
export async function requireWorkspace() {
  const session = await requireSession();
  const workspaceId = session.session.activeOrganizationId;
  if (!workspaceId) redirect("/login");
  return { session, user: session.user, workspaceId };
}
