import Parser from 'rss-parser';

const parser = new Parser({
  timeout: 10000,
  headers: { 'User-Agent': 'RabbitHole/1.0' },
});

// Curated high-signal RSS feeds per topic
const TOPIC_FEEDS: Record<string, { url: string; name: string }[]> = {
  'ai': [
    { url: 'https://tldr.tech/rss', name: 'TLDR Tech' },
    { url: 'https://www.deeplearning.ai/the-batch/feed/rss/', name: 'The Batch' },
    { url: 'https://feeds.feedburner.com/technologyreview/computing', name: 'MIT Tech Review' },
    { url: 'https://huggingface.co/blog/feed.xml', name: 'Hugging Face' },
    { url: 'https://www.wired.com/feed/category/artificial-intelligence/latest/rss', name: 'Wired AI' },
    { url: 'https://feeds.arstechnica.com/arstechnica/technology-lab', name: 'Ars Technica' },
    { url: 'https://venturebeat.com/category/ai/feed/', name: 'VentureBeat AI' },
    { url: 'https://feeds.businessinsider.com/custom/tech', name: 'Business Insider Tech' },
  ],
  'ml': [
    { url: 'https://tldr.tech/rss', name: 'TLDR Tech' },
    { url: 'https://www.deeplearning.ai/the-batch/feed/rss/', name: 'The Batch' },
    { url: 'https://huggingface.co/blog/feed.xml', name: 'Hugging Face' },
  ],
  'india': [
    { url: 'https://www.thehindu.com/news/national/feeder/default.rss', name: 'The Hindu' },
    { url: 'https://feeds.feedburner.com/ndtvnews-india-news', name: 'NDTV' },
    { url: 'https://www.republicworld.com/rss/india-news', name: 'Republic World' },
    { url: 'https://www.thehindu.com/business/Economy/feeder/default.rss', name: 'The Hindu Economy' },
    { url: 'https://feeds.businessinsider.com/custom/all', name: 'Business Insider' },
  ],
  'politics': [
    { url: 'https://www.thehindu.com/news/national/feeder/default.rss', name: 'The Hindu' },
    { url: 'https://feeds.feedburner.com/ndtvnews-india-news', name: 'NDTV' },
    { url: 'https://www.republicworld.com/rss/india-news', name: 'Republic World' },
  ],
  'economics': [
    { url: 'https://www.thehindu.com/business/Economy/feeder/default.rss', name: 'The Hindu Economy' },
    { url: 'https://feeds.feedburner.com/ndtvnews-business-news', name: 'NDTV Business' },
  ],
};

export interface RawArticle {
  title: string;
  url: string;
  source_name: string;
  published_at: string;
  snippet: string;
}

export async function fetchFromRSS(keywords: string[]): Promise<RawArticle[]> {
  const feedMap = new Map<string, string>(); // url -> name

  keywords.forEach((kw) => {
    const key = kw.toLowerCase();
    Object.keys(TOPIC_FEEDS).forEach((feedKey) => {
      if (key.includes(feedKey) || feedKey.includes(key)) {
        TOPIC_FEEDS[feedKey].forEach(({ url, name }) => feedMap.set(url, name));
      }
    });
  });

  // Fallback
  if (feedMap.size === 0) {
    feedMap.set('https://tldr.tech/rss', 'TLDR Tech');
    feedMap.set('https://feeds.arstechnica.com/arstechnica/technology-lab', 'Ars Technica');
  }

  const articles: RawArticle[] = [];

  await Promise.allSettled(
    Array.from(feedMap.entries()).map(async ([url, sourceName]) => {
      try {
        const feed = await parser.parseURL(url);
        const items = feed.items.slice(0, 6);
        items.forEach((item) => {
          if (!item.title || !item.link) return;
          articles.push({
            title: item.title,
            url: item.link,
            source_name: sourceName,
            published_at: item.isoDate || item.pubDate || new Date().toISOString(),
            snippet: item.contentSnippet?.slice(0, 400) || item.summary?.slice(0, 400) || '',
          });
        });
      } catch {
        // Skip failed feeds silently
      }
    })
  );

  // Deduplicate by URL
  const seen = new Set<string>();
  return articles.filter((a) => {
    if (seen.has(a.url)) return false;
    seen.add(a.url);
    return true;
  });
}
