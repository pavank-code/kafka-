import type { Metadata } from 'next';
import { Instrument_Serif, Newsreader, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const instrumentSerif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

const newsreader = Newsreader({
  weight: ['400', '500', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Open Atlas · Free Distributed Systems & High-Level Design Curriculum',
  description:
    'Complete, paywall-free distributed systems and high-level design curriculum for students: Kafka, rate limiters, distributed caches, key-value stores, distributed locks, and ID generators with interactive simulators.',
  openGraph: {
    title: 'Open Atlas · Free Distributed Systems & High-Level Design Curriculum',
    description:
      'Complete, paywall-free distributed systems curriculum with interactive architecture diagrams, deep dives, and interview prep.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Open Atlas · Free Distributed Systems Curriculum',
    description:
      'Complete, paywall-free distributed systems and system design deep dives for students.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
