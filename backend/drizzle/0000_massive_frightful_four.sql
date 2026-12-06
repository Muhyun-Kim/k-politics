CREATE TABLE `bill_proposers` (
	`bill_id` text NOT NULL,
	`member_id` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`bill_id`, `member_id`),
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `bill_proposers_member_idx` ON `bill_proposers` (`member_id`,`role`);--> statement-breakpoint
CREATE TABLE `bills` (
	`id` text PRIMARY KEY NOT NULL,
	`bill_no` text,
	`title` text NOT NULL,
	`assembly_age` integer NOT NULL,
	`committee` text,
	`propose_date` text,
	`status` text,
	`detail_url` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `bills_propose_date_idx` ON `bills` (`propose_date`);--> statement-breakpoint
CREATE TABLE `criminal_records` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` text NOT NULL,
	`election_name` text NOT NULL,
	`offense` text NOT NULL,
	`sentence` text,
	`decided_on` text,
	`source_url` text NOT NULL,
	`source_checked_at` text NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `criminal_records_member_idx` ON `criminal_records` (`member_id`);--> statement-breakpoint
CREATE TABLE `ingest_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source` text NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`status` text NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_hanja` text,
	`party` text,
	`district` text,
	`committee` text,
	`elected_count` text,
	`units` text,
	`photo_url` text,
	`source_url` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `members_name_idx` ON `members` (`name`);--> statement-breakpoint
CREATE INDEX `members_party_idx` ON `members` (`party`);--> statement-breakpoint
CREATE TABLE `vote_results` (
	`bill_id` text NOT NULL,
	`member_id` text NOT NULL,
	`result` text NOT NULL,
	`vote_date` text,
	PRIMARY KEY(`bill_id`, `member_id`),
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `vote_results_member_idx` ON `vote_results` (`member_id`);