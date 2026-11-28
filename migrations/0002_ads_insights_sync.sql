CREATE TABLE `ad_sets` (
	`ad_account_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`status` text,
	`effective_status` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`campaign_id` text,
	`daily_budget_micros` integer,
	`lifetime_budget_micros` integer,
	PRIMARY KEY(`ad_account_id`, `id`),
	FOREIGN KEY (`ad_account_id`) REFERENCES `ad_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ad_sets_campaign_idx` ON `ad_sets` (`ad_account_id`,`campaign_id`);--> statement-breakpoint
CREATE TABLE `ads` (
	`ad_account_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`status` text,
	`effective_status` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`campaign_id` text,
	`adset_id` text,
	PRIMARY KEY(`ad_account_id`, `id`),
	FOREIGN KEY (`ad_account_id`) REFERENCES `ad_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ads_adset_idx` ON `ads` (`ad_account_id`,`adset_id`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`ad_account_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`status` text,
	`effective_status` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`objective` text,
	`daily_budget_micros` integer,
	`lifetime_budget_micros` integer,
	PRIMARY KEY(`ad_account_id`, `id`),
	FOREIGN KEY (`ad_account_id`) REFERENCES `ad_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `insights_daily` (
	`ad_account_id` text NOT NULL,
	`level` text NOT NULL,
	`entity_id` text NOT NULL,
	`date` text NOT NULL,
	`campaign_id` text,
	`adset_id` text,
	`spend_micros` integer DEFAULT 0 NOT NULL,
	`impressions` integer DEFAULT 0 NOT NULL,
	`reach` integer DEFAULT 0 NOT NULL,
	`clicks` integer DEFAULT 0 NOT NULL,
	`link_clicks` integer DEFAULT 0 NOT NULL,
	`purchases` integer DEFAULT 0 NOT NULL,
	`purchase_value_micros` integer DEFAULT 0 NOT NULL,
	`synced_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`ad_account_id`, `level`, `entity_id`, `date`),
	FOREIGN KEY (`ad_account_id`) REFERENCES `ad_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `insights_account_level_date_idx` ON `insights_daily` (`ad_account_id`,`level`,`date`);--> statement-breakpoint
CREATE TABLE `sync_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`ad_account_id` text NOT NULL,
	`batch_id` text NOT NULL,
	`kind` text NOT NULL,
	`task` text NOT NULL,
	`level` text,
	`since` text,
	`until` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`error` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`finished_at` integer,
	FOREIGN KEY (`ad_account_id`) REFERENCES `ad_accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sync_jobs_account_status_idx` ON `sync_jobs` (`ad_account_id`,`status`);--> statement-breakpoint
CREATE INDEX `sync_jobs_batch_idx` ON `sync_jobs` (`batch_id`);