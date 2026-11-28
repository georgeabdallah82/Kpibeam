import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";
import { organization, user } from "./auth";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
    .$onUpdate(() => new Date())
    .notNull(),
};

/** One Facebook user's authorization inside a workspace. Token is AES-GCM encrypted. */
export const metaConnections = sqliteTable(
  "meta_connections",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    connectedByUserId: text("connected_by_user_id").references(() => user.id, { onDelete: "set null" }),
    fbUserId: text("fb_user_id").notNull(),
    fbName: text("fb_name"),
    tokenCiphertext: text("token_ciphertext").notNull(),
    tokenIv: text("token_iv").notNull(),
    scopes: text("scopes"),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    // active | expired | revoked | error
    status: text("status").notNull().default("active"),
    lastError: text("last_error"),
    ...timestamps,
  },
  (t) => [uniqueIndex("meta_connections_ws_fbuser_uq").on(t.workspaceId, t.fbUserId)],
);

/** A Meta ad account visible to a connection. `enabled` = the user chose to track it. */
export const adAccounts = sqliteTable(
  "ad_accounts",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    connectionId: text("connection_id")
      .notNull()
      .references(() => metaConnections.id, { onDelete: "cascade" }),
    metaAccountId: text("meta_account_id").notNull(), // "act_123..."
    name: text("name").notNull(),
    currency: text("currency"),
    timezoneName: text("timezone_name"),
    accountStatus: integer("account_status"),
    businessId: text("business_id"),
    businessName: text("business_name"),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
    // idle | queued | syncing | error
    syncState: text("sync_state").notNull().default("idle"),
    backfillDoneAt: integer("backfill_done_at", { mode: "timestamp_ms" }),
    lastSyncedAt: integer("last_synced_at", { mode: "timestamp_ms" }),
    lastError: text("last_error"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("ad_accounts_ws_meta_uq").on(t.workspaceId, t.metaAccountId),
    index("ad_accounts_connection_idx").on(t.connectionId),
  ],
);


export const metaConnectionsRelations = relations(metaConnections, ({ many }) => ({
  adAccounts: many(adAccounts),
}));

export const adAccountsRelations = relations(adAccounts, ({ one }) => ({
  connection: one(metaConnections, { fields: [adAccounts.connectionId], references: [metaConnections.id] }),
}));
