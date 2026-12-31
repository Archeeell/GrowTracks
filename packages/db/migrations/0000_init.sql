CREATE TABLE `catalog_items` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`game_item_id` integer,
	`default_duration_seconds` integer NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`source` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text,
	CONSTRAINT "catalog_items_kind_enum" CHECK("catalog_items"."kind" IN ('farmable', 'provider')),
	CONSTRAINT "catalog_items_name_len" CHECK(length("catalog_items"."name") >= 1 AND length("catalog_items"."name") <= 80),
	CONSTRAINT "catalog_items_game_item_id_positive" CHECK("catalog_items"."game_item_id" IS NULL OR "catalog_items"."game_item_id" > 0),
	CONSTRAINT "catalog_items_duration_bounds" CHECK("catalog_items"."default_duration_seconds" BETWEEN 31 AND 31536000),
	CONSTRAINT "catalog_items_is_active_bool" CHECK("catalog_items"."is_active" IN (0, 1)),
	CONSTRAINT "catalog_items_source_len" CHECK(length("catalog_items"."source") >= 1 AND length("catalog_items"."source") <= 64),
	CONSTRAINT "catalog_items_created_at_min" CHECK("catalog_items"."created_at" >= 0),
	CONSTRAINT "catalog_items_updated_at_min" CHECK("catalog_items"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_items_kind_name_uidx` ON `catalog_items` (`kind`,`name`);--> statement-breakpoint
CREATE INDEX `catalog_items_kind_active_idx` ON `catalog_items` (`kind`,`is_active`,`name`);--> statement-breakpoint
CREATE TABLE `notification_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subscription_id` text,
	`tracker_ids` text NOT NULL,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer NOT NULL,
	`lease_until` integer,
	`created_at` integer NOT NULL,
	`sent_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`subscription_id`) REFERENCES `push_subscriptions`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "notification_outbox_tracker_ids_json" CHECK(json_valid("notification_outbox"."tracker_ids") AND json_type("notification_outbox"."tracker_ids") = 'array'),
	CONSTRAINT "notification_outbox_status_enum" CHECK("notification_outbox"."status" IN ('pending', 'sent', 'failed', 'skipped')),
	CONSTRAINT "notification_outbox_attempts_nonneg" CHECK("notification_outbox"."attempts" >= 0),
	CONSTRAINT "notification_outbox_next_attempt_at_min" CHECK("notification_outbox"."next_attempt_at" >= 0),
	CONSTRAINT "notification_outbox_lease_until_min" CHECK("notification_outbox"."lease_until" IS NULL OR "notification_outbox"."lease_until" >= 0),
	CONSTRAINT "notification_outbox_created_at_min" CHECK("notification_outbox"."created_at" >= 0),
	CONSTRAINT "notification_outbox_sent_at_min" CHECK("notification_outbox"."sent_at" IS NULL OR "notification_outbox"."sent_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `notification_outbox_dispatch_idx` ON `notification_outbox` (`status`,`next_attempt_at`,`lease_until`);--> statement-breakpoint
CREATE INDEX `notification_outbox_user_id_idx` ON `notification_outbox` (`user_id`);--> statement-breakpoint
CREATE INDEX `notification_outbox_subscription_id_idx` ON `notification_outbox` (`subscription_id`);--> statement-breakpoint
CREATE INDEX `notification_outbox_created_at_idx` ON `notification_outbox` (`created_at`);--> statement-breakpoint
CREATE TABLE `oauth_identities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "oauth_identities_provider_enum" CHECK("oauth_identities"."provider" IN ('discord', 'google')),
	CONSTRAINT "oauth_identities_provider_user_id_nonempty" CHECK(length("oauth_identities"."provider_user_id") >= 1),
	CONSTRAINT "oauth_identities_created_at_min" CHECK("oauth_identities"."created_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `oauth_identities_provider_user_uidx` ON `oauth_identities` (`provider`,`provider_user_id`);--> statement-breakpoint
CREATE INDEX `oauth_identities_user_id_idx` ON `oauth_identities` (`user_id`);--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_success_at` integer,
	`failure_count` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "push_subscriptions_endpoint_https" CHECK(length("push_subscriptions"."endpoint") <= 2048 AND "push_subscriptions"."endpoint" LIKE 'https://%'),
	CONSTRAINT "push_subscriptions_p256dh_nonempty" CHECK(length("push_subscriptions"."p256dh") >= 1),
	CONSTRAINT "push_subscriptions_auth_nonempty" CHECK(length("push_subscriptions"."auth") >= 1),
	CONSTRAINT "push_subscriptions_created_at_min" CHECK("push_subscriptions"."created_at" >= 0),
	CONSTRAINT "push_subscriptions_last_success_at_min" CHECK("push_subscriptions"."last_success_at" IS NULL OR "push_subscriptions"."last_success_at" >= 0),
	CONSTRAINT "push_subscriptions_failure_count_nonneg" CHECK("push_subscriptions"."failure_count" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `push_subscriptions_endpoint_uidx` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE INDEX `push_subscriptions_user_id_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`refreshed_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "sessions_token_hash_nonempty" CHECK(length("sessions"."token_hash") >= 1),
	CONSTRAINT "sessions_created_at_min" CHECK("sessions"."created_at" >= 0),
	CONSTRAINT "sessions_expires_after_created" CHECK("sessions"."expires_at" >= "sessions"."created_at"),
	CONSTRAINT "sessions_refreshed_at_min" CHECK("sessions"."refreshed_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_uidx` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_at_idx` ON `sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `trackers` (
	`id` text PRIMARY KEY NOT NULL,
	`world_id` text NOT NULL,
	`user_id` text NOT NULL,
	`catalog_item_id` text NOT NULL,
	`label` text,
	`planted_at` integer NOT NULL,
	`duration_seconds` integer NOT NULL,
	`ready_at` integer NOT NULL,
	`status` text NOT NULL,
	`notified_at` integer,
	`harvested_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`world_id`) REFERENCES `worlds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`catalog_item_id`) REFERENCES `catalog_items`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "trackers_label_len" CHECK("trackers"."label" IS NULL OR (length("trackers"."label") >= 1 AND length("trackers"."label") <= 40)),
	CONSTRAINT "trackers_planted_at_min" CHECK("trackers"."planted_at" >= 0),
	CONSTRAINT "trackers_duration_bounds" CHECK("trackers"."duration_seconds" BETWEEN 31 AND 31536000),
	CONSTRAINT "trackers_ready_at_consistent" CHECK("trackers"."ready_at" = "trackers"."planted_at" + "trackers"."duration_seconds"),
	CONSTRAINT "trackers_status_enum" CHECK("trackers"."status" IN ('active', 'harvested')),
	CONSTRAINT "trackers_notified_at_min" CHECK("trackers"."notified_at" IS NULL OR "trackers"."notified_at" >= 0),
	CONSTRAINT "trackers_harvested_at_min" CHECK("trackers"."harvested_at" IS NULL OR "trackers"."harvested_at" >= 0),
	CONSTRAINT "trackers_created_at_min" CHECK("trackers"."created_at" >= 0),
	CONSTRAINT "trackers_updated_at_min" CHECK("trackers"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `trackers_user_status_ready_idx` ON `trackers` (`user_id`,`status`,`ready_at`);--> statement-breakpoint
CREATE INDEX `trackers_due_tick_idx` ON `trackers` (`ready_at`) WHERE "trackers"."status" = 'active' AND "trackers"."notified_at" IS NULL;--> statement-breakpoint
CREATE INDEX `trackers_world_id_idx` ON `trackers` (`world_id`);--> statement-breakpoint
CREATE INDEX `trackers_catalog_item_id_idx` ON `trackers` (`catalog_item_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`avatar_url` text,
	`locale` text DEFAULT 'en' NOT NULL,
	`created_at` integer NOT NULL,
	`last_login_at` integer NOT NULL,
	CONSTRAINT "users_display_name_len" CHECK(length("users"."display_name") >= 1 AND length("users"."display_name") <= 100),
	CONSTRAINT "users_avatar_url_https" CHECK("users"."avatar_url" IS NULL OR (length("users"."avatar_url") <= 2048 AND "users"."avatar_url" LIKE 'https://%')),
	CONSTRAINT "users_locale_enum" CHECK("users"."locale" IN ('en', 'id')),
	CONSTRAINT "users_created_at_min" CHECK("users"."created_at" >= 0),
	CONSTRAINT "users_last_login_at_min" CHECK("users"."last_login_at" >= 0)
);
--> statement-breakpoint
CREATE TABLE `worlds` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "worlds_name_format" CHECK(length("worlds"."name") BETWEEN 1 AND 24 AND "worlds"."name" NOT GLOB '*[^A-Z0-9]*'),
	CONSTRAINT "worlds_created_at_min" CHECK("worlds"."created_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `worlds_user_id_name_uidx` ON `worlds` (`user_id`,`name`);