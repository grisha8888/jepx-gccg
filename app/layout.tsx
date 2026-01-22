import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { SessionActivityProvider } from '@/components/session-provider';
import { ThemeProvider } from '@/components/theme-provider';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'JEPX Shadow Trading',
  description: 'Battery energy storage arbitrage simulation for JEPX wholesale electricity market',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <ThemeProvider defaultTheme="system" storageKey="jepx-theme">
          <SessionActivityProvider>
            {children}
            <Toaster />
          </SessionActivityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
