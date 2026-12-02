import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KODEZ Link-Unlock',
  description: 'Build. Automate. Scale. — Secure content unlock platform by KODEZ',
  robots: 'noindex, nofollow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-kodez-bg text-kodez-text antialiased">
        {children}
      </body>
    </html>
  );
}
