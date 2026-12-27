ALTER TABLE `metric_values` ADD `entryKind` enum('automated','manual') DEFAULT 'automated' NOT NULL;--> statement-breakpoint
ALTER TABLE `metric_values` ADD `enteredBy` varchar(128);--> statement-breakpoint
ALTER TABLE `metric_values` ADD `note` varchar(512);
