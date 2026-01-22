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

// Filter assets based on search query with safe string matching
function filterAssets(assets: any[], searchQuery: string): any[] {
  if (!searchQuery.trim()) {
    return assets;
  }

  const sanitizedQuery = sanitizeSearchInput(searchQuery).toLowerCase();
  if (!sanitizedQuery) {
    return assets;
  }

  return assets.filter((asset) => {
    const name = (asset.name || '').toLowerCase();
    const region = (asset.epcoRegion || '').toLowerCase();
    const powerCapacity = String(asset.powerCapacityMw || '');
    const energyCapacity = String(asset.energyCapacityMwh || '');

    return (
      name.includes(sanitizedQuery) ||
      region.includes(sanitizedQuery) ||
      powerCapacity.includes(sanitizedQuery) ||
      energyCapacity.includes(sanitizedQuery)
    );
  });
}

export default function AssetsPage() {
  const [assets, setAssets] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isDevMode, setIsDevMode] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');

  React.useEffect(() => {
    // Check if we're in dev mode
    if (typeof window !== 'undefined') {
      setIsDevMode(window.location.search.includes('dev=true'));
    }
  }, []);

  React.useEffect(() => {
    async function fetchAssets() {
      try {
        const devMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');
        const response = await fetch('/api/assets', {
          headers: devMode ? { 'x-dev-mode': 'true' } : {},
        });
        if (!response.ok) {
          if (response.status === 401) {
            setError('Please log in to view assets');
          } else {
            setError('Failed to load assets');
          }
          return;
        }
        const data = await response.json();
        setAssets(data.assets || []);
      } catch (err) {
        setError('Failed to load assets');
      } finally {
        setIsLoading(false);
      }
    }
    fetchAssets();
  }, []);

  // Filter assets based on search query
  const filteredAssets = filterAssets(assets, searchQuery);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Battery Assets</h1>
          <p className="text-muted-foreground">
            Manage your battery energy storage system configurations
          </p>
        </div>
        <Link href={`/dashboard/assets/new${isDevMode ? '?dev=true' : ''}`}>
          <Button>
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
              className="mr-2"
            >
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            Create New Asset
          </Button>
        </Link>
      </div>

      {/* Search Bar */}
      {!isLoading && !error && assets.length > 0 && (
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
            placeholder="Search assets by name, region, or capacity..."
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
          <CardContent className="flex flex-col items-center justify-center py-12">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground mb-4"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : assets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground mb-4"
            >
              <rect width="16" height="16" x="4" y="4" rx="2" />
              <rect width="6" height="6" x="9" y="9" rx="1" />
              <path d="M15 2v2" />
              <path d="M15 20v2" />
              <path d="M2 15h2" />
              <path d="M2 9h2" />
              <path d="M20 15h2" />
              <path d="M20 9h2" />
              <path d="M9 2v2" />
              <path d="M9 20v2" />
            </svg>
            <h3 className="text-lg font-medium text-foreground mb-2">No battery assets yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first battery asset configuration to start running simulations
            </p>
            <Link href={`/dashboard/assets/new${isDevMode ? '?dev=true' : ''}`}>
              <Button>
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
                  className="mr-2"
                >
                  <path d="M5 12h14" />
                  <path d="M12 5v14" />
                </svg>
                Create Your First Asset
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : filteredAssets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground mb-4"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <h3 className="text-lg font-medium text-foreground mb-2">No assets found</h3>
            <p className="text-muted-foreground text-center mb-4">
              No assets match your search "{searchQuery}"
            </p>
            <Button variant="outline" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map((asset) => (
            <Card key={asset.id} className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{asset.name}</CardTitle>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      asset.isActive
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {asset.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <CardDescription>{asset.epcoRegion} Region</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Power Capacity</span>
                    <span className="font-medium">{asset.powerCapacityMw} MW</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Energy Capacity</span>
                    <span className="font-medium">{asset.energyCapacityMwh} MWh</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Efficiency</span>
                    <span className="font-medium">
                      {(asset.roundTripEfficiency * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link href={`/dashboard/assets/${asset.id}${isDevMode ? '?dev=true' : ''}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      try {
                        const response = await fetch(`/api/assets/${asset.id}/duplicate`, {
                          method: 'POST',
                          headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
                        });
                        if (response.ok) {
                          // Reload assets
                          const assetsResponse = await fetch('/api/assets', {
                            headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
                          });
                          if (assetsResponse.ok) {
                            const data = await assetsResponse.json();
                            setAssets(data.assets || []);
                          }
                        } else {
                          console.error('Failed to duplicate asset');
                        }
                      } catch (err) {
                        console.error('Error duplicating asset:', err);
                      }
                    }}
                    title="Duplicate asset"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                    </svg>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
