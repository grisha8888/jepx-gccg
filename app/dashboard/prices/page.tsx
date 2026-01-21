'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// EPCO regions for filtering
const EPCO_REGIONS = [
  { value: 'system', label: 'System' },
  { value: 'hokkaido', label: 'Hokkaido' },
  { value: 'tohoku', label: 'Tohoku' },
  { value: 'tokyo', label: 'Tokyo' },
  { value: 'chuubu', label: 'Chuubu' },
  { value: 'hokuriku', label: 'Hokuriku' },
  { value: 'kansai', label: 'Kansai' },
  { value: 'chuugoku', label: 'Chuugoku' },
  { value: 'shikoku', label: 'Shikoku' },
  { value: 'kyushu', label: 'Kyushu' },
];

export default function PricesPage() {
  const [selectedRegion, setSelectedRegion] = React.useState('kyushu');
  const [resolution, setResolution] = React.useState<'daily' | '30min'>('daily');
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Default date range: last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [startDate, setStartDate] = React.useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = React.useState(today.toISOString().split('T')[0]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Spot Prices</h1>
          <p className="text-muted-foreground">
            Explore JEPX wholesale electricity spot prices by region and date range
          </p>
        </div>
        <Button variant="outline">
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
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Export to CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
          <CardDescription>
            Select date range, region, and resolution
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {/* Date Range Picker */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              />
            </div>

            {/* Region Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Region:</label>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              >
                {EPCO_REGIONS.map((region) => (
                  <option key={region.value} value={region.value}>
                    {region.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Resolution Toggle */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Resolution:</label>
              <div className="flex rounded-md border">
                <button
                  onClick={() => setResolution('daily')}
                  className={`px-3 py-2 text-sm ${
                    resolution === 'daily'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-accent'
                  }`}
                >
                  Daily
                </button>
                <button
                  onClick={() => setResolution('30min')}
                  className={`px-3 py-2 text-sm ${
                    resolution === '30min'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-accent'
                  }`}
                >
                  30-min
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Price Chart Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Price Chart - {EPCO_REGIONS.find(r => r.value === selectedRegion)?.label}
          </CardTitle>
          <CardDescription>
            {resolution === 'daily' ? 'Daily average' : '30-minute interval'} prices from {startDate} to {endDate}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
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
            </div>
          ) : (
            <div className="h-80 bg-muted/30 rounded-lg flex items-center justify-center border border-dashed">
              <div className="text-center">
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
                  className="mx-auto text-muted-foreground mb-4"
                >
                  <path d="M3 3v18h18" />
                  <path d="m19 9-5 5-4-4-3 3" />
                </svg>
                <p className="text-muted-foreground mb-2">Price chart will display here</p>
                <p className="text-sm text-muted-foreground">
                  Import price data via CSV to see market trends
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Stats Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Today's Spread</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Min Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">--</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Max Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">--</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
      </div>

      {/* Data Table Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Price Data</CardTitle>
          <CardDescription>
            Detailed price data with sorting and filtering
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Period</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Price (JPY/kWh)</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Volume (MWh)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={4} className="text-center py-8 text-muted-foreground">
                    No price data available. Import data via CSV to see prices.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
