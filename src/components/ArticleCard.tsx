'use client';

import { useState } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Eye } from 'lucide-react';
import type { Article } from '@/types';

interface ArticleCardProps {
  article: Article;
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

export default function ArticleCard({ article, onBookmark, onRead }: ArticleCardProps) {
  const [bookmarked, setBookmarked] = useState(article.is_bookmarked);
  const [read, setRead] = useState(article.is_read);

  function handleBookmark(e: React.MouseEvent) {
    e.preventDefault();
    const next = !bookmarked;
    setBookmarked(next);
    onBookmark(article.id, next);
  }

  function handleRead() {
    if (!read) {
      setRead(true);
      onRead(article.id);
    }
  }

  return (
    <article
      className={`bg-white rounded-2xl border transition-all duration-200 hover:shadow-md ${read ? 'opacity-60' : ''}`}
      style={{ borderColor: '#E5E7EB' }}
    >
      <div className="p-5">
        {/* Source + time */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}
            >
              {article.source_name}
            </span>
            <span className="text-xs" style={{ color: '#9CA3AF' }}>
              {timeAgo(article.published_at)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleBookmark}
              className="p-1.5 rounded-lg transition-colors hover:bg-amber-50"
              title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
            >
              {bookmarked ? (
                <BookmarkCheck size={16} style={{ color: '#F59E0B' }} />
              ) : (
                <Bookmark size={16} style={{ color: '#9CA3AF' }} />
              )}
            </button>
          </div>
        </div>

        {/* Title */}
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleRead}
          className="group block mb-3"
        >
          <h2
            className="font-semibold text-base leading-snug group-hover:text-amber-600 transition-colors"
            style={{ color: '#1A1A2E' }}
          >
            {article.title}
          </h2>
        </a>

        {/* Summary */}
        <p className="text-sm leading-relaxed mb-3" style={{ color: '#4B5563' }}>
          {article.summary}
        </p>

        {/* Why it matters */}
        {article.why_it_matters && (
          <div
            className="rounded-xl px-3 py-2.5 mb-4"
            style={{ backgroundColor: '#FFFBEB', borderLeft: '3px solid #F59E0B' }}
          >
            <p className="text-xs font-medium mb-0.5" style={{ color: '#92400E' }}>
              Why it matters
            </p>
            <p className="text-sm leading-relaxed" style={{ color: '#78350F' }}>
              {article.why_it_matters}
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleRead}
            className="flex items-center gap-1 text-xs font-medium transition-colors hover:opacity-70"
            style={{ color: '#F59E0B' }}
          >
            Read full article
            <ExternalLink size={12} />
          </a>

          {!read && (
            <button
              onClick={handleRead}
              className="flex items-center gap-1 text-xs transition-colors"
              style={{ color: '#9CA3AF' }}
            >
              <Eye size={12} />
              Mark read
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
