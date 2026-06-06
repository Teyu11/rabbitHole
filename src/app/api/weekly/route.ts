import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function safeParseJson(json: string | null | undefined): unknown[] {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function dayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const d = date.toDateString();
  if (d === today.toDateString()) return 'Today';
  if (d === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

// GET /api/weekly?topic_id=X  — return past 7 days of stories grouped by date
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const topicId = searchParams.get('topic_id');

  if (!topicId) {
    return NextResponse.json({ error: 'topic_id required' }, { status: 400 });
  }

  const db = getServiceClient();

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: articles, error } = await db
    .from('articles')
    .select('*')
    .eq('topic_id', topicId)
    .gte('fetched_at', weekAgo)
    .order('fetched_at', { ascending: false })
    .order('relevance_score', { ascending: false });

  if (error) {
    console.error('[weekly] DB error:', error);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }

  // Group by calendar date
  const groups: Record<string, { label: string; date: string; stories: unknown[] }> = {};

  for (const row of (articles || [])) {
    const dateKey = new Date(row.fetched_at).toISOString().split('T')[0];
    if (!groups[dateKey]) {
      groups[dateKey] = {
        label: dayLabel(row.fetched_at),
        date: dateKey,
        stories: [],
      };
    }
    groups[dateKey].stories.push({
      ...row,
      headline: row.title,
      sources: safeParseJson(row.sources_json),
    });
  }

  // Sort groups newest first
  const days = Object.values(groups).sort((a, b) => b.date.localeCompare(a.date));

  return NextResponse.json({ days, total: articles?.length ?? 0 });
}

// POST /api/weekly?topic_id=X  — generate Claude narrative summary of the week
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const topicId = searchParams.get('topic_id');

  if (!topicId) {
    return NextResponse.json({ error: 'topic_id required' }, { status: 400 });
  }

  const db = getServiceClient();

  const { data: topic } = await db
    .from('topics')
    .select('name')
    .eq('id', topicId)
    .single();

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: articles } = await db
    .from('articles')
    .select('title, summary, why_it_matters, relevance_score, fetched_at')
    .eq('topic_id', topicId)
    .gte('fetched_at', weekAgo)
    .order('relevance_score', { ascending: false })
    .limit(30);

  if (!articles || articles.length === 0) {
    return NextResponse.json({ summary: 'Not enough data yet — check back after a few days of daily reading!' });
  }

  const topicName = topic?.name || 'your topic';
  const storiesList = articles
    .map((a, i) => `${i + 1}. [Score ${a.relevance_score}] ${a.title}\n   ${a.summary}`)
    .join('\n\n');

  const weekStart = new Date(weekAgo).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const weekEnd = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const prompt = `You are a sharp intelligence analyst writing a weekly briefing for ${topicName}. Here are the top stories from ${weekStart} to ${weekEnd}:

${storiesList}

Write a concise, insightful weekly summary in 3-4 paragraphs. Structure it as:
1. The biggest development of the week and why it matters
2. Other key trends or patterns you noticed across stories
3. What to watch in the coming week (2-3 things)

Write in a clear, confident voice — like an expert briefing a smart friend over coffee. No bullet points. No headers. Just sharp, flowing prose. 250-350 words.`;

  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }],
  });

  const summaryText = response.content[0].type === 'text' ? response.content[0].text : '';
  return NextResponse.json({ summary: summaryText });
}
