import type { Metadata } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './style.css';
export const metadata: Metadata = {
  title: '2026 wrapped',
  description: 'A year in resources.',
  openGraph: {
    title: '2026 wrapped',
    description: 'A year in resources.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: '2026 wrapped' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '2026 wrapped',
    description: 'A year in resources.',
    images: ['/og-image.png'],
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('wrapped-theme')==='light')document.documentElement.dataset.theme='light'}catch{}`,
          }}
        />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
