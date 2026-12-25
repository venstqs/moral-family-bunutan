import type { Metadata, Viewport } from 'next';
import { Familjen_Grotesk, Shrikhand } from 'next/font/google';
import './globals.css';

const display = Shrikhand({ weight: '400', subsets: ['latin'], variable: '--font-display' });
const body = Familjen_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'Moral Family Bunutan',
  description: 'Pull a parol and find out who you are giving a gift to.',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#052B3F' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
