// Backfill source tiers for all articles
// Run with: node scripts/backfill_tiers.mjs

import { createConnection } from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

const SOURCE_TIERS = {
  // Tier 1
  nature: 1, science: 1, openai: 1, deepmind: 1, google_ai: 1, microsoft_research: 1,
  // Tier 2
  arxiv: 2, quanta: 2, science_news: 2, mit_tech_review: 2, ieee: 2, sciencedaily: 2,
  nvidia: 2, robot_report: 2, eetimes: 2,
  // Tier 3
  ars_technica: 3, ars_technica_tech: 3, wired: 3, the_verge: 3, techcrunch: 3,
};

function getSourceTier(sourceKey) {
  return SOURCE_TIERS[sourceKey?.toLowerCase()] ?? 3;
}

async function main() {
  const conn = await createConnection(process.env.DATABASE_URL);
  
  const [rows] = await conn.execute('SELECT id, source FROM news_articles');
  console.log(`Found ${rows.length} articles to update`);
  
  let updated = 0;
  for (const row of rows) {
    const tier = getSourceTier(row.source);
    await conn.execute('UPDATE news_articles SET sourceTier = ? WHERE id = ?', [tier, row.id]);
    updated++;
  }
  
  console.log(`Updated ${updated} articles with source tiers`);
  await conn.end();
}

main().catch(e => { console.error(e); process.exit(1); });
