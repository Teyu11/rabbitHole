'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bookmark, LogOut, CalendarDays } from 'lucide-react';

interface Topic {
  id: string;
  name: string;
  slug: string;
}

interface NavProps {
  topics: Topic[];
  activeTopicId?: string;
}

export default function Nav({ topics, activeTopicId }: NavProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const isActive = (href: string) => pathname === href;

  return (
    <header
      className="sticky top-0 z-50"
      style={{ backgroundColor: 'var(--bg-nav)', borderBottom: '1px solid rgba(232,221,208,0.12)' }}
    >
      <div className="max-w-5xl mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          {/* Left: wordmark + topic tabs */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="text-xl animate-rabbit-hop inline-block">🐇</span>
              <span className="font-semibold text-sm tracking-tight" style={{ color: '#F5F0E8' }}>
                Rabbit Hole
              </span>
            </Link>

            {/* Topic tabs */}
            <nav className="flex items-center gap-1">
              {topics.map((topic) => {
                const active = activeTopicId === topic.id && (pathname === '/' || pathname.startsWith('/?'));
                return (
                  <Link
                    key={topic.id}
                    href={`/?topic=${topic.slug}`}
                    className="px-3 py-1.5 text-sm rounded-lg transition-all duration-200"
                    style={{
                      backgroundColor: active ? 'rgba(245,158,11,0.18)' : 'transparent',
                      color: active ? '#F59E0B' : 'rgba(232,221,208,0.6)',
                      fontWeight: active ? 500 : 400,
                    }}
                  >
                    {topic.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: nav icons */}
          <div className="flex items-center gap-1">
            {/* Weekly recap */}
            <Link
              href="/weekly"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={{
                backgroundColor: isActive('/weekly') ? 'rgba(139,92,246,0.2)' : 'transparent',
                color: isActive('/weekly') ? '#A78BFA' : 'rgba(232,221,208,0.55)',
                border: isActive('/weekly') ? '1px solid rgba(139,92,246,0.3)' : '1px solid transparent',
              }}
              title="Weekly Recap"
            >
              <CalendarDays size={14} />
              <span>This Week</span>
            </Link>

            <Link
              href="/saved"
              className="p-2 rounded-lg transition-colors"
              style={{ color: isActive('/saved') ? '#F59E0B' : 'rgba(232,221,208,0.45)' }}
              title="Saved"
            >
              <Bookmark size={17} />
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 rounded-lg transition-colors"
              style={{ color: 'rgba(232,221,208,0.4)' }}
              title="Log out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
