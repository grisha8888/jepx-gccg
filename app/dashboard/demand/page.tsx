'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// EPCO regions for demand data (9 main regions)
const EPCO_REGIONS = [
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

export default function DemandPage() {
  const [selectedRegions, setSelectedRegions] = React.useState<string[]>(['kyushu']);
  const [showCorrelation, setShowCorrelation] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Default date range: last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [startDate, setStartDate] = React.useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = React.useState(today.toISOString().split('T')[0]);

  const toggleRegion = (region: string) => {
    setSelectedRegions((prev) =>
      prev.includes(region)
        ? prev.filter((r) => r !== region)
        : [...prev, region]
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Regional Demand</h1>
          <p className="text-muted-foreground">
            View and compare regional electricity demand across EPCO areas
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
            Select date range and regions to compare
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Date Range */}
            <div className="flex flex-wrap gap-4">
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

              {/* Correlation Toggle */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Show Price Correlation:</label>
                <button
                  onClick={() => setShowCorrelation(!showCorrelation)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    showCorrelation
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {showCorrelation ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            {/* Region Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">Regions to Compare:</label>
              <div className="flex flex-wrap gap-2">
                {EPCO_REGIONS.map((region) => (
                  <button
                    key={region.value}
                    onClick={() => toggleRegion(region.value)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      selectedRegions.includes(region.value)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                  >
                    {region.label}
                  </button>
                ))}
              </div>
              {selectedRegions.length === 0 && (
                <p className="text-sm text-amber-600 mt-2">
                  Please select at least one region
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Demand Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Hourly Demand {selectedRegions.length > 0 && `- ${selectedRegions.map(r =>
              EPCO_REGIONS.find(region => region.value === r)?.label
            ).join(', ')}`}
          </CardTitle>
          <CardDescription>
            {showCorrelation
              ? 'Demand vs Price correlation view (dual Y-axis)'
              : 'Regional demand in MW over time'}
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
                  <path d="M7 16l4-8 4 8 4-4" />
                </svg>
                <p className="text-muted-foreground mb-2">Demand chart will display here</p>
                <p className="text-sm text-muted-foreground">
                  Import demand data via CSV to see regional consumption patterns
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Demand Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Peak Demand</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">--</div>
            <p className="text-xs text-muted-foreground">MW (Max across selected regions)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Demand</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">MW</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Min Demand</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">--</div>
            <p className="text-xs text-muted-foreground">MW (Valley period)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Peak Hour</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">Time of peak demand</p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Average Daily Profile</CardTitle>
          <CardDescription>
            Typical demand pattern by hour of day (averaged across selected date range)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-60 bg-muted/30 rounded-lg flex items-center justify-center border border-dashed">
            <div className="text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mx-auto text-muted-foreground mb-3"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-muted-foreground text-sm">
                24-hour demand profile chart
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Shows hours 0-23 on X-axis, demand (MW) on Y-axis
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Demand Data</CardTitle>
          <CardDescription>
            Hourly demand data for selected regions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Hour</th>
                  {selectedRegions.map((region) => (
                    <th key={region} className="text-right py-3 px-4 font-medium text-muted-foreground">
                      {EPCO_REGIONS.find(r => r.value === region)?.label} (MW)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={2 + selectedRegions.length} className="text-center py-8 text-muted-foreground">
                    No demand data available. Import data via CSV to see regional demand.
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
