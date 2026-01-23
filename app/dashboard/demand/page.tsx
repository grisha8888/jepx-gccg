'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

// EPCO regions for demand data (9 main regions)
const EPCO_REGIONS = [
  { value: 'hokkaido', label: 'Hokkaido', color: '#3b82f6' },
  { value: 'tohoku', label: 'Tohoku', color: '#8b5cf6' },
  { value: 'tokyo', label: 'Tokyo', color: '#ef4444' },
  { value: 'chuubu', label: 'Chuubu', color: '#f97316' },
  { value: 'hokuriku', label: 'Hokuriku', color: '#eab308' },
  { value: 'kansai', label: 'Kansai', color: '#22c55e' },
  { value: 'chuugoku', label: 'Chuugoku', color: '#14b8a6' },
  { value: 'shikoku', label: 'Shikoku', color: '#06b6d4' },
  { value: 'kyushu', label: 'Kyushu', color: '#ec4899' },
];

interface DemandData {
  datetime: string;
  date: string;
  hour: number;
  [region: string]: string | number | null;
}

interface DemandStats {
  peakDemand: number | null;
  minDemand: number | null;
  avgDemand: number | null;
  peakHour: number | null;
}

interface HourlyProfile {
  hour: number;
  avgDemand: number;
}

interface PriceData {
  date: string;
  avgPrice: number | null;
}

