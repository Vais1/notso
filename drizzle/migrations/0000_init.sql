CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`content_json` text NOT NULL,
	`content_text` text DEFAULT '' NOT NULL,
	`is_pinned` integer DEFAULT false NOT NULL,
	`color` text DEFAULT 'default' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "notes_is_pinned_check" CHECK("notes"."is_pinned" IN (0, 1)),
	CONSTRAINT "notes_color_check" CHECK("notes"."color" IN ('default', 'yellow', 'pink', 'blue', 'green', 'purple', 'teal'))
);
--> statement-breakpoint
CREATE INDEX `notes_owner_order_idx` ON `notes` (`owner_id`,`is_pinned`,`updated_at`);