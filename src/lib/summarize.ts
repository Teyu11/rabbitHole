import Anthropic from '@anthropic-ai/sdk';
import type { RawArticle } from './fetcher';
import type { ArticleSource } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface StoryCluster {
  headline: string;
  summary: string;
  why_it_matters: string;
  sources: ArticleSource[];
  relevance_score: number;
}

// Primary: Use Claude with web search to find today's most important stories
export async function discoverStoriesWithWebSearch(
  topicName: string,
  keywords: string[]
): Promise<StoryCluster[]> {
  const keywordStr = keywords.slice(0, 4).join(', ');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const userMessage = `Today is ${today}. Search the web and find the 6-8 most important news stories about "${topicName}" (${keywordStr}) published in the past 24-48 hours ONLY.

STRICT RULES:
- Only include stories published or significantly updated within the last 48 hours (since ${today})
- REJECT anything older than 48 hours — no evergreen articles, no "here's what you missed last week"
- REJECT opinion columns, listicles, and how-to guides
- Search multiple queries to ensure you find the actual breaking news of TODAY

Focus on SIGNIFICANT developments only:
- Major policy announcements or regulatory decisions
- Product launches or tech breakthroughs with broad impact
- Breaking political or economic news
- New data releases (earnings, economic indicators, survey results)
- Major deals, partnerships, or leadership changes

For each story, provide:
- headline: A sharp, specific headline that describes exactly what happened
- summary: 2-3 sentences covering what happened, key facts, and context
- why_it_matters: One punchy sentence on why a smart person should care
- sources: Array of {name, url} — prefer direct article URLs, not homepage URLs
- relevance_score: 1-10 importance (10 = major breaking story everyone's talking about)

Return ONLY a valid JSON array, no other text:
[
  {
    "headline": "...",
    "summary": "...",
    "why_it_matters": "...",
    "sources": [{"name": "Publication Name", "url": "https://..."}],
    "relevance_score": 9
  }
]

Order by relevance_score descending. If you cannot find 6 stories from the past 48 hours, return fewer — quality over quantity.`;

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage }
  ];

  // Handle pause_turn — server-side tool loop can hit 10-iteration limit
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 4000,
      tools: [{ type: 'web_search_20260209' as const, name: 'web_search' as const }],
      messages,
    });

    if (response.stop_reason === 'pause_turn') {
      // Server hit its 10-iteration limit — re-send to continue
      messages.push({ role: 'assistant', content: response.content });
      continue;
    }

    // Extract the final text block (after searches complete)
    const textBlock = response.content.find(b => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      console.error('[web-search] No text block in response');
      return [];
    }

    const text = textBlock.text.trim();
    // Extract JSON array from the response (in case there's any preamble)
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('[web-search] No JSON array found in response:', text.slice(0, 200));
      return [];
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return parsed
      .filter((c: Record<string, unknown>) => c.headline && c.summary)
      .map((c: Record<string, unknown>) => ({
        headline: String(c.headline || ''),
        summary: String(c.summary || ''),
        why_it_matters: String(c.why_it_matters || ''),
        sources: Array.isArray(c.sources)
          ? (c.sources as Array<Record<string, string>>)
              .filter(s => s.url && s.name)
              .map(s => ({ name: s.name, url: s.url }))
          : [],
        relevance_score: Number(c.relevance_score) || 5,
      }));
  }

  return [];
}

// Fallback: cluster raw RSS articles using Claude (no web search)
export async function clusterAndSummarize(
  articles: RawArticle[],
  topicName: string
): Promise<StoryCluster[]> {
  if (articles.length === 0) return [];

  const articleList = articles
    .slice(0, 30)
    .map((a, i) => `[${i}] "${a.title}" — ${a.source_name} | ${a.snippet?.slice(0, 150) || ''}`)
    .join('\n');

  const prompt = `You are a research editor for "${topicName}". Given these recent articles, identify the 6-8 most important DISTINCT stories or developments. Group articles that cover the same story together.

Articles:
${articleList}

For each story, write:
- A sharp, specific headline (not generic)
- A 2-3 sentence summary of what's actually happening
- One sentence on why this matters for someone learning about ${topicName}
- Which article indices cover this story (for source attribution)

Respond ONLY with a JSON array:
[
  {
    "headline": "...",
    "summary": "...",
    "why_it_matters": "...",
    "article_indices": [0, 3, 7],
    "relevance_score": 9
  }
]

Order by relevance_score descending (10 = must-read, 1 = minor). Return only the JSON array, no other text.`;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = message.content[0].type === 'text' ? message.content[0].text.trim() : '[]';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const clusters = JSON.parse(jsonMatch ? jsonMatch[0] : '[]');

    return clusters.map((c: {
      headline: string;
      summary: string;
      why_it_matters: string;
      article_indices: number[];
      relevance_score: number;
    }) => {
      const sources: ArticleSource[] = (c.article_indices || [])
        .filter((i: number) => articles[i])
        .map((i: number) => ({ name: articles[i].source_name, url: articles[i].url }))
        .filter((s: ArticleSource, idx: number, arr: ArticleSource[]) =>
          arr.findIndex((x: ArticleSource) => x.url === s.url) === idx
        );

      return {
        headline: c.headline,
        summary: c.summary,
        why_it_matters: c.why_it_matters,
        sources,
        relevance_score: c.relevance_score || 5,
      };
    });
  } catch {
    // Last resort: treat each article as its own story
    return articles.slice(0, 8).map((a, i) => ({
      headline: a.title,
      summary: a.snippet || 'No summary available.',
      why_it_matters: '',
      sources: [{ name: a.source_name, url: a.url }],
      relevance_score: 8 - i,
    }));
  }
}
