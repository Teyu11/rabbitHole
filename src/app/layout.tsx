import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rabbit Hole',
  description: 'Go down the rabbit hole. Come back smarter.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
