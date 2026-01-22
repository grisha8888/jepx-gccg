'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TrendingUp, TrendingDown, Activity, DollarSign, BarChart3, Zap } from 'lucide-react';

// EPCO regions for Japan
const EPCO_REGIONS = [
  { value: 'kyushu', label: 'Kyushu' },
  { value: 'hokkaido', label: 'Hokkaido' },
  { value: 'tohoku', label: 'Tohoku' },
  { value: 'tokyo', label: 'Tokyo' },
  { value: 'chuubu', label: 'Chuubu' },
  { value: 'hokuriku', label: 'Hokuriku' },
  { value: 'kansai', label: 'Kansai' },
  { value: 'chuugoku', label: 'Chuugoku' },
  { value: 'shikoku', label: 'Shikoku' },
];

interface KpiStats {
  todaySpread: number | null;
  todaySpreadChange: number | null;
  avgSpread30d: number | null;
  avgDailyPnl: number | null;
  bestSimulationRoi: number | null;
  bestSimulationName: string | null;
  totalSimulations: number;
  dataAvailable: boolean;
}

interface KpiStatsProps {
  initialRegion?: string;
}

export function KpiStats({ initialRegion = 'kyushu' }: KpiStatsProps) {
  const [selectedRegion, setSelectedRegion] = React.useState(initialRegion);
  const [stats, setStats] = React.useState<KpiStats | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Update selectedRegion when initialRegion prop changes
  React.useEffect(() => {
    setSelectedRegion(initialRegion);
  }, [initialRegion]);

  React.useEffect(() => {
    async function fetchStats() {
      try {
        setIsLoading(true);
        setError(null);
        // Add dev mode header for development
        const headers: Record<string, string> = {};
        if (process.env.NODE_ENV === 'development') {
          headers['x-dev-mode'] = 'true';
        }
        const response = await fetch(`/api/dashboard/stats?region=${selectedRegion}`, { headers });

        if (!response.ok) {
          if (response.status === 401) {
            // Not authenticated, show empty state
            setStats({
              todaySpread: null,
              todaySpreadChange: null,
              avgSpread30d: null,
              avgDailyPnl: null,
              bestSimulationRoi: null,
              bestSimulationName: null,
              totalSimulations: 0,
              dataAvailable: false,
            });
            return;
          }
          throw new Error('Failed to fetch stats');
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        // Show empty state on error
        setStats({
          todaySpread: null,
          todaySpreadChange: null,
          avgSpread30d: null,
          avgDailyPnl: null,
          bestSimulationRoi: null,
          bestSimulationName: null,
          totalSimulations: 0,
          dataAvailable: false,
        });
      } finally {
        setIsLoading(false);
      }
    }

    fetchStats();
  }, [selectedRegion]);

  const formatCurrency = (value: number | null) => {
    if (value === null) return '---';
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: 'JPY',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercent = (value: number | null) => {
    if (value === null) return '---';
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

  const formatSpread = (value: number | null) => {
    if (value === null) return '---';
    return `${formatCurrency(value)}/MWh`;
  };

  return (
    <div className="space-y-6">
      {/* Region Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Market Overview</h2>
        <Select value={selectedRegion} onValueChange={setSelectedRegion}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select region" />
          </SelectTrigger>
          <SelectContent>
            {EPCO_REGIONS.map((region) => (
              <SelectItem key={region.value} value={region.value}>
                {region.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Today's Spread */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Spread</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {formatSpread(stats?.todaySpread ?? null)}
                </div>
                {stats?.todaySpreadChange !== null && stats?.todaySpreadChange !== undefined && (
                  <p className={`text-xs flex items-center gap-1 ${
                    stats.todaySpreadChange >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stats.todaySpreadChange >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {formatPercent(stats.todaySpreadChange)} from yesterday
                  </p>
                )}
                {!stats?.dataAvailable && (
                  <p className="text-xs text-muted-foreground">No price data available</p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* 30-Day Average Spread */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">30-Day Avg Spread</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {formatSpread(stats?.avgSpread30d ?? null)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {EPCO_REGIONS.find(r => r.value === selectedRegion)?.label} region
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Average Daily P&L */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Daily P&L</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className={`text-2xl font-bold ${
                  (stats?.avgDailyPnl ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(stats?.avgDailyPnl ?? null)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats?.totalSimulations ?? 0} simulation{(stats?.totalSimulations ?? 0) !== 1 ? 's' : ''} run
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Best Simulation ROI */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Best Simulation ROI</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                <div className={`text-2xl font-bold ${
                  (stats?.bestSimulationRoi ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stats?.bestSimulationRoi !== null && stats?.bestSimulationRoi !== undefined ? formatPercent(stats.bestSimulationRoi) : '---'}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {stats?.bestSimulationName || 'No simulations yet'}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
