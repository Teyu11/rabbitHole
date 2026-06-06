import { NextRequest, NextResponse } from 'next/server';
import { fetchFromRSS } from '@/lib/fetcher';
import { discoverStoriesWithWebSearch, clusterAndSummarize } from '@/lib/summarize';
import { getServiceClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const topicId = searchParams.get('topic_id');
  const forceRefresh = searchParams.get('refresh') === '1';

  if (!topicId) {
    return NextResponse.json({ error: 'topic_id required' }, { status: 400 });
  }

  const db = getServiceClient();

  const { data: topic } = await db
    .from('topics')
    .select('*')
    .eq('id', topicId)
    .single();

  if (!topic) {
    return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
  }

  // Return cached stories from today unless forced refresh
  if (!forceRefresh) {
    const today = new Date().toISOString().split('T')[0];
    const { data: cached } = await db
      .from('articles')
      .select('*')
      .eq('topic_id', topicId)
      .gte('fetched_at', today)
      .order('relevance_score', { ascending: false })
      .limit(10);

    if (cached && cached.length > 0) {
      const stories = cached.map((row) => ({
        ...row,
        headline: row.title,   // ← fix: map title → headline for the UI
        sources: safeParseJson(row.sources_json),
      }));
      return NextResponse.json({ stories, cached: true });
    }
  }

  const keywords: string[] = topic.keywords || [topic.name];
  let clusters = null;

  // Primary: Claude web search — finds genuinely important stories
  try {
    console.log(`[articles] Using web search to discover stories for "${topic.name}"`);
    const webStories = await discoverStoriesWithWebSearch(topic.name, keywords);
    if (webStories.length > 0) {
      clusters = webStories;
      console.log(`[articles] Web search found ${clusters.length} stories`);
    }
  } catch (err) {
    console.warn('[articles] Web search failed, falling back to RSS:', err);
  }

  // Fallback: RSS feeds + clustering
  if (!clusters) {
    console.log('[articles] Falling back to RSS + clustering');
    const rawArticles = await fetchFromRSS(keywords);
    if (rawArticles.length > 0) {
      clusters = await clusterAndSummarize(rawArticles, topic.name);
    }
  }

  if (!clusters || clusters.length === 0) {
    return NextResponse.json({ stories: [], cached: false });
  }

  // Delete ONLY today's articles (keep the past week for Weekly Recap)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  await db.from('articles').delete()
    .eq('topic_id', topicId)
    .gte('fetched_at', todayStart.toISOString());

  // Prune articles older than 7 days to keep DB clean
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  await db.from('articles').delete()
    .eq('topic_id', topicId)
    .lt('fetched_at', weekAgo.toISOString());

  const toInsert = clusters.map((c) => ({
    topic_id: topicId,
    title: c.headline,
    url: c.sources[0]?.url || '',
    source_name: c.sources.map((s) => s.name).join(', '),
    published_at: new Date().toISOString(),
    summary: c.summary,
    why_it_matters: c.why_it_matters,
    sources_json: JSON.stringify(c.sources),
    is_bookmarked: false,
    is_read: false,
    relevance_score: c.relevance_score,
    fetched_at: new Date().toISOString(),
  }));

  const { data: inserted, error: insertError } = await db
    .from('articles')
    .insert(toInsert)
    .select();

  if (insertError) {
    console.error('[articles] Insert error:', insertError);
    // Still return the stories even if DB insert failed
  }

  const rows = inserted || toInsert;
  const stories = rows.map((row) => ({
    ...row,
    headline: row.title,   // ← always map title → headline
    sources: safeParseJson(row.sources_json),
  }));

  return NextResponse.json({ stories, cached: false });
}

function safeParseJson(json: string | null | undefined): unknown[] {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
