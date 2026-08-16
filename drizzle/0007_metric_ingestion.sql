CREATE TABLE `metric_values` (
	`id` int AUTO_INCREMENT NOT NULL,
	`metricId` varchar(64) NOT NULL,
	`value` double NOT NULL,
	`source` varchar(128) NOT NULL,
	`sourceUrl` varchar(1024) NOT NULL,
	`fetchedAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `metric_values_id` PRIMARY KEY(`id`),
	CONSTRAINT `metric_values_metricId_unique` UNIQUE(`metricId`)
);
--> statement-breakpoint
CREATE TABLE `metric_readings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`metricId` varchar(64) NOT NULL,
	`rawValue` double,
	`value` double,
	`accepted` boolean NOT NULL DEFAULT false,
	`reason` text,
	`source` varchar(128) NOT NULL,
	`attemptedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `metric_readings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `metric_readings_metric_attempted_idx` ON `metric_readings` (`metricId`,`attemptedAt`);
