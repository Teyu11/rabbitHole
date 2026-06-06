'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Nav from '@/components/Nav';
import StoryCarousel from '@/components/StoryCarousel';
import CheshireCatLoader from '@/components/CheshireCatLoader';
import type { Story, Topic } from '@/types';
import { RefreshCw, Sparkles } from 'lucide-react';

function HomePageInner() {
  const searchParams = useSearchParams();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [fetchMsg, setFetchMsg] = useState('');

  useEffect(() => {
    fetch('/api/topics')
      .then((r) => r.json())
      .then(({ topics: t }) => {
        setTopics(t || []);
        if (t?.length > 0) {
          const slug = searchParams.get('topic');
          const found = slug ? t.find((x: Topic) => x.slug === slug) : t[0];
          setActiveTopic(found || t[0]);
        } else {
          setLoading(false);
        }
      });
  }, [searchParams]);

  const loadStories = useCallback(async (topicId: string, forceRefresh = false) => {
    setLoading(true);
    setFetchMsg(forceRefresh ? 'Searching the web for fresh stories…' : 'Loading your daily brief…');
    const url = `/api/articles?topic_id=${topicId}${forceRefresh ? '&refresh=1' : ''}`;
    const res = await fetch(url);
    const { stories: data } = await res.json();
    setStories(data || []);
    setLastUpdated(new Date());
    setFetchMsg('');
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (activeTopic) loadStories(activeTopic.id);
  }, [activeTopic, loadStories]);

  async function handleBookmark(id: string, is_bookmarked: boolean) {
    await fetch('/api/bookmarks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_bookmarked }),
    });
  }

  async function handleRead(id: string) {
    await fetch('/api/articles/read', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
      <Nav topics={topics} activeTopicId={activeTopic?.id} />

      <main className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: '#B8A99A' }}>
            {today}
          </p>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                {activeTopic ? `Today in ${activeTopic.name}` : 'Your Daily Brief'}
              </h1>
              <p className="text-sm mt-0.5" style={{ color: '#9B8A7A' }}>
                {fetchMsg || (stories.length > 0
                  ? `${stories.length} stories curated for you`
                  : activeTopic ? 'Curating the highest-signal content…' : '')}
              </p>
            </div>

            <button
              onClick={() => {
                if (activeTopic) { setRefreshing(true); loadStories(activeTopic.id, true); }
              }}
              disabled={refreshing || loading}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-colors"
              style={{ color: '#9B8A7A' }}
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* No topics */}
        {topics.length === 0 && !loading && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4 animate-rabbit-hop inline-block">🐇</div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Down the rabbit hole we go
            </h3>
            <p className="text-sm mb-6" style={{ color: '#9B8A7A' }}>
              Set up your first topic to start your daily brief.
            </p>
            <a
              href="/settings"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Sparkles size={14} />
              Configure topics
            </a>
          </div>
        )}

        {/* Loading — Cheshire Cat */}
        {loading && activeTopic ? (
          <CheshireCatLoader message={fetchMsg || 'Loading your daily brief…'} />
        ) : stories.length === 0 && activeTopic ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🐱</div>
            <p className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Curiouser and curiouser…
            </p>
            <p className="text-sm" style={{ color: '#9B8A7A' }}>
              No stories found yet. Try refreshing or check back soon.
            </p>
            <button
              onClick={() => activeTopic && loadStories(activeTopic.id, true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
              style={{ backgroundColor: 'var(--cheshire)' }}
            >
              <RefreshCw size={13} />
              Search the web
            </button>
          </div>
        ) : stories.length > 0 ? (
          <StoryCarousel
            stories={stories}
            onBookmark={handleBookmark}
            onRead={handleRead}
          />
        ) : null}

        {lastUpdated && stories.length > 0 && (
          <p className="text-center text-xs mt-6" style={{ color: '#C4B5A0' }}>
            Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div style={{ backgroundColor: 'var(--bg)', minHeight: '100vh' }} />}>
      <HomePageInner />
    </Suspense>
  );
}
