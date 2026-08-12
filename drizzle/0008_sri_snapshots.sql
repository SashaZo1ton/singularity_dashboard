CREATE TABLE `sri_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`observedOn` varchar(10) NOT NULL,
	`sri` double NOT NULL,
	`uncertainty` double NOT NULL,
	`dataQuality` double NOT NULL,
	`automatedMetrics` int NOT NULL DEFAULT 0,
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sri_snapshots_id` PRIMARY KEY(`id`),
	CONSTRAINT `sri_snapshots_observedOn_unique` UNIQUE(`observedOn`)
);
