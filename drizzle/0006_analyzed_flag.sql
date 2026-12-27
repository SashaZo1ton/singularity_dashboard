ALTER TABLE `news_articles` ADD `isAnalyzed` boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Articles that already carry a score have been through the detector; mark them
-- analysed so the first run after this migration does not re-scan the archive.
UPDATE `news_articles` SET `isAnalyzed` = true WHERE `breakthroughScore` > 0;--> statement-breakpoint
CREATE INDEX `news_articles_is_analyzed_idx` ON `news_articles` (`isAnalyzed`);--> statement-breakpoint
CREATE INDEX `news_articles_published_at_idx` ON `news_articles` (`publishedAt`);--> statement-breakpoint
CREATE INDEX `news_articles_category_published_idx` ON `news_articles` (`category`,`publishedAt`);--> statement-breakpoint
CREATE INDEX `news_articles_llm_enriched_idx` ON `news_articles` (`llmEnriched`);
