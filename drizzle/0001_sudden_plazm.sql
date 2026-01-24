CREATE TABLE `news_articles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` varchar(128) NOT NULL,
	`source` varchar(64) NOT NULL,
	`category` enum('ai','quantum','robotics','fusion','compute','general') NOT NULL DEFAULT 'general',
	`title` varchar(512) NOT NULL,
	`summary` text,
	`url` varchar(1024) NOT NULL,
	`author` varchar(256),
	`publishedAt` timestamp,
	`imageUrl` varchar(1024),
	`isFeatured` boolean NOT NULL DEFAULT false,
	`fetchedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `news_articles_id` PRIMARY KEY(`id`),
	CONSTRAINT `news_articles_sourceId_unique` UNIQUE(`sourceId`)
);
