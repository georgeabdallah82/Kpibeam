"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { metaConnections } from "@/db/schema";
import { requireWorkspace } from "@/lib/auth";
import { getMetaEnv } from "@/meta/env";
import { revokePermissions } from "@/meta/oauth";
import { getConnectionToken, setEnabledAccounts } from "@/meta/store";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { planBackfillsFor, type SyncEnv } from "@/sync/plan";

export async function saveAccountSelection(formData: FormData) {
  const { workspaceId } = await requireWorkspace();
  const ids = formData.getAll("account").map(String);
  await setEnabledAccounts(getDb(), workspaceId, ids);
  // Start the 90-day backfill right away instead of waiting for the hourly cron.
  try {
    await planBackfillsFor(getCloudflareContext().env as unknown as SyncEnv, ids);
  } catch (e) {
    console.error("could not queue backfill (cron will retry)", e);
  }
  revalidatePath("/", "layout");
  redirect(ids.length ? "/dashboard" : "/settings/accounts");
}

export async function disconnectMeta(formData: FormData) {
  const { workspaceId } = await requireWorkspace();
  const id = String(formData.get("connectionId"));
  const db = getDb();
  const conn = await db.query.metaConnections.findFirst({
    where: and(eq(metaConnections.id, id), eq(metaConnections.workspaceId, workspaceId)),
  });
  if (!conn) return;
  const env = getMetaEnv();
  try {
    await revokePermissions(env, await getConnectionToken(env, conn));
  } catch {
    /* token may already be invalid — still delete locally */
  }
  // Cascades to ad_accounts (and, later, their synced data).
  await db.delete(metaConnections).where(eq(metaConnections.id, id));
  revalidatePath("/", "layout");
}

const CURRENCIES = ["USD", "EUR", "GBP", "AED", "SAR", "LBP", "EGP", "QAR", "KWD", "TRY", "CAD", "AUD"];

export async function saveProfile(formData: FormData) {
  const { user, workspaceId } = await requireWorkspace();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const workspaceName = String(formData.get("workspace") ?? "").trim().slice(0, 80);
  const currency = String(formData.get("currency") ?? "");
  const timezone = String(formData.get("timezone") ?? "");
  const validTz = Intl.supportedValuesOf("timeZone").includes(timezone);
  const db = getDb();
  const { organization, user: userTable } = await import("@/db/schema");
  if (name) await db.update(userTable).set({ name, ...(validTz ? { timezone } : {}) }).where(eq(userTable.id, user.id));
  await db
    .update(organization)
    .set({
      ...(workspaceName ? { name: workspaceName } : {}),
      ...(CURRENCIES.includes(currency) ? { currency } : {}),
      ...(validTz ? { timezone } : {}),
    })
    .where(eq(organization.id, workspaceId));
  revalidatePath("/", "layout");
  redirect("/settings/profile?saved=1");
}

export async function setTheme(formData: FormData) {
  const { cookies } = await import("next/headers");
  const value = String(formData.get("theme"));
  if (!["dark", "light", "system"].includes(value)) return;
  (await cookies()).set("kb_theme", value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
