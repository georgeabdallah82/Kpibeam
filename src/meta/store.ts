import { and, eq, inArray, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { adAccounts, metaConnections } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import type { MetaEnv } from "./graph";
import type { MetaAdAccount } from "./oauth";

/** Create or refresh the workspace's connection for this Facebook user. Returns the connection id. */
export async function upsertConnection(
  db: Db,
  env: MetaEnv,
  input: { workspaceId: string; userId: string; fbUserId: string; fbName?: string; token: string; scopes?: string[]; expiresAt?: Date | null },
) {
  const { ciphertext, iv } = await encryptSecret(input.token, env.TOKEN_ENCRYPTION_KEY);
  const values = {
    fbName: input.fbName ?? null,
    tokenCiphertext: ciphertext,
    tokenIv: iv,
    scopes: input.scopes?.join(",") ?? null,
    expiresAt: input.expiresAt ?? null,
    status: "active",
    lastError: null,
    connectedByUserId: input.userId,
  };
  const [row] = await db
    .insert(metaConnections)
    .values({ id: crypto.randomUUID(), workspaceId: input.workspaceId, fbUserId: input.fbUserId, ...values })
    .onConflictDoUpdate({ target: [metaConnections.workspaceId, metaConnections.fbUserId], set: values })
    .returning({ id: metaConnections.id });
  return row.id;
}

/** Store the ad accounts this connection can see. New ones start disabled; the user picks which to track. */
export async function upsertAdAccounts(db: Db, workspaceId: string, connectionId: string, accounts: MetaAdAccount[]) {
  for (const a of accounts) {
    const values = {
      connectionId,
      name: a.name,
      currency: a.currency ?? null,
      timezoneName: a.timezone_name ?? null,
      accountStatus: a.account_status ?? null,
      businessId: a.business?.id ?? null,
      businessName: a.business?.name ?? null,
    };
    await db
      .insert(adAccounts)
      .values({ id: crypto.randomUUID(), workspaceId, metaAccountId: a.id, ...values })
      .onConflictDoUpdate({ target: [adAccounts.workspaceId, adAccounts.metaAccountId], set: values });
  }
}

/** Turn tracking on for `enabledIds` (internal ids) and off for the workspace's other accounts. */
export async function setEnabledAccounts(db: Db, workspaceId: string, enabledIds: string[]) {
  const ws = eq(adAccounts.workspaceId, workspaceId);
  if (enabledIds.length) {
    await db
      .update(adAccounts)
      .set({ enabled: true, syncState: "queued" })
      .where(and(ws, inArray(adAccounts.id, enabledIds), eq(adAccounts.enabled, false)));
    await db.update(adAccounts).set({ enabled: false }).where(and(ws, notInArray(adAccounts.id, enabledIds)));
  } else {
    await db.update(adAccounts).set({ enabled: false }).where(ws);
  }
}

export async function getConnectionToken(env: MetaEnv, conn: { tokenCiphertext: string; tokenIv: string }) {
  return decryptSecret(conn.tokenCiphertext, conn.tokenIv, env.TOKEN_ENCRYPTION_KEY);
}
