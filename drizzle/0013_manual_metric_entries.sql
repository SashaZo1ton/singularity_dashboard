ALTER TABLE `metric_values` ADD `entryKind` enum('automated','manual') DEFAULT 'automated' NOT NULL;--> statement-breakpoint
ALTER TABLE `metric_values` ADD `enteredBy` varchar(128);--> statement-breakpoint
ALTER TABLE `metric_values` ADD `note` varchar(512);--> statement-breakpoint
CREATE INDEX `metric_readings_metric_attempted_idx` ON `metric_readings` (`metricId`,`attemptedAt`);--> statement-breakpoint
-- Rows typed in through the earlier editor carry this prefix. The new column
-- would call them automated, and a switched-off source drops automated rows.
UPDATE `metric_values` SET `entryKind` = 'manual' WHERE `source` LIKE 'Manual review · %';
