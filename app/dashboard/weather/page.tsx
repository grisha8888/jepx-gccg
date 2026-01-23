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
} from 'recharts';

// Cities for weather data based on app_spec.txt database schema
const WEATHER_CITIES = [
  { value: 'sapporo', label: 'Sapporo', region: 'Hokkaido' },
  { value: 'sendai', label: 'Sendai', region: 'Tohoku' },
  { value: 'tokyo', label: 'Tokyo', region: 'Tokyo' },
  { value: 'nagoya', label: 'Nagoya', region: 'Chuubu' },
  { value: 'kanazawa', label: 'Kanazawa', region: 'Hokuriku' },
  { value: 'osaka', label: 'Osaka', region: 'Kansai' },
  { value: 'hiroshima', label: 'Hiroshima', region: 'Chuugoku' },
  { value: 'matsuyama', label: 'Matsuyama', region: 'Shikoku' },
  { value: 'fukuoka', label: 'Fukuoka', region: 'Kyushu' },
];

interface WeatherData {
  date: string;
  [key: string]: string | number | null | undefined;
}

// Map cities to their EPCO regions for price data
const CITY_TO_REGION: Record<string, string> = {
  sapporo: 'hokkaido',
  sendai: 'tohoku',
  tokyo: 'tokyo',
  nagoya: 'chuubu',
  kanazawa: 'hokuriku',
  osaka: 'kansai',
  hiroshima: 'chuugoku',
  matsuyama: 'shikoku',
  fukuoka: 'kyushu',
};

interface PriceData {
  date: string;
  avgPrice: number | null;
}

