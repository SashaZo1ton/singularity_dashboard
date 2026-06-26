ALTER TABLE `news_articles` ADD `relevanceScore` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `news_articles` ADD `aiSummary` text;--> statement-breakpoint
ALTER TABLE `news_articles` ADD `llmEnriched` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `news_articles` ADD `sourceTier` int DEFAULT 3 NOT NULL;