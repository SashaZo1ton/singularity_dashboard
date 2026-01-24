CREATE TABLE `alert_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(64) NOT NULL,
	`value` json NOT NULL,
	`description` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `alert_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `alert_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `breakthrough_alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`articleId` int NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`category` enum('ai','quantum','robotics','fusion','compute','general') NOT NULL DEFAULT 'general',
	`matchedKeywords` json NOT NULL,
	`score` int NOT NULL DEFAULT 0,
	`title` varchar(512) NOT NULL,
	`summary` text,
	`articleUrl` varchar(1024) NOT NULL,
	`notificationSent` boolean NOT NULL DEFAULT false,
	`isAcknowledged` boolean NOT NULL DEFAULT false,
	`triggeredAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `breakthrough_alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `news_articles` ADD `isBreakthrough` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `news_articles` ADD `breakthroughScore` int DEFAULT 0 NOT NULL;