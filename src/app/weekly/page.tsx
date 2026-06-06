'use client';

import { useState, useEffect, useCallback } from 'react';
import Nav from '@/components/Nav';
import { ExternalLink, Sparkles, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import type { Topic } from '@/types';

interface WeeklyStory {
  id: string;
  headline: string;
  summary: string;
  why_it_matters: string;
  sources: { name: string; url: string }[];
  relevance_score: number;
  fetched_at: string;
}

interface DayGroup {
  label: string;
  date: string;
  stories: WeeklyStory[];
}

export default function WeeklyPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);
  const [days, setDays] = useState<DayGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [expandedStories, setExpandedStories] = useState<Record<string, boolean>>({});
  const [weeklySummary, setWeeklySummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  useEffect(() => {
    fetch('/api/topics')
      .then((r) => r.json())
      .then(({ topics: t }) => {
        setTopics(t || []);
        if (t?.length > 0) setActiveTopic(t[0]);
      });
  }, []);

  const loadWeekly = useCallback(async (topicId: string) => {
    setLoading(true);
    setWeeklySummary('');
    const res = await fetch(`/api/weekly?topic_id=${topicId}`);
    const data = await res.json();
    const dayGroups: DayGroup[] = data.days || [];
    setDays(dayGroups);
    setTotal(data.total || 0);
    // Auto-expand the first (most recent) day
    if (dayGroups.length > 0) {
      setExpandedDays({ [dayGroups[0].date]: true });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (activeTopic) loadWeekly(activeTopic.id);
  }, [activeTopic, loadWeekly]);

  async function generateSummary() {
    if (!activeTopic) return;
    setSummaryLoading(true);
    setWeeklySummary('');
    const res = await fetch(`/api/weekly?topic_id=${activeTopic.id}`, { method: 'POST' });
    const data = await res.json();
    setWeeklySummary(data.summary || '');
    setSummaryLoading(false);
  }

  function toggleDay(date: string) {
    setExpandedDays((prev) => ({ ...prev, [date]: !prev[date] }));
  }

  function toggleStory(id: string) {
    setExpandedStories((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const weekRange = (() => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    return `${weekAgo.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  })();

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
      <Nav topics={topics} activeTopicId={activeTopic?.id} />

      <main className="max-w-2xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">🎩</span>
            <div>
              <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Mad Tea Party Recap
              </h1>
              <p className="text-sm" style={{ color: '#B8A99A' }}>
                {weekRange} · {total} stories
              </p>
            </div>
          </div>
          <p
            className="text-sm italic mt-3 pl-1"
            style={{ color: 'var(--cheshire)', fontFamily: 'Georgia, serif' }}
          >
            &ldquo;It&rsquo;s always tea-time.&rdquo; — Mad Hatter
          </p>
        </div>

        {/* Topic tabs */}
        <div className="flex gap-2 mb-8">
          {topics.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTopic(t)}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
              style={{
                backgroundColor: activeTopic?.id === t.id ? 'var(--cheshire)' : 'var(--bg-card)',
                color: activeTopic?.id === t.id ? '#FFFFFF' : 'var(--text-secondary)',
                border: `1px solid ${activeTopic?.id === t.id ? 'var(--cheshire)' : 'var(--border)'}`,
              }}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Loading state */}
        {loading ? (
          <div className="flex flex-col items-center py-20 gap-4">
            <span className="text-4xl animate-spin-slow inline-block">🎩</span>
            <p className="text-sm" style={{ color: '#9B8A7A' }}>Gathering the week&apos;s stories…</p>
          </div>
        ) : days.length === 0 ? (
          /* Empty state */
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🫖</div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              No tea yet!
            </h3>
            <p className="text-sm max-w-xs mx-auto" style={{ color: '#9B8A7A' }}>
              Your weekly recap fills up as you visit your daily brief each day. Come back after a few days of reading!
            </p>
          </div>
        ) : (
          <>
            {/* Generate Weekly Summary button */}
            <div
              className="rounded-2xl border p-5 mb-8"
              style={{ backgroundColor: 'var(--cheshire-light)', borderColor: 'var(--cheshire)', borderWidth: 1 }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm font-semibold mb-1" style={{ color: 'var(--cheshire-dark)' }}>
                    🎩 Mad Hatter&apos;s Weekly Synthesis
                  </p>
                  {weeklySummary ? (
                    <p className="text-sm leading-relaxed" style={{ color: '#4C1D95', whiteSpace: 'pre-line' }}>
                      {weeklySummary}
                    </p>
                  ) : (
                    <p className="text-sm" style={{ color: '#6D28D9' }}>
                      Let Claude distill the week&apos;s most important developments into a sharp briefing.
                    </p>
                  )}
                </div>
                <button
                  onClick={generateSummary}
                  disabled={summaryLoading}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all shrink-0"
                  style={{
                    backgroundColor: 'var(--cheshire)',
                    color: '#FFFFFF',
                    opacity: summaryLoading ? 0.7 : 1,
                  }}
                >
                  {summaryLoading ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <Sparkles size={12} />
                  )}
                  {summaryLoading ? 'Thinking…' : weeklySummary ? 'Regenerate' : 'Synthesize'}
                </button>
              </div>
            </div>

            {/* Days accordion */}
            <div className="space-y-3">
              {days.map((day) => (
                <div
                  key={day.date}
                  className="rounded-2xl border overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-card)' }}
                >
                  {/* Day header */}
                  <button
                    onClick={() => toggleDay(day.date)}
                    className="w-full flex items-center justify-between p-5 text-left transition-colors"
                    style={{ backgroundColor: expandedDays[day.date] ? 'var(--cheshire-light)' : 'transparent' }}
                    onMouseEnter={e => {
                      if (!expandedDays[day.date])
                        e.currentTarget.style.backgroundColor = '#F9F7F4';
                    }}
                    onMouseLeave={e => {
                      if (!expandedDays[day.date])
                        e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{
                          backgroundColor: expandedDays[day.date] ? 'var(--cheshire)' : 'var(--border)',
                          color: expandedDays[day.date] ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        {day.stories.length}
                      </span>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                          {day.label}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {day.stories.length} {day.stories.length === 1 ? 'story' : 'stories'}
                        </p>
                      </div>
                    </div>
                    {expandedDays[day.date] ? (
                      <ChevronUp size={16} style={{ color: 'var(--cheshire)' }} />
                    ) : (
                      <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </button>

                  {/* Stories list */}
                  {expandedDays[day.date] && (
                    <div className="border-t" style={{ borderColor: 'var(--border)' }}>
                      {day.stories.map((story, si) => (
                        <div
                          key={story.id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <button
                            onClick={() => toggleStory(story.id)}
                            className="w-full text-left p-4 flex items-start justify-between gap-3 transition-colors"
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#F9F7F4')}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <span
                                className="shrink-0 w-5 h-5 rounded-full text-xs flex items-center justify-center font-medium mt-0.5"
                                style={{
                                  backgroundColor: story.relevance_score >= 8 ? '#FEF3C7' : 'var(--bg)',
                                  color: story.relevance_score >= 8 ? 'var(--accent-dark)' : 'var(--text-muted)',
                                  border: '1px solid var(--border)',
                                  fontSize: 10,
                                }}
                              >
                                {si + 1}
                              </span>
                              <p className="text-sm font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
                                {story.headline}
                              </p>
                            </div>
                            {expandedStories[story.id] ? (
                              <ChevronUp size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                            ) : (
                              <ChevronDown size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                            )}
                          </button>

                          {/* Expanded story detail */}
                          {expandedStories[story.id] && (
                            <div className="px-4 pb-4 pl-12 animate-fade-in-up">
                              <p className="text-sm leading-relaxed mb-3" style={{ color: '#4B5563', lineHeight: '1.7' }}>
                                {story.summary}
                              </p>
                              {story.why_it_matters && (
                                <div
                                  className="rounded-lg px-3 py-2 mb-3"
                                  style={{
                                    backgroundColor: 'var(--cheshire-light)',
                                    borderLeft: '2px solid var(--cheshire)',
                                  }}
                                >
                                  <p className="text-xs" style={{ color: '#4C1D95' }}>
                                    <strong>Why it matters:</strong> {story.why_it_matters}
                                  </p>
                                </div>
                              )}
                              {story.sources && story.sources.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {story.sources.map((src, si2) => (
                                    <a
                                      key={si2}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                                      style={{
                                        backgroundColor: 'var(--bg)',
                                        color: '#374151',
                                        border: '1px solid var(--border)',
                                      }}
                                    >
                                      {src.name}
                                      <ExternalLink size={9} style={{ color: 'var(--text-muted)' }} />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer note */}
            <p className="text-center text-xs mt-8 italic" style={{ color: '#C4B5A0' }}>
              🃏 Stories accumulate each day you visit your daily brief.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
