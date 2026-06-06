'use client';

import { useState, useEffect } from 'react';

const QUOTES = [
  '"We\'re all mad here." — Cheshire Cat',
  '"Curiouser and curiouser!" — Alice',
  '"Why, sometimes I\'ve believed as many as six impossible things before breakfast." — Red Queen',
  '"It takes all the running you can do, to keep in the same place." — Red Queen',
  '"Who in the world am I? Ah, that\'s the great puzzle!" — Alice',
  '"Begin at the beginning and go on till you come to the end: then stop." — King of Hearts',
];

interface CheshireCatLoaderProps {
  message?: string;
}

export default function CheshireCatLoader({ message = 'Gathering your stories…' }: CheshireCatLoaderProps) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quoteVisible, setQuoteVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteVisible(false);
      setTimeout(() => {
        setQuoteIdx((i) => (i + 1) % QUOTES.length);
        setQuoteVisible(true);
      }, 400);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 select-none">
      {/* Cheshire Cat Animation */}
      <div className="relative mb-8" style={{ width: 120, height: 120 }}>
        {/* Cat body — fades out */}
        <div
          className="absolute inset-0 flex items-center justify-center animate-cheshire-body"
          style={{ fontSize: 72 }}
        >
          😸
        </div>

        {/* Grin only — appears when cat fades */}
        <div
          className="absolute inset-0 flex items-center justify-center animate-cheshire-grin"
          style={{ fontSize: 40, letterSpacing: '0.15em' }}
        >
          <span style={{ color: '#8B5CF6', fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
            ‿‿‿
          </span>
        </div>
      </div>

      {/* Loading track */}
      <div className="relative mb-6" style={{ width: 240 }}>
        {/* Track background */}
        <div
          className="rounded-full overflow-hidden"
          style={{ height: 4, backgroundColor: '#E8DDD0', position: 'relative' }}
        >
          {/* Animated fill */}
          <div
            className="absolute left-0 top-0 h-full rounded-full animate-track-fill"
            style={{
              background: 'linear-gradient(90deg, #8B5CF6, #F59E0B)',
              width: '0%',
            }}
          />
        </div>

        {/* Tiny cat walking the track */}
        <div
          className="absolute animate-cat-walk"
          style={{
            top: -10,
            fontSize: 20,
            lineHeight: 1,
            transform: 'translateX(-50%)',
          }}
        >
          🐱
        </div>

        {/* Grin trail */}
        <div
          className="absolute animate-grin-slide"
          style={{
            top: -5,
            fontSize: 10,
            color: '#8B5CF6',
            fontFamily: 'Georgia, serif',
            transform: 'translateX(-50%)',
          }}
        >
          ‿
        </div>
      </div>

      {/* Loading message */}
      <p className="text-sm font-medium mb-3 text-center" style={{ color: '#1A1A2E' }}>
        {message}
      </p>

      {/* Rotating Wonderland quote */}
      <p
        className="text-xs text-center italic transition-opacity duration-400 max-w-xs"
        style={{
          color: '#8B5CF6',
          opacity: quoteVisible ? 1 : 0,
          transition: 'opacity 0.4s ease',
        }}
      >
        {QUOTES[quoteIdx]}
      </p>
    </div>
  );
}
