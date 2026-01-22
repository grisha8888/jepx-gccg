'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

// Status badge colors
function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</Badge>;
    case 'running':
      return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Running</Badge>;
    case 'pending':
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Pending</Badge>;
    case 'failed':
      return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Failed</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

// Format currency
function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  const absValue = Math.abs(value);
  const prefix = value < 0 ? '-' : value > 0 ? '+' : '';
  return `${prefix}¥${absValue.toLocaleString('ja-JP', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

// Format date
function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Format chart date
function formatChartDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ja-JP', {
    month: 'short',
    day: 'numeric',
  });
}

interface SimulationData {
  id: number;
  name: string;
  status: string;
  netPnl: number | null;
  startDate: string;
  endDate: string;
  totalRevenue: number | null;
  totalCost: number | null;
  totalCycles: number | null;
  avgDailyPnl: number | null;
  batteryAssetId: number;
  strategyId: number;
  batteryAssetName: string;
  batteryAsset: {
    id: number;
    name: string;
    epcoRegion: string;
    powerCapacityMw: number;
    energyCapacityMwh: number;
    roundTripEfficiency: number;
  };
  strategyName: string;
  strategy: {
    id: number;
    name: string;
    description: string | null;
    strategyType: string;
  };
  dailyResults: Array<{
    id: number;
    simulationId: number;
    date: string;
    chargeRevenue: number;
    dischargeRevenue: number;
    degradationCost: number;
    netPnl: number;
    cyclesUsed: number;
    avgChargePrice: number;
    avgDischargePrice: number;
    peakSpread: number;
  }>;
}

export default function CompareSimulationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sim1Id = searchParams.get('sim1');
  const sim2Id = searchParams.get('sim2');

  const [sim1, setSim1] = React.useState<SimulationData | null>(null);
  const [sim2, setSim2] = React.useState<SimulationData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function fetchSimulations() {
      if (!sim1Id || !sim2Id) {
        setError('Two simulation IDs are required for comparison');
        setIsLoading(false);
        return;
      }

      try {
        const [response1, response2] = await Promise.all([
          fetch(`/api/simulations/${sim1Id}`),
          fetch(`/api/simulations/${sim2Id}`),
        ]);

        if (!response1.ok || !response2.ok) {
          setError('Failed to load one or both simulations');
          setIsLoading(false);
          return;
        }

        const data1 = await response1.json();
        const data2 = await response2.json();

        setSim1(data1.simulation);
        setSim2(data2.simulation);
      } catch (err) {
        setError('Failed to load simulations');
      } finally {
        setIsLoading(false);
      }
    }

    fetchSimulations();
  }, [sim1Id, sim2Id]);

  // Prepare comparison chart data
  const comparisonData = React.useMemo(() => {
    if (!sim1?.dailyResults || !sim2?.dailyResults) return [];

    // Create a map of all dates from both simulations
    const dateMap = new Map<string, { sim1Pnl?: number; sim2Pnl?: number }>();

    sim1.dailyResults.forEach((day) => {
      dateMap.set(day.date, { sim1Pnl: day.netPnl });
    });

    sim2.dailyResults.forEach((day) => {
      const existing = dateMap.get(day.date) || {};
      dateMap.set(day.date, { ...existing, sim2Pnl: day.netPnl });
    });

    // Convert to array and sort by date
    return Array.from(dateMap.entries())
      .map(([date, pnl]) => ({
        date: formatChartDate(date),
        fullDate: date,
        sim1Pnl: pnl.sim1Pnl ?? 0,
        sim2Pnl: pnl.sim2Pnl ?? 0,
        diff: (pnl.sim2Pnl ?? 0) - (pnl.sim1Pnl ?? 0),
      }))
      .sort((a, b) => a.fullDate.localeCompare(b.fullDate));
  }, [sim1, sim2]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !sim1 || !sim2) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/simulations">
          <Button variant="ghost" className="gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to Simulations
          </Button>
        </Link>
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <p>{error || 'Select two simulations to compare'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard/simulations">
            <Button variant="ghost" className="gap-2 h-auto p-0 -ml-2 mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Simulations
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-foreground">Compare Simulations</h1>
          <p className="text-muted-foreground">
            Side-by-side comparison of simulation results
          </p>
        </div>
      </div>

      {/* Simulation Headers */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">{sim1.name}</CardTitle>
              {getStatusBadge(sim1.status)}
            </div>
            <CardDescription>
              {formatDate(sim1.startDate)} - {formatDate(sim1.endDate)}
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">{sim2.name}</CardTitle>
              {getStatusBadge(sim2.status)}
            </div>
            <CardDescription>
              {formatDate(sim2.startDate)} - {formatDate(sim2.endDate)}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      {/* Asset and Strategy Comparison */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Asset & Strategy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Asset</span>
              <span className="font-medium">{sim1.batteryAssetName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Strategy</span>
              <span className="font-medium">{sim1.strategyName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium capitalize">{sim1.strategy.strategyType.replace('_', ' ')}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Asset & Strategy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Asset</span>
              <span className="font-medium">{sim2.batteryAssetName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Strategy</span>
              <span className="font-medium">{sim2.strategyName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium capitalize">{sim2.strategy.strategyType.replace('_', ' ')}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key Metrics Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Key Metrics Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Net P&L */}
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-right font-medium">{formatCurrency(sim1.netPnl)}</div>
              <div className="text-center text-sm text-muted-foreground">Net P&L</div>
              <div className="text-left font-medium">{formatCurrency(sim2.netPnl)}</div>
            </div>

            {/* Total Revenue */}
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-right font-medium text-green-600 dark:text-green-400">
                {formatCurrency(sim1.totalRevenue)}
              </div>
              <div className="text-center text-sm text-muted-foreground">Total Revenue</div>
              <div className="text-left font-medium text-green-600 dark:text-green-400">
                {formatCurrency(sim2.totalRevenue)}
              </div>
            </div>

            {/* Total Cost */}
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-right font-medium text-red-600 dark:text-red-400">
                {formatCurrency(sim1.totalCost)}
              </div>
              <div className="text-center text-sm text-muted-foreground">Total Cost</div>
              <div className="text-left font-medium text-red-600 dark:text-red-400">
                {formatCurrency(sim2.totalCost)}
              </div>
            </div>

            {/* Total Cycles */}
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-right font-medium">
                {sim1.totalCycles != null ? Number(sim1.totalCycles).toFixed(1) : '-'}
              </div>
              <div className="text-center text-sm text-muted-foreground">Total Cycles</div>
              <div className="text-left font-medium">
                {sim2.totalCycles != null ? Number(sim2.totalCycles).toFixed(1) : '-'}
              </div>
            </div>

            {/* Average Daily P&L */}
            <div className="grid grid-cols-3 gap-4 items-center">
              <div className="text-right font-medium">{formatCurrency(sim1.avgDailyPnl)}</div>
              <div className="text-center text-sm text-muted-foreground">Avg Daily P&L</div>
              <div className="text-left font-medium">{formatCurrency(sim2.avgDailyPnl)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily P&L Comparison Chart */}
      {comparisonData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Daily P&L Comparison</CardTitle>
            <CardDescription>
              Side-by-side daily P&L for both simulations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval="preserveStartEnd"
                  className="text-muted-foreground"
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis className="text-muted-foreground" stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Legend />
                <Bar dataKey="sim1Pnl" name={sim1.name} fill="hsl(var(--primary))" opacity={0.8} />
                <Bar dataKey="sim2Pnl" name={sim2.name} fill="hsl(var(--success))" opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Performance Difference */}
      {comparisonData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Performance Difference</CardTitle>
            <CardDescription>
              Daily difference in P&L ({sim2.name} - {sim1.name})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval="preserveStartEnd"
                  className="text-muted-foreground"
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis className="text-muted-foreground" stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="diff"
                  name="Difference"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Summary Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Days Compared</span>
              <span className="font-medium">{comparisonData.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Overall Difference</span>
              <span className={`font-medium ${
                (sim2.netPnl || 0) > (sim1.netPnl || 0)
                  ? 'text-green-600 dark:text-green-400'
                  : (sim2.netPnl || 0) < (sim1.netPnl || 0)
                    ? 'text-red-600 dark:text-red-400'
                    : ''
              }`}>
                {formatCurrency((sim2.netPnl || 0) - (sim1.netPnl || 0))}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Better Performing</span>
              <span className="font-medium">
                {(sim2.netPnl || 0) > (sim1.netPnl || 0) ? sim2.name : sim1.name}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
