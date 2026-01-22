'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

// Sanitize search input to prevent regex special characters from causing issues
function sanitizeSearchInput(input: string): string {
  // Remove potentially dangerous characters but preserve safe ones for search
  // This prevents regex injection while allowing most special characters
  return input.replace(/[\x00-\x1F\x7F]/g, ''); // Remove control characters
}

// Filter strategies based on search query with safe string matching
function filterStrategies(strategies: any[], searchQuery: string): any[] {
  if (!searchQuery.trim()) {
    return strategies;
  }

  const sanitizedQuery = sanitizeSearchInput(searchQuery).toLowerCase();
  if (!sanitizedQuery) {
    return strategies;
  }

  return strategies.filter((strategy) => {
    const name = (strategy.name || '').toLowerCase();
    const description = (strategy.description || '').toLowerCase();
    const type = (strategy.strategy_type || '').toLowerCase();
    const minSpread = String(strategy.min_spread_threshold || '');
    const maxCycles = String(strategy.max_cycles_per_day || '');

    return (
      name.includes(sanitizedQuery) ||
      description.includes(sanitizedQuery) ||
      type.includes(sanitizedQuery) ||
      minSpread.includes(sanitizedQuery) ||
      maxCycles.includes(sanitizedQuery)
    );
  });
}

// Placeholder for strategies list - will be replaced with real data in future features
export default function StrategiesPage() {
  const [strategies, setStrategies] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');

  // Check if we're in dev mode (URL has dev=true)
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

  React.useEffect(() => {
    async function fetchStrategies() {
      try {
        const response = await fetch('/api/strategies');
        if (response.ok) {
          const data = await response.json();
          setStrategies(data.strategies || []);
        } else if (response.status === 401) {
          setError('Please log in to view strategies');
        } else {
          setError('Failed to load strategies');
        }
      } catch (err) {
        setError('Failed to load strategies');
      } finally {
        setIsLoading(false);
      }
    }
    fetchStrategies();
  }, []);

  // Filter strategies based on search query
  const filteredStrategies = filterStrategies(strategies, searchQuery);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Trading Strategies</h1>
          <p className="text-muted-foreground mt-1">
            Manage your BESS trading strategies for arbitrage simulations
          </p>
        </div>
        <Link href={`/dashboard/strategies/new${isDevMode ? '?dev=true' : ''}`}>
          <Button className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create New Strategy
          </Button>
        </Link>
      </div>

      {/* Search Bar */}
      {!isLoading && !error && strategies.length > 0 && (
        <div className="relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <Input
            type="text"
            placeholder="Search strategies by name, type, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-destructive">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      ) : strategies.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-muted-foreground">
                <path d="M12 2v4" />
                <path d="m6.8 14-3.5 2" />
                <path d="m20.7 16-3.5-2" />
                <path d="M6.8 10 3.3 8" />
                <path d="m20.7 8-3.5 2" />
                <path d="m9 22 3-8 3 8" />
                <path d="M8 22h8" />
                <path d="M12 6a2 2 0 0 0 0-4c-1.1 0-2 .9-2 2 0 1.1.9 2 2 2Z" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No Strategies Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first trading strategy to start running simulations.
              </p>
              <Link href={`/dashboard/strategies/new${isDevMode ? '?dev=true' : ''}`}>
                <Button>Create Your First Strategy</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : filteredStrategies.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-muted-foreground">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No strategies found</h3>
              <p className="text-muted-foreground mb-4">
                No strategies match your search "{searchQuery}"
              </p>
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                Clear Search
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredStrategies.map((strategy) => (
            <Card key={strategy.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{strategy.name}</CardTitle>
                    <CardDescription>{strategy.description || 'No description'}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      strategy.is_active
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {strategy.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <span className="ml-2 font-medium">{strategy.strategy_type}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Min Spread:</span>
                    <span className="ml-2 font-medium">{strategy.min_spread_threshold} JPY/MWh</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Max Cycles/Day:</span>
                    <span className="ml-2 font-medium">{strategy.max_cycles_per_day}</span>
                  </div>
                  <div className="flex justify-end">
                    <Link href={`/dashboard/strategies/${strategy.id}${isDevMode ? '?dev=true' : ''}`}>
                      <Button variant="outline" size="sm">View Details</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
