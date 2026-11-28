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

export async function saveAccountSelection(formData: FormData) {
  const { workspaceId } = await requireWorkspace();
  const ids = formData.getAll("account").map(String);
  await setEnabledAccounts(getDb(), workspaceId, ids);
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
