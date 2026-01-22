'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  Area,
  ComposedChart,
} from 'recharts';
import { getDefaultRegion } from '@/lib/user-settings';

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

interface DailyPriceData {
  date: string;
  avgPrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  totalVolume: number | null;
}

interface PeriodPriceData {
  id: number;
  datetime: string;
  date: string;
  periodId: number;
  price: number | null;
  volume: number | null;
}

interface PriceStats {
  spread: number | null;
  average: number | null;
  min: number | null;
  max: number | null;
}

type SortField = 'date' | 'datetime' | 'avgPrice' | 'minPrice' | 'maxPrice' | 'totalVolume' | 'price' | 'volume';
type SortDirection = 'asc' | 'desc';

interface SortState {
  field: SortField;
  direction: SortDirection;
}

// Format date to user's local timezone
function formatLocalDateTime(dateStr: string | null | undefined, includeTime: boolean = false): string {
  if (!dateStr) return '--';
  try {
    const date = new Date(dateStr);
    if (includeTime) {
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export default function PricesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get initial values from URL or defaults
  const defaultRegion = React.useMemo(() => getDefaultRegion(), []);
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const initialRegion = searchParams.get('region') || defaultRegion;
  const initialStartDate = searchParams.get('startDate') || thirtyDaysAgo.toISOString().split('T')[0];
  const initialEndDate = searchParams.get('endDate') || today.toISOString().split('T')[0];
  const initialResolution = (searchParams.get('resolution') === '30min' ? '30min' : 'daily') as 'daily' | '30min';

  const [selectedRegion, setSelectedRegion] = React.useState(initialRegion);
  const [resolution, setResolution] = React.useState<'daily' | '30min'>(initialResolution);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [priceData, setPriceData] = React.useState<DailyPriceData[] | PeriodPriceData[]>([]);
  const [stats, setStats] = React.useState<PriceStats>({ spread: null, average: null, min: null, max: null });
  const [sort, setSort] = React.useState<SortState>({ field: 'date', direction: 'desc' });
  const [isMounted, setIsMounted] = React.useState(false);

  const [startDate, setStartDate] = React.useState(initialStartDate);
  const [endDate, setEndDate] = React.useState(initialEndDate);

  // Update URL when filters change
  const updateURL = React.useCallback((params: { region?: string; startDate?: string; endDate?: string; resolution?: string }) => {
    const newSearchParams = new URLSearchParams(searchParams.toString());

    if (params.region !== undefined) {
      newSearchParams.set('region', params.region);
    }
    if (params.startDate !== undefined) {
      newSearchParams.set('startDate', params.startDate);
    }
    if (params.endDate !== undefined) {
      newSearchParams.set('endDate', params.endDate);
    }
    if (params.resolution !== undefined) {
      newSearchParams.set('resolution', params.resolution);
    }

    const newURL = `${window.location.pathname}?${newSearchParams.toString()}`;
    router.replace(newURL);
  }, [searchParams, router]);

  // Load default region and set mounted
  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // Handle CSV export
  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams({
        region: selectedRegion,
        startDate,
        endDate,
        resolution,
      });

      const response = await fetch(`/api/prices/export?${params}`);

      if (!response.ok) {
        throw new Error('Failed to export data');
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `spot-prices-${selectedRegion}-${startDate}-${endDate}.csv`;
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

  // Update URL when region changes
  const handleRegionChange = React.useCallback((newRegion: string) => {
    setSelectedRegion(newRegion);
    updateURL({ region: newRegion });
  }, [updateURL]);

  // Update URL when resolution changes
  const handleResolutionChange = React.useCallback((newResolution: 'daily' | '30min') => {
    setResolution(newResolution);
    updateURL({ resolution: newResolution });
  }, [updateURL]);

  // Update URL when start date changes
  const handleStartDateChange = React.useCallback((newDate: string) => {
    setStartDate(newDate);
    updateURL({ startDate: newDate });
  }, [updateURL]);

  // Update URL when end date changes
  const handleEndDateChange = React.useCallback((newDate: string) => {
    setEndDate(newDate);
    updateURL({ endDate: newDate });
  }, [updateURL]);

  // Fetch price data when filters change
  React.useEffect(() => {
    const fetchPriceData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          region: selectedRegion,
          startDate,
          endDate,
          resolution,
        });

        const response = await fetch(`/api/prices/spot?${params}`);

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch price data');
        }

        const result = await response.json();
        setPriceData(result.data || []);

        // Calculate stats from the data
        if (result.data && result.data.length > 0) {
          if (resolution === 'daily') {
            const dailyData = result.data as DailyPriceData[];
            const validPrices = dailyData.filter(d => d.avgPrice !== null);
            if (validPrices.length > 0) {
              const avgPrices = validPrices.map(d => d.avgPrice!);
              const minPrices = validPrices.map(d => d.minPrice!);
              const maxPrices = validPrices.map(d => d.maxPrice!);

              const overallMin = Math.min(...minPrices);
              const overallMax = Math.max(...maxPrices);
              const overallAvg = avgPrices.reduce((a, b) => a + b, 0) / avgPrices.length;

              setStats({
                spread: overallMax - overallMin,
                average: overallAvg,
                min: overallMin,
                max: overallMax,
              });
            } else {
              setStats({ spread: null, average: null, min: null, max: null });
            }
          } else {
            const periodData = result.data as PeriodPriceData[];
            const validPrices = periodData.filter(d => d.price !== null).map(d => d.price!);
            if (validPrices.length > 0) {
              const min = Math.min(...validPrices);
              const max = Math.max(...validPrices);
              const avg = validPrices.reduce((a, b) => a + b, 0) / validPrices.length;

              setStats({
                spread: max - min,
                average: avg,
                min: min,
                max: max,
              });
            } else {
              setStats({ spread: null, average: null, min: null, max: null });
            }
          }
        } else {
          setStats({ spread: null, average: null, min: null, max: null });
        }
      } catch (err) {
        console.error('Error fetching price data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch price data');
        setPriceData([]);
        setStats({ spread: null, average: null, min: null, max: null });
      } finally {
        setIsLoading(false);
      }
    };

    fetchPriceData();
  }, [selectedRegion, startDate, endDate, resolution]);

  // Handle sort changes
  const handleSort = (field: SortField) => {
    setSort(prevSort => ({
      field,
      direction: prevSort.field === field && prevSort.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Sort the data
  const sortedData = React.useMemo(() => {
    if (!priceData || priceData.length === 0) return priceData;

    const dataCopy = [...priceData];
    const { field, direction } = sort;

    dataCopy.sort((a: any, b: any) => {
      let aVal = a[field];
      let bVal = b[field];

      // Handle null values
      if (aVal === null && bVal === null) return 0;
      if (aVal === null) return 1;
      if (bVal === null) return -1;

      // For date fields, convert to Date objects
      if (field === 'date' || field === 'datetime') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return dataCopy;
  }, [priceData, sort]);

  // Render sort icon
  const renderSortIcon = (field: SortField) => {
    if (sort.field !== field) {
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="inline-block ml-1 text-muted-foreground opacity-30"
        >
          <path d="m7 15 5 5 5-5" />
          <path d="m7 9 5-5 5 5" />
        </svg>
      );
    }

    return sort.direction === 'asc' ? (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="inline-block ml-1 text-primary"
      >
        <path d="m7 15 5 5 5-5" />
      </svg>
    ) : (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="inline-block ml-1 text-primary"
      >
        <path d="m7 9 5-5 5 5" />
      </svg>
    );
  };

  // Format the data for the chart
  const chartData = React.useMemo(() => {
    if (resolution === 'daily') {
      return (priceData as DailyPriceData[]).map(d => ({
        date: d.date,
        avgPrice: d.avgPrice,
        minPrice: d.minPrice,
        maxPrice: d.maxPrice,
        displayDate: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      }));
    } else {
      return (priceData as PeriodPriceData[]).map(d => ({
        datetime: d.datetime,
        price: d.price,
        periodId: d.periodId,
        displayDate: new Date(d.datetime).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
      }));
    }
  }, [priceData, resolution]);

  // Custom tooltip formatter
  const formatPrice = (value: number | null | undefined) => {
    if (value === null || value === undefined) return '--';
    return `${value.toFixed(2)}`;
  };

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
        <Button variant="outline" onClick={handleExportCSV} disabled={isExporting || priceData.length === 0}>
          {isExporting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
              Exporting...
            </>
          ) : (
            <>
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
            </>
          )}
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
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              />
            </div>

            {/* Region Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Region:</label>
              <select
                value={selectedRegion}
                onChange={(e) => handleRegionChange(e.target.value)}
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
                  onClick={() => handleResolutionChange('daily')}
                  className={`px-3 py-2 text-sm ${
                    resolution === 'daily'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-accent'
                  }`}
                >
                  Daily
                </button>
                <button
                  onClick={() => handleResolutionChange('30min')}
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

      {/* Price Chart */}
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
                  <path d="m19 9-5 5-4-4-3 3" />
                </svg>
                <p className="text-muted-foreground mb-2">No price data available</p>
                <p className="text-sm text-muted-foreground">
                  Import price data via CSV to see market trends
                </p>
              </div>
            </div>
          ) : (
            <div className="h-80" data-testid="price-chart">
              <ResponsiveContainer width="100%" height="100%">
                {resolution === 'daily' ? (
                  <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="displayDate"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      label={{
                        value: 'Price (JPY/kWh)',
                        angle: -90,
                        position: 'insideLeft',
                        style: { textAnchor: 'middle' }
                      }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value?.toFixed(2)} JPY/kWh`, '']}
                      labelFormatter={(label) => `Date: ${label}`}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="maxPrice"
                      fill="hsl(var(--destructive) / 0.1)"
                      stroke="none"
                      name="Max"
                    />
                    <Area
                      type="monotone"
                      dataKey="minPrice"
                      fill="hsl(var(--background))"
                      stroke="none"
                      name="Min Band"
                    />
                    <Line
                      type="monotone"
                      dataKey="avgPrice"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={false}
                      name="Average"
                    />
                    <Line
                      type="monotone"
                      dataKey="minPrice"
                      stroke="hsl(142.1 76.2% 36.3%)"
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      dot={false}
                      name="Min"
                    />
                    <Line
                      type="monotone"
                      dataKey="maxPrice"
                      stroke="hsl(var(--destructive))"
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      dot={false}
                      name="Max"
                    />
                  </ComposedChart>
                ) : (
                  <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="displayDate"
                      tick={{ fontSize: 10 }}
                      interval="preserveStartEnd"
                      className="text-muted-foreground"
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      label={{
                        value: 'Price (JPY/kWh)',
                        angle: -90,
                        position: 'insideLeft',
                        style: { textAnchor: 'middle' }
                      }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value?.toFixed(2)} JPY/kWh`, 'Price']}
                      labelFormatter={(label) => label}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="hsl(var(--primary))"
                      strokeWidth={1.5}
                      dot={false}
                      name="Price"
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Stats Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Price Spread</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(stats.spread)}</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(stats.average)}</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Min Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatPrice(stats.min)}</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Max Price</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatPrice(stats.max)}</div>
            <p className="text-xs text-muted-foreground">JPY/kWh</p>
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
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
                  <th
                    className="text-left py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort(resolution === '30min' ? 'datetime' : 'date')}
                  >
                    Date {renderSortIcon(resolution === '30min' ? 'datetime' : 'date')}
                  </th>
                  {resolution === '30min' && (
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Period</th>
                  )}
                  <th
                    className="text-right py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort(resolution === '30min' ? 'price' : 'avgPrice')}
                  >
                    {resolution === 'daily' ? 'Avg Price' : 'Price'} (JPY/kWh) {renderSortIcon(resolution === '30min' ? 'price' : 'avgPrice')}
                  </th>
                  {resolution === 'daily' && (
                    <>
                      <th
                        className="text-right py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                        onClick={() => handleSort('minPrice')}
                      >
                        Min (JPY/kWh) {renderSortIcon('minPrice')}
                      </th>
                      <th
                        className="text-right py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                        onClick={() => handleSort('maxPrice')}
                      >
                        Max (JPY/kWh) {renderSortIcon('maxPrice')}
                      </th>
                    </>
                  )}
                  <th
                    className="text-right py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort('totalVolume')}
                  >
                    Volume (MWh) {renderSortIcon('totalVolume')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedData.length === 0 ? (
                  <tr>
                    <td colSpan={resolution === 'daily' ? 5 : 4} className="text-center py-8 text-muted-foreground">
                      No price data available. Import data via CSV to see prices.
                    </td>
                  </tr>
                ) : resolution === 'daily' ? (
                  (sortedData as DailyPriceData[]).slice(0, 50).map((row, idx) => (
                    <tr key={idx} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">{formatLocalDateTime(row.date)}</td>
                      <td className="text-right py-3 px-4 font-mono">{formatPrice(row.avgPrice)}</td>
                      <td className="text-right py-3 px-4 font-mono text-green-600">{formatPrice(row.minPrice)}</td>
                      <td className="text-right py-3 px-4 font-mono text-red-600">{formatPrice(row.maxPrice)}</td>
                      <td className="text-right py-3 px-4 font-mono">
                        {row.totalVolume?.toLocaleString() ?? '--'}
                      </td>
                    </tr>
                  ))
                ) : (
                  (sortedData as PeriodPriceData[]).slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">{formatLocalDateTime(row.datetime, true)}</td>
                      <td className="text-right py-3 px-4">{row.periodId}</td>
                      <td className="text-right py-3 px-4 font-mono">{formatPrice(row.price)}</td>
                      <td className="text-right py-3 px-4 font-mono">
                        {row.volume?.toLocaleString() ?? '--'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {sortedData.length > (resolution === 'daily' ? 50 : 100) && (
              <p className="text-center py-4 text-sm text-muted-foreground">
                Showing first {resolution === 'daily' ? 50 : 100} of {sortedData.length} records
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
