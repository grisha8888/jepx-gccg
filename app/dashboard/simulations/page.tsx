'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Status badge colors based on simulation status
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

// Format currency for P&L display
function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  const absValue = Math.abs(value);
  const prefix = value < 0 ? '-' : value > 0 ? '+' : '';
  return `${prefix}¥${absValue.toLocaleString('ja-JP')}`;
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

export default function SimulationsPage() {
  const [simulations, setSimulations] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function fetchSimulations() {
      try {
        const response = await fetch('/api/simulations?limit=50');
        if (response.ok) {
          const data = await response.json();
          setSimulations(data.simulations || []);
        } else if (response.status === 401) {
          setError('Please log in to view simulations');
        } else {
          setError('Failed to load simulations');
        }
      } catch (err) {
        setError('Failed to load simulations');
      } finally {
        setIsLoading(false);
      }
    }
    fetchSimulations();
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Simulations</h1>
          <p className="text-muted-foreground mt-1">
            Run and analyze BESS arbitrage backtests on historical JEPX data
          </p>
        </div>
        <Link href="/dashboard/simulations/new">
          <Button className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Simulation
          </Button>
        </Link>
      </div>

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
      ) : simulations.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-muted-foreground">
                <path d="M12 20v-6M6 20V10M18 20V4" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No Simulations Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first simulation to start analyzing BESS arbitrage opportunities.
              </p>
              <Link href="/dashboard/simulations/new">
                <Button>Run Your First Simulation</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {simulations.map((simulation) => (
            <Card key={simulation.id} className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{simulation.name}</CardTitle>
                    <CardDescription>
                      {formatDate(simulation.startDate)} - {formatDate(simulation.endDate)}
                    </CardDescription>
                  </div>
                  {getStatusBadge(simulation.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block">Asset</span>
                    <span className="font-medium">{simulation.batteryAssetName || '-'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Strategy</span>
                    <span className="font-medium">{simulation.strategyName || '-'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Net P&L</span>
                    <span className={`font-medium ${
                      simulation.netPnl > 0
                        ? 'text-green-600 dark:text-green-400'
                        : simulation.netPnl < 0
                          ? 'text-red-600 dark:text-red-400'
                          : ''
                    }`}>
                      {formatCurrency(simulation.netPnl)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Total Cycles</span>
                    <span className="font-medium">{simulation.totalCycles ?? '-'}</span>
                  </div>
                  <div className="flex items-end justify-end">
                    <Link href={`/dashboard/simulations/${simulation.id}`}>
                      <Button variant="outline" size="sm">View Results</Button>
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
