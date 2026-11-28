import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { adAccounts } from "@/db/schema";

export async function trackedAccounts(workspaceId: string) {
  return getDb().query.adAccounts.findMany({
    where: and(eq(adAccounts.workspaceId, workspaceId), eq(adAccounts.enabled, true)),
    orderBy: [asc(adAccounts.name)],
  });
}

/** The account, only if it belongs to this workspace and is tracked. 404 otherwise. */
export async function accountOr404(workspaceId: string, accountId: string) {
  const a = await getDb().query.adAccounts.findFirst({
    where: and(eq(adAccounts.id, accountId), eq(adAccounts.workspaceId, workspaceId), eq(adAccounts.enabled, true)),
  });
  if (!a) notFound();
  return a;
}
