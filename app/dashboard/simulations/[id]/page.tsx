'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import { DispatchScheduleHeatmap } from '@/components/dispatch-schedule-heatmap';
import { useToast } from '@/components/ui/use-toast';

// Status badge colors based on simulation status
function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</Badge>;
    case 'running':
      return (
        <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 animate-pulse">
          <span className="inline-flex items-center gap-1">
            <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Running
          </span>
        </Badge>
      );
    case 'pending':
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Pending</Badge>;
    case 'failed':
      return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Failed</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

// Format currency for P&L display
function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  const absValue = Math.abs(value);
  const prefix = value < 0 ? '-' : value > 0 ? '+' : '';
  return `${prefix}¥${absValue.toLocaleString('ja-JP', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

// Format date for display
function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Format date for chart (shorter)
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
  createdAt: string;
  completedAt: string | null;
  totalRevenue: number | null;
  totalCost: number | null;
  totalCycles: number | null;
  avgDailyPnl: number | null;
  resultSummary: any;
  aiExplanation: string | null;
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
    dispatchSchedule: any;
    aiReasoning: string | null;
  }>;
}

export default function SimulationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const simulationId = params.id as string;
  const { toast } = useToast();

  const [simulation, setSimulation] = React.useState<SimulationData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [isRerunning, setIsRerunning] = React.useState(false);

  React.useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    async function fetchSimulation() {
      try {
        const response = await fetch(`/api/simulations/${simulationId}`);
        if (response.ok) {
          const data = await response.json();
          setSimulation(data.simulation);

          // If simulation is running, poll for updates every 2 seconds
          if (data.simulation.status === 'running' && !intervalId) {
            intervalId = setInterval(fetchSimulation, 2000);
          } else if (data.simulation.status !== 'running' && intervalId) {
            // Stop polling when simulation completes or fails
            clearInterval(intervalId);
            intervalId = null;
          }
        } else if (response.status === 401) {
          setError('Please log in to view simulation results');
        } else if (response.status === 404) {
          setError('Simulation not found');
        } else {
          setError('Failed to load simulation');
        }
      } catch (err) {
        setError('Failed to load simulation');
      } finally {
        setIsLoading(false);
      }
    }

    fetchSimulation();

    // Cleanup interval on unmount
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [simulationId]);

  const handleDelete = async () => {
    if (!simulation) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/simulations/${simulationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: 'Simulation deleted',
          description: `${simulation.name} has been successfully deleted`,
        });
        // Preserve dev parameter if present
        const isDevMode = new URLSearchParams(window.location.search).has('dev');
        router.push(isDevMode ? '/dashboard/simulations?dev=true' : '/dashboard/simulations');
      } else {
        toast({
          variant: 'destructive',
          title: 'Delete failed',
          description: 'Failed to delete simulation. Please try again.',
        });
        setError('Failed to delete simulation');
        setIsDeleting(false);
        setShowDeleteConfirm(false);
      }
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: 'Failed to delete simulation. Please try again.',
      });
      setError('Failed to delete simulation');
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/simulations/${simulationId}?format=csv`);
      if (response.ok) {
        // Get the CSV content
        const csvContent = await response.text();
        // Extract filename from Content-Disposition header
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = `simulation-${simulationId}.csv`;
        if (contentDisposition) {
          const match = contentDisposition.match(/filename="(.+)"/);
          if (match && match[1]) {
            filename = match[1];
          }
        }
        // Create a blob and download
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Failed to export simulation');
      }
    } catch (err) {
      console.error('Failed to export simulation:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleRerun = async () => {
    if (!simulation) return;

    setIsRerunning(true);
    try {
      const response = await fetch(`/api/simulations/${simulationId}/rerun`, {
        method: 'POST',
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: 'Simulation re-run created',
          description: data.message || 'A new simulation has been created with the same parameters.',
        });
        // Preserve dev parameter if present
        const isDevMode = new URLSearchParams(window.location.search).has('dev');
        router.push(isDevMode ? '/dashboard/simulations?dev=true' : '/dashboard/simulations');
      } else {
        const errorData = await response.json();
        toast({
          variant: 'destructive',
          title: 'Re-run failed',
          description: errorData.error || 'Failed to re-run simulation. Please try again.',
        });
      }
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Re-run failed',
        description: 'Failed to re-run simulation. Please try again.',
      });
    } finally {
      setIsRerunning(false);
    }
  };

  // Prepare chart data from daily results
  const chartData = React.useMemo(() => {
    if (!simulation?.dailyResults) return [];
    return simulation.dailyResults.map((day) => ({
      date: formatChartDate(day.date),
      fullDate: day.date,
      netPnl: day.netPnl,
      cumulativePnl: 0, // Will calculate below
      revenue: day.dischargeRevenue - day.chargeRevenue,
      cycles: day.cyclesUsed,
      spread: day.peakSpread,
    }));
  }, [simulation]);

  // Calculate cumulative P&L
  React.useMemo(() => {
    let cumulative = 0;
    chartData.forEach((d: any) => {
      cumulative += d.netPnl;
      d.cumulativePnl = cumulative;
    });
  }, [chartData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !simulation) {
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
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-destructive">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p>{error || 'Simulation not found'}</p>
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
        <div className="space-y-1">
          <Link href="/dashboard/simulations">
            <Button variant="ghost" className="gap-2 h-auto p-0 -ml-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Simulations
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-foreground">{simulation.name}</h1>
            {getStatusBadge(simulation.status)}
          </div>
          <p className="text-muted-foreground">
            {formatDate(simulation.startDate)} - {formatDate(simulation.endDate)}
          </p>
        </div>
        <div className="flex gap-2">
          {!showDeleteConfirm && (
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isExporting || isRerunning}
              className="gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          )}
          {!showDeleteConfirm && (
            <Button
              variant="default"
              onClick={handleRerun}
              disabled={isRerunning || isExporting}
              className="gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              {isRerunning ? 'Re-running...' : 'Re-run Simulation'}
            </Button>
          )}
          {!showDeleteConfirm ? (
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
            >
              Delete Simulation
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting || isRerunning}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting || isRerunning}
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net P&L</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${
              simulation.netPnl && simulation.netPnl > 0
                ? 'text-green-600 dark:text-green-400'
                : simulation.netPnl && simulation.netPnl < 0
                  ? 'text-red-600 dark:text-red-400'
                  : ''
            }`}>
              {formatCurrency(simulation.netPnl)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(simulation.totalRevenue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Cost</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(simulation.totalCost)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Cycles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {simulation.totalCycles != null ? Number(simulation.totalCycles).toFixed(1) : '-'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Daily P&L</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${
              simulation.avgDailyPnl && simulation.avgDailyPnl > 0
                ? 'text-green-600 dark:text-green-400'
                : simulation.avgDailyPnl && simulation.avgDailyPnl < 0
                  ? 'text-red-600 dark:text-red-400'
                  : ''
            }`}>
              {formatCurrency(simulation.avgDailyPnl)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Asset and Strategy Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Battery Asset</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{simulation.batteryAsset.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Region</span>
              <span className="font-medium capitalize">{simulation.batteryAsset.epcoRegion}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Power Capacity</span>
              <span className="font-medium">{simulation.batteryAsset.powerCapacityMw} MW</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Energy Capacity</span>
              <span className="font-medium">{simulation.batteryAsset.energyCapacityMwh} MWh</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Round Trip Efficiency</span>
              <span className="font-medium">{(Number(simulation.batteryAsset.roundTripEfficiency) * 100).toFixed(1)}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trading Strategy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{simulation.strategy.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium capitalize">{simulation.strategy.strategyType.replace('_', ' ')}</span>
            </div>
            {simulation.strategy.description && (
              <div className="pt-2">
                <span className="text-muted-foreground text-sm">{simulation.strategy.description}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* P&L Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>P&L Over Time</CardTitle>
            <CardDescription>Daily and cumulative P&L throughout the simulation period</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={chartData}>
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
                <YAxis yAxisId="left" className="text-muted-foreground" stroke="hsl(var(--muted-foreground))" />
                <YAxis yAxisId="right" orientation="right" className="text-muted-foreground" stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="netPnl" name="Daily P&L" fill="hsl(var(--primary))" opacity={0.6} />
                <Line yAxisId="right" type="monotone" dataKey="cumulativePnl" name="Cumulative P&L" stroke="hsl(var(--success))" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Daily Results Table */}
      {simulation.dailyResults && simulation.dailyResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Daily Results Breakdown</CardTitle>
            <CardDescription>Detailed performance metrics for each day in the simulation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2">Date</th>
                    <th className="text-right py-2 px-2">Charge Price</th>
                    <th className="text-right py-2 px-2">Discharge Price</th>
                    <th className="text-right py-2 px-2">Spread</th>
                    <th className="text-right py-2 px-2">Cycles</th>
                    <th className="text-right py-2 px-2">Discharge Revenue</th>
                    <th className="text-right py-2 px-2">Charge Cost</th>
                    <th className="text-right py-2 px-2">Degradation Cost</th>
                    <th className="text-right py-2 px-2">Net P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {simulation.dailyResults.map((day) => (
                    <tr key={day.id} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-2">{formatDate(day.date)}</td>
                      <td className="text-right py-2 px-2">
                        {day.avgChargePrice ? `¥${Number(day.avgChargePrice).toFixed(2)}` : '-'}
                      </td>
                      <td className="text-right py-2 px-2">
                        {day.avgDischargePrice ? `¥${Number(day.avgDischargePrice).toFixed(2)}` : '-'}
                      </td>
                      <td className="text-right py-2 px-2">
                        {day.peakSpread ? `¥${Number(day.peakSpread).toFixed(2)}` : '-'}
                      </td>
                      <td className="text-right py-2 px-2">{Number(day.cyclesUsed).toFixed(2)}</td>
                      <td className="text-right py-2 px-2 text-green-600 dark:text-green-400">
                        {formatCurrency(day.dischargeRevenue)}
                      </td>
                      <td className="text-right py-2 px-2 text-red-600 dark:text-red-400">
                        {formatCurrency(day.chargeRevenue)}
                      </td>
                      <td className="text-right py-2 px-2 text-orange-600 dark:text-orange-400">
                        {formatCurrency(day.degradationCost)}
                      </td>
                      <td className={`text-right py-2 px-2 font-medium ${
                        day.netPnl > 0
                          ? 'text-green-600 dark:text-green-400'
                          : day.netPnl < 0
                            ? 'text-red-600 dark:text-red-400'
                            : ''
                      }`}>
                        {formatCurrency(day.netPnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dispatch Schedule Heatmap */}
      {simulation.dailyResults && simulation.dailyResults.length > 0 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Dispatch Schedule Visualization</CardTitle>
              <CardDescription>
                Battery charging (blue) and discharging (green) schedule across 48 periods per day
              </CardDescription>
            </CardHeader>
          </Card>
          {simulation.dailyResults.map((day) => (
            <DispatchScheduleHeatmap
              key={day.id}
              date={day.date}
              dispatchSchedule={day.dispatchSchedule}
            />
          ))}
        </div>
      )}

      {/* AI Explanation */}
      {simulation.aiExplanation && (
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis</CardTitle>
            <CardDescription>AI-generated insights and explanation of simulation results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown>{simulation.aiExplanation}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
