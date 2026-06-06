'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, ChevronLeft } from 'lucide-react';
import type { Story } from '@/types';

interface StoryCarouselProps {
  stories: Story[];
  onBookmark: (id: string, bookmarked: boolean) => void;
  onRead: (id: string) => void;
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export default function StoryCarousel({ stories, onBookmark, onRead }: StoryCarouselProps) {
  const [index, setIndex] = useState(0);
  const [bookmarked, setBookmarked] = useState<Record<string, boolean>>({});
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [animDir, setAnimDir] = useState<'left' | 'right' | null>(null);
  const [visible, setVisible] = useState(true);

  const current = stories[index];

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    stories.forEach((s) => { initial[s.id] = s.is_bookmarked; });
    setBookmarked(initial);
    const readInit: Record<string, boolean> = {};
    stories.forEach((s) => { readInit[s.id] = s.is_read; });
    setRead(readInit);
  }, [stories]);

  const navigate = useCallback((dir: 'prev' | 'next') => {
    if (dir === 'next' && index >= stories.length - 1) return;
    if (dir === 'prev' && index <= 0) return;

    setAnimDir(dir === 'next' ? 'left' : 'right');
    setVisible(false);

    setTimeout(() => {
      setIndex((i) => dir === 'next' ? i + 1 : i - 1);
      setAnimDir(null);
      setVisible(true);
    }, 180);
  }, [index, stories.length]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') navigate('next');
      if (e.key === 'ArrowLeft') navigate('prev');
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate]);

  // Mark as read on view
  useEffect(() => {
    if (current && !read[current.id]) {
      const timer = setTimeout(() => {
        setRead((r) => ({ ...r, [current.id]: true }));
        onRead(current.id);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [current, read, onRead]);

  function handleBookmark() {
    if (!current) return;
    const next = !bookmarked[current.id];
    setBookmarked((b) => ({ ...b, [current.id]: next }));
    onBookmark(current.id, next);
  }

  if (!current) return null;

  const isLast = index === stories.length - 1;
  const isFirst = index === 0;

  return (
    <div className="w-full">
      {/* Progress dots */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-1.5 items-center">
          {stories.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setAnimDir(i > index ? 'left' : 'right');
                setVisible(false);
                setTimeout(() => { setIndex(i); setAnimDir(null); setVisible(true); }, 180);
              }}
              title={`Story ${i + 1}`}
              className="transition-all duration-300 rounded-full flex items-center justify-center"
              style={{
                width: i === index ? 28 : 8,
                height: 8,
                backgroundColor: i === index ? 'var(--cheshire)' : 'var(--border)',
              }}
            />
          ))}
        </div>
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {index + 1} of {stories.length}
        </span>
      </div>

      {/* Card */}
      <div
        className="rounded-2xl border transition-all duration-200"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
          boxShadow: '0 1px 6px rgba(26,26,46,0.06)',
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateX(0)' : animDir === 'left' ? 'translateX(-16px)' : 'translateX(16px)',
        }}
      >
        <div className="p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-2 flex-wrap">
              {read[current.id] && (
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: '#F3F4F6', color: 'var(--text-muted)' }}
                >
                  Read
                </span>
              )}
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {timeAgo(current.published_at)}
              </span>
            </div>
            <button
              onClick={handleBookmark}
              className="p-1.5 rounded-lg transition-colors shrink-0"
              style={{ ':hover': { backgroundColor: 'var(--accent-light)' } } as React.CSSProperties}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--accent-light)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              {bookmarked[current.id] ? (
                <BookmarkCheck size={18} style={{ color: 'var(--accent)' }} />
              ) : (
                <Bookmark size={18} style={{ color: '#D1D5DB' }} />
              )}
            </button>
          </div>

          {/* Headline */}
          <h2
            className="text-xl font-semibold leading-snug mb-4"
            style={{ color: 'var(--text-primary)', lineHeight: '1.4' }}
          >
            {current.headline}
          </h2>

          {/* Summary */}
          <p
            className="text-base leading-relaxed mb-5"
            style={{ color: '#4B5563', lineHeight: '1.75' }}
          >
            {current.summary}
          </p>

          {/* Why it matters — Cheshire purple */}
          {current.why_it_matters && (
            <div
              className="rounded-xl px-4 py-3 mb-6"
              style={{
                backgroundColor: 'var(--cheshire-light)',
                borderLeft: '3px solid var(--cheshire)',
              }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--cheshire-dark)' }}
              >
                🐱 Why it matters
              </p>
              <p className="text-sm leading-relaxed" style={{ color: '#4C1D95' }}>
                {current.why_it_matters}
              </p>
            </div>
          )}

          {/* Sources */}
          {current.sources && current.sources.length > 0 && (
            <div>
              <p
                className="text-xs font-medium uppercase tracking-wide mb-2"
                style={{ color: 'var(--text-muted)' }}
              >
                Sources
              </p>
              <div className="flex flex-wrap gap-2">
                {current.sources.map((source, i) => (
                  <a
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
                    style={{
                      backgroundColor: 'var(--bg)',
                      color: '#374151',
                      border: '1px solid var(--border)',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = 'var(--accent-light)';
                      e.currentTarget.style.borderColor = 'var(--accent)';
                      e.currentTarget.style.color = 'var(--accent-dark)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = 'var(--bg)';
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.color = '#374151';
                    }}
                  >
                    {source.name}
                    <ExternalLink size={11} style={{ color: 'var(--text-muted)' }} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation — "Back" and "Hop →" */}
      <div className="flex items-center justify-between mt-5">
        <button
          onClick={() => navigate('prev')}
          disabled={isFirst}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
          style={{
            backgroundColor: isFirst ? 'transparent' : 'var(--bg-card)',
            color: isFirst ? '#D1D5DB' : 'var(--text-secondary)',
            border: '1px solid',
            borderColor: isFirst ? 'transparent' : 'var(--border)',
            cursor: isFirst ? 'not-allowed' : 'pointer',
          }}
        >
          <ChevronLeft size={15} />
          Back
        </button>

        <span className="text-xs" style={{ color: '#C4B5A0' }}>
          ← → to navigate
        </span>

        {isLast ? (
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
            style={{
              backgroundColor: 'var(--cheshire-light)',
              color: 'var(--cheshire)',
              border: '1px solid var(--cheshire-light)',
            }}
          >
            🎩 All caught up!
          </div>
        ) : (
          <button
            onClick={() => navigate('next')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={{
              backgroundColor: 'var(--accent)',
              color: '#FFFFFF',
              border: '1px solid var(--accent)',
              cursor: 'pointer',
            }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#D97706')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--accent)')}
          >
            Hop
            <span className="text-base">🐇</span>
          </button>
        )}
      </div>
    </div>
  );
}
