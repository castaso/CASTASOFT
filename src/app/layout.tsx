import type { Metadata } from 'next';
import { Barlow_Condensed, Inter, Newsreader, Oswald } from 'next/font/google';
import './globals.css';

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-sans',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-wordmark',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CASTASOFT - Enterprise Intelligence',
  description: 'Architecting the future. Navigate the systems of tomorrow.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${oswald.variable} ${inter.variable} ${barlowCondensed.variable} ${newsreader.variable}`}
    >
      <body className="m-0 h-screen w-screen overflow-hidden bg-[#e3e7ec] antialiased">
        {children}
      </body>
    </html>
  );
}
