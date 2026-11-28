CREATE TABLE `ad_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`connection_id` text NOT NULL,
	`meta_account_id` text NOT NULL,
	`name` text NOT NULL,
	`currency` text,
	`timezone_name` text,
	`account_status` integer,
	`business_id` text,
	`business_name` text,
	`enabled` integer DEFAULT false NOT NULL,
	`sync_state` text DEFAULT 'idle' NOT NULL,
	`backfill_done_at` integer,
	`last_synced_at` integer,
	`last_error` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`connection_id`) REFERENCES `meta_connections`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ad_accounts_ws_meta_uq` ON `ad_accounts` (`workspace_id`,`meta_account_id`);--> statement-breakpoint
CREATE INDEX `ad_accounts_connection_idx` ON `ad_accounts` (`connection_id`);--> statement-breakpoint
CREATE TABLE `meta_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`connected_by_user_id` text,
	`fb_user_id` text NOT NULL,
	`fb_name` text,
	`token_ciphertext` text NOT NULL,
	`token_iv` text NOT NULL,
	`scopes` text,
	`expires_at` integer,
	`status` text DEFAULT 'active' NOT NULL,
	`last_error` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`connected_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `meta_connections_ws_fbuser_uq` ON `meta_connections` (`workspace_id`,`fb_user_id`);