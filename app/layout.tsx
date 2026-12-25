import type { Metadata, Viewport } from 'next';
import { Bowlby_One, Familjen_Grotesk, Gochi_Hand } from 'next/font/google';
import './globals.css';

const display = Bowlby_One({ weight: '400', subsets: ['latin'], variable: '--font-display' });
const body = Familjen_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' });
const hand = Gochi_Hand({ weight: '400', subsets: ['latin'], variable: '--font-hand' });

export const metadata: Metadata = {
  title: 'Moral Family Bunutan',
  description: 'Pull a tab and find out who you are giving a gift to.',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#C4E8D6' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
