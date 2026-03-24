import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Context Compression - OrkaJS Showcase',
  description: 'Autonomous context compression demonstration with OrkaJS',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
