import * as React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth-utils';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Check authentication - redirect to login if not authenticated
  const session = await getSession();

  if (!session) {
    redirect('/');
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Simple header for now - will be enhanced with auth later */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold">JEPX Shadow Trading</h1>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <a href="/dashboard" className="hover:text-primary transition-colors">
              Dashboard
            </a>
            <a href="/dashboard/prices" className="hover:text-primary transition-colors text-muted-foreground">
              Prices
            </a>
            <a href="/dashboard/assets" className="hover:text-primary transition-colors text-muted-foreground">
              Assets
            </a>
            <a href="/dashboard/strategies" className="hover:text-primary transition-colors text-muted-foreground">
              Strategies
            </a>
            <a href="/dashboard/simulations" className="hover:text-primary transition-colors text-muted-foreground">
              Simulations
            </a>
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main>{children}</main>
    </div>
  );
}
