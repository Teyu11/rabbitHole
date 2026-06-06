'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push('/');
      router.refresh();
    } else {
      setError('Wrong password. Try again.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FAFAF8' }}>
      <div className="w-full max-w-sm px-6">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-3xl">🐇</span>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: '#1A1A2E' }}>
              Rabbit Hole
            </h1>
          </div>
          <p className="text-sm" style={{ color: '#6B7280' }}>
            Go down the rabbit hole. Come back smarter.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: error ? '#EF4444' : '#E5E7EB',
                color: '#1A1A2E',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#F59E0B')}
              onBlur={(e) => (e.target.style.borderColor = error ? '#EF4444' : '#E5E7EB')}
              autoFocus
            />
            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-3 rounded-xl text-sm font-medium text-white transition-all"
            style={{
              backgroundColor: loading || !password ? '#D1D5DB' : '#F59E0B',
              cursor: loading || !password ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Entering...' : 'Enter →'}
          </button>
        </form>
      </div>
    </div>
  );
}
