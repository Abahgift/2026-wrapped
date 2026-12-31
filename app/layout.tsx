import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: '2026 wrapped', description: 'A year in resources.' };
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
      </body>
    </html>
  );
}