export default function DemandPage() {
  const [selectedRegions, setSelectedRegions] = React.useState<string[]>(['kyushu']);
  const [showCorrelation, setShowCorrelation] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [demandData, setDemandData] = React.useState<DemandData[]>([]);
  const [priceData, setPriceData] = React.useState<PriceData[]>([]);
  const [stats, setStats] = React.useState<DemandStats>({
    peakDemand: null,
    minDemand: null,
    avgDemand: null,
    peakHour: null,
  });
  const [hourlyProfile, setHourlyProfile] = React.useState<HourlyProfile[]>([]);

  // Default date range: use last month of available data (March-April 2023)
  // Data covers 2016-04-01 to 2023-04-02
  const [startDate, setStartDate] = React.useState('2023-03-01');
  const [endDate, setEndDate] = React.useState('2023-04-02');

  const toggleRegion = (region: string) => {
    setSelectedRegions((prev) =>
      prev.includes(region)
        ? prev.filter((r) => r !== region)
        : [...prev, region]
    );
  };

  // Fetch demand data when filters change
  React.useEffect(() => {
    const fetchDemandData = async () => {
      if (selectedRegions.length === 0) {
        setDemandData([]);
        setStats({ peakDemand: null, minDemand: null, avgDemand: null, peakHour: null });
        setHourlyProfile([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          regions: selectedRegions.join(','),
          startDate,
          endDate,
        });

        const response = await fetch(`/api/demand?${params}`);

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch demand data');
        }

        const result = await response.json();
        setDemandData(result.data || []);
        setStats(result.stats || { peakDemand: null, minDemand: null, avgDemand: null, peakHour: null });
        setHourlyProfile(result.hourlyProfile || []);
      } catch (err) {
        console.error('Error fetching demand data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch demand data');
        setDemandData([]);
        setStats({ peakDemand: null, minDemand: null, avgDemand: null, peakHour: null });
        setHourlyProfile([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDemandData();
  }, [selectedRegions, startDate, endDate]);

  // Fetch price data when correlation is enabled
  React.useEffect(() => {
    const fetchPriceData = async () => {
      if (!showCorrelation || selectedRegions.length === 0) {
        setPriceData([]);
        return;
      }

      try {
        // Use the first selected region for price data
        const region = selectedRegions[0];
        const params = new URLSearchParams({
          startDate,
          endDate,
          region,
          resolution: 'daily',
        });

        const response = await fetch(`/api/prices/spot?${params}`);
        if (response.ok) {
          const result = await response.json();
          setPriceData(result.data || []);
        }
      } catch (err) {
        console.error('Error fetching price data:', err);
        setPriceData([]);
      }
    };

    fetchPriceData();
  }, [showCorrelation, startDate, endDate, selectedRegions]);

  // Format the data for the chart - merge demand and price data
  const chartData = React.useMemo(() => {
    // Create a map of price data by date for easy lookup
    const priceMap = new Map<string, number>();
    priceData.forEach((p) => {
      const dateKey = new Date(p.date).toISOString().split('T')[0];
      if (p.avgPrice != null) {
        priceMap.set(dateKey, p.avgPrice);
      }
    });

    return demandData.map(d => {
      const dateKey = new Date(d.datetime).toISOString().split('T')[0];
      return {
        ...d,
        displayDate: new Date(d.datetime).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
        }),
        avgPrice: priceMap.get(dateKey) ?? null,
      };
    });
  }, [demandData, priceData]);

  // Format demand value
  const formatDemand = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '--';
    return value.toLocaleString();
  };

  // Format hour for display
  const formatHour = (hour: number | null) => {
    if (hour === null) return '--';
    return `${hour.toString().padStart(2, '0')}:00`;
  };

  // Handle CSV export
  const handleExportCSV = async () => {
    if (selectedRegions.length === 0) {
      setError('Please select at least one region to export');
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        regions: selectedRegions.join(','),
        startDate,
        endDate,
      });

      const response = await fetch(`/api/demand/export?${params}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to export data');
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `demand-data-${selectedRegions.join('-')}-${startDate}-${endDate}.csv`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Download the CSV file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error exporting CSV:', err);
      setError(err instanceof Error ? err.message : 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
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
        <Button variant="outline" onClick={handleExportCSV} disabled={isExporting || selectedRegions.length === 0}>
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
          {isExporting ? 'Exporting...' : 'Export to CSV'}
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
          ) : chartData.length === 0 ? (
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
                <p className="text-muted-foreground mb-2">No demand data available</p>
                <p className="text-sm text-muted-foreground">
                  Import demand data via CSV to see regional consumption patterns
                </p>
              </div>
            </div>
          ) : (
            <div className="h-80" data-testid="demand-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: showCorrelation ? 60 : 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 10 }}
                    interval="preserveStartEnd"
                    className="text-muted-foreground"
                  />
                  <YAxis
                    yAxisId="demand"
                    tick={{ fontSize: 12 }}
                    className="text-muted-foreground"
                    label={{
                      value: 'Demand (MW)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { textAnchor: 'middle' }
                    }}
                  />
                  {showCorrelation && (
                    <YAxis
                      yAxisId="price"
                      orientation="right"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      label={{
                        value: 'Price (¥/kWh)',
                        angle: 90,
                        position: 'insideRight',
                        style: { textAnchor: 'middle' }
                      }}
                    />
                  )}
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      if (name === 'avgPrice') {
                        return [`¥${value?.toFixed(2)}/kWh`, 'Avg Price'];
                      }
                      return [
                        `${value?.toLocaleString()} MW`,
                        EPCO_REGIONS.find(r => r.value === name)?.label || name
                      ];
                    }}
                    labelFormatter={(label) => label}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend
                    formatter={(value) => {
                      if (value === 'avgPrice') return 'Avg Price';
                      return EPCO_REGIONS.find(r => r.value === value)?.label || value;
                    }}
                  />
                  {selectedRegions.map((region) => {
                    const regionConfig = EPCO_REGIONS.find(r => r.value === region);
                    return (
                      <Line
                        key={region}
                        type="monotone"
                        dataKey={region}
                        stroke={regionConfig?.color || '#666'}
                        strokeWidth={2}
                        dot={false}
                        name={region}
                        yAxisId="demand"
                      />
                    );
                  })}
                  {showCorrelation && (
                    <Line
                      key="avg-price"
                      type="monotone"
                      dataKey="avgPrice"
                      stroke="#22c55e"
                      strokeWidth={2}
                      dot={false}
                      name="avgPrice"
                      yAxisId="price"
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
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
            <div className="text-2xl font-bold text-red-600">{formatDemand(stats.peakDemand)}</div>
            <p className="text-xs text-muted-foreground">MW (Max across selected regions)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Demand</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDemand(stats.avgDemand)}</div>
            <p className="text-xs text-muted-foreground">MW</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Min Demand</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatDemand(stats.minDemand)}</div>
            <p className="text-xs text-muted-foreground">MW (Valley period)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Peak Hour</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatHour(stats.peakHour)}</div>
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
          {hourlyProfile.length === 0 ? (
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
                  No data available for hourly profile
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Import demand data to see the 24-hour demand pattern
                </p>
              </div>
            </div>
          ) : (
            <div className="h-60" data-testid="hourly-profile-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyProfile} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(hour) => `${hour}:00`}
                    className="text-muted-foreground"
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    className="text-muted-foreground"
                    label={{
                      value: 'Avg Demand (MW)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { textAnchor: 'middle' }
                    }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value?.toLocaleString()} MW`, 'Avg Demand']}
                    labelFormatter={(hour) => `Hour: ${hour}:00`}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar
                    dataKey="avgDemand"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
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
                {demandData.length === 0 ? (
                  <tr>
                    <td colSpan={2 + selectedRegions.length} className="text-center py-8 text-muted-foreground">
                      No demand data available. Import data via CSV to see regional demand.
                    </td>
                  </tr>
                ) : (
                  demandData.slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">{row.date}</td>
                      <td className="text-right py-3 px-4">{formatHour(row.hour)}</td>
                      {selectedRegions.map((region) => (
                        <td key={region} className="text-right py-3 px-4 font-mono">
                          {formatDemand(row[region] as number | null)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {demandData.length > 100 && (
              <p className="text-center py-4 text-sm text-muted-foreground">
                Showing first 100 of {demandData.length} records
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
