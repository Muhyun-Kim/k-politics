ALTER TABLE `members` ADD `is_current` integer DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX `members_current_idx` ON `members` (`is_current`);