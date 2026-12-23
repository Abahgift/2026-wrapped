import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: '2026 wrapped', description: 'A year in resources.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