export default function WeatherPage() {
  const [selectedCities, setSelectedCities] = React.useState<string[]>(['fukuoka']);
  const [showPriceCorrelation, setShowPriceCorrelation] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [weatherData, setWeatherData] = React.useState<WeatherData[]>([]);
  const [priceData, setPriceData] = React.useState<PriceData[]>([]);

  // Default date range: last 30 days of available data (ending Jan 22, 2026)
  // Weather data covers 1995-01-01 to 2026-01-22
  const [startDate, setStartDate] = React.useState('2025-12-23');
  const [endDate, setEndDate] = React.useState('2026-01-22');

  const toggleCity = (city: string) => {
    setSelectedCities((prev) =>
      prev.includes(city)
        ? prev.filter((c) => c !== city)
        : [...prev, city]
    );
  };

  // Fetch weather data when filters change
  React.useEffect(() => {
    const fetchWeatherData = async () => {
      if (selectedCities.length === 0) {
        setWeatherData([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          startDate,
          endDate,
          cities: selectedCities.join(','),
        });

        const response = await fetch(`/api/weather?${params}`);
        if (!response.ok) {
          throw new Error('Failed to fetch weather data');
        }

        const data = await response.json();
        setWeatherData(data);
      } catch (err) {
        console.error('Error fetching weather data:', err);
        setError('Failed to load weather data');
        setWeatherData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWeatherData();
  }, [startDate, endDate, selectedCities]);

  // Fetch price data when correlation is enabled
  React.useEffect(() => {
    const fetchPriceData = async () => {
      if (!showPriceCorrelation || selectedCities.length === 0) {
        setPriceData([]);
        return;
      }

      try {
        // Use the first selected city's region for price data
        const region = CITY_TO_REGION[selectedCities[0]] || 'tokyo';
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
  }, [showPriceCorrelation, startDate, endDate, selectedCities]);

  // Transform data for chart - merge weather and price data
  const chartData = React.useMemo(() => {
    // Create a map of price data by date for easy lookup
    const priceMap = new Map<string, number>();
    priceData.forEach((p) => {
      const dateStr = new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (p.avgPrice != null) {
        priceMap.set(dateStr, p.avgPrice);
      }
    });

    return weatherData.map((row) => {
      const dateStr = new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        ...row,
        date: dateStr,
        avgPrice: priceMap.get(dateStr) ?? null,
      };
    });
  }, [weatherData, priceData]);

  // Calculate stats
  const stats = React.useMemo(() => {
    if (weatherData.length === 0) {
      return { maxTemp: '--', minTemp: '--', avgTemp: '--', tempRange: '--' };
    }

    let allMaxTemps: number[] = [];
    let allMinTemps: number[] = [];

    weatherData.forEach((row) => {
      selectedCities.forEach((city) => {
        const cityKey = city.toLowerCase();
        const max = row[`${cityKey}Tmax`];
        const min = row[`${cityKey}Tmin`];
        if (max !== null && max !== undefined) allMaxTemps.push(Number(max));
        if (min !== null && min !== undefined) allMinTemps.push(Number(min));
      });
    });

    const maxTemp = Math.max(...allMaxTemps);
    const minTemp = Math.min(...allMinTemps);
    const avgTemp = (allMaxTemps.reduce((a, b) => a + b, 0) + allMinTemps.reduce((a, b) => a + b, 0)) / (allMaxTemps.length + allMinTemps.length);
    const tempRange = allMaxTemps.map((max, i) => max - allMinTemps[i]).reduce((a, b) => a + b, 0) / allMaxTemps.length;

    return {
      maxTemp: `${maxTemp.toFixed(1)}°C`,
      minTemp: `${minTemp.toFixed(1)}°C`,
      avgTemp: `${avgTemp.toFixed(1)}°C`,
      tempRange: `${tempRange.toFixed(1)}°C`,
    };
  }, [weatherData, selectedCities]);

  // Handle CSV export
  const handleExportCSV = async () => {
    if (selectedCities.length === 0) {
      setError('Please select at least one city to export');
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        cities: selectedCities.join(','),
        startDate,
        endDate,
      });

      const response = await fetch(`/api/weather/export?${params}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to export data');
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `weather-data-${selectedCities.join('-')}-${startDate}-${endDate}.csv`;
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

  // Color palette for cities
  const cityColors: Record<string, { max: string; min: string }> = {
    sapporo: { max: '#ef4444', min: '#3b82f6' },
    sendai: { max: '#f97316', min: '#6366f1' },
    tokyo: { max: '#eab308', min: '#8b5cf6' },
    nagoya: { max: '#22c55e', min: '#a855f7' },
    kanazawa: { max: '#14b8a6', min: '#ec4899' },
    osaka: { max: '#06b6d4', min: '#f43f5e' },
    hiroshima: { max: '#0ea5e9', min: '#f59e0b' },
    matsuyama: { max: '#6366f1', min: '#10b981' },
    fukuoka: { max: '#8b5cf6', min: '#f97316' },
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Weather Data</h1>
          <p className="text-muted-foreground">
            View temperature data by city and analyze weather impact on electricity prices
          </p>
        </div>
        <Button variant="outline" onClick={handleExportCSV} disabled={isExporting || selectedCities.length === 0}>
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
            Select date range and cities to view temperature data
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

              {/* Price Correlation Toggle */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Weather vs Price Analysis:</label>
                <button
                  onClick={() => setShowPriceCorrelation(!showPriceCorrelation)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    showPriceCorrelation
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {showPriceCorrelation ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            {/* City Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">Cities to Compare:</label>
              <div className="flex flex-wrap gap-2">
                {WEATHER_CITIES.map((city) => (
                  <button
                    key={city.value}
                    onClick={() => toggleCity(city.value)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      selectedCities.includes(city.value)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                    title={`${city.label} (${city.region})`}
                  >
                    {city.label}
                  </button>
                ))}
              </div>
              {selectedCities.length === 0 && (
                <p className="text-sm text-amber-600 mt-2">
                  Please select at least one city
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Temperature Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Temperature Data {selectedCities.length > 0 && `- ${selectedCities.map(c =>
              WEATHER_CITIES.find(city => city.value === c)?.label
            ).join(', ')}`}
          </CardTitle>
          <CardDescription>
            {showPriceCorrelation
              ? 'Temperature vs Price correlation analysis'
              : 'Max/Min temperature over time'}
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
                  <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
                </svg>
                <p className="text-muted-foreground mb-2">No weather data available</p>
                <p className="text-sm text-muted-foreground">
                  Import weather data via CSV to see temperature trends
                </p>
              </div>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: showPriceCorrelation ? 60 : 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    yAxisId="temp"
                    tick={{ fontSize: 12 }}
                    label={{
                      value: 'Temperature (°C)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { textAnchor: 'middle' }
                    }}
                  />
                  {showPriceCorrelation && (
                    <YAxis
                      yAxisId="price"
                      orientation="right"
                      tick={{ fontSize: 12 }}
                      label={{
                        value: 'Price (¥/kWh)',
                        angle: 90,
                        position: 'insideRight',
                        style: { textAnchor: 'middle' }
                      }}
                    />
                  )}
                  <Tooltip />
                  <Legend />
                  {/* Render max temperature lines */}
                  {selectedCities.map((city) => {
                    const cityKey = city.toLowerCase();
                    const cityLabel = WEATHER_CITIES.find(c => c.value === city)?.label || city;
                    const colors = cityColors[cityKey] || { max: '#ef4444', min: '#3b82f6' };
                    return (
                      <Line
                        key={`${cityKey}-tmax`}
                        type="monotone"
                        dataKey={`${cityKey}Tmax`}
                        stroke={colors.max}
                        strokeWidth={2}
                        dot={false}
                        name={`${cityLabel} Max`}
                        yAxisId="temp"
                      />
                    );
                  })}
                  {/* Render min temperature lines */}
                  {selectedCities.map((city) => {
                    const cityKey = city.toLowerCase();
                    const cityLabel = WEATHER_CITIES.find(c => c.value === city)?.label || city;
                    const colors = cityColors[cityKey] || { max: '#ef4444', min: '#3b82f6' };
                    return (
                      <Line
                        key={`${cityKey}-tmin`}
                        type="monotone"
                        dataKey={`${cityKey}Tmin`}
                        stroke={colors.min}
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        name={`${cityLabel} Min`}
                        yAxisId="temp"
                      />
                    );
                  })}
                  {/* Render price line when correlation is enabled */}
                  {showPriceCorrelation && (
                    <Line
                      key="avg-price"
                      type="monotone"
                      dataKey="avgPrice"
                      stroke="#22c55e"
                      strokeWidth={2}
                      dot={false}
                      name={`${WEATHER_CITIES.find(c => c.value === selectedCities[0])?.region || 'Region'} Avg Price`}
                      yAxisId="price"
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Temperature Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Max Temperature</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.maxTemp}</div>
            <p className="text-xs text-muted-foreground">Peak across selected cities</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Min Temperature</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.minTemp}</div>
            <p className="text-xs text-muted-foreground">Lowest across selected cities</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Temp</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgTemp}</div>
            <p className="text-xs text-muted-foreground">Mean temperature</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Temp Range</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.tempRange}</div>
            <p className="text-xs text-muted-foreground">Daily variation (avg)</p>
          </CardContent>
        </Card>
      </div>

      {/* Weather Impact Analysis */}
      {showPriceCorrelation && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Weather Impact on Prices</CardTitle>
            <CardDescription>
              Analysis of how temperature affects electricity prices in selected regions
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
                  <line x1="12" y1="20" x2="12" y2="10" />
                  <line x1="18" y1="20" x2="18" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="16" />
                </svg>
                <p className="text-muted-foreground text-sm">
                  Correlation analysis chart
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Shows temperature vs price correlation for each region
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Weather Data</CardTitle>
          <CardDescription>
            Daily max/min temperatures for selected cities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  {selectedCities.map((city) => (
                    <React.Fragment key={city}>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">
                        {WEATHER_CITIES.find(c => c.value === city)?.label} Max
                      </th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">
                        {WEATHER_CITIES.find(c => c.value === city)?.label} Min
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weatherData.length === 0 ? (
                  <tr>
                    <td colSpan={1 + selectedCities.length * 2} className="text-center py-8 text-muted-foreground">
                      No weather data available. Import data via CSV to see temperature records.
                    </td>
                  </tr>
                ) : (
                  weatherData.map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-background' : 'bg-muted/30'}>
                      <td className="py-3 px-4 font-medium">{new Date(row.date).toLocaleDateString()}</td>
                      {selectedCities.map((city) => {
                        const cityKey = city.toLowerCase();
                        const max = row[`${cityKey}Tmax`];
                        const min = row[`${cityKey}Tmin`];
                        return (
                          <React.Fragment key={city}>
                            <td className="text-right py-3 px-4">
                              {max !== null && max !== undefined ? `${Number(max).toFixed(1)}°C` : '--'}
                            </td>
                            <td className="text-right py-3 px-4">
                              {min !== null && min !== undefined ? `${Number(min).toFixed(1)}°C` : '--'}
                            </td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
