CREATE TABLE `news_bookmarks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`articleId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `news_bookmarks_id` PRIMARY KEY(`id`),
	CONSTRAINT `news_bookmarks_user_article_uq` UNIQUE(`userId`,`articleId`)
);
--> statement-breakpoint
CREATE INDEX `news_bookmarks_user_idx` ON `news_bookmarks` (`userId`);--> statement-breakpoint
CREATE INDEX `news_bookmarks_article_idx` ON `news_bookmarks` (`articleId`);