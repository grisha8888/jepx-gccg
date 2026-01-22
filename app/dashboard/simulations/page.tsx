'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

// Helper to preserve dev mode parameter in URLs
function preserveDevMode(url: string, currentUrl: string): string {
  const isDevMode = new URLSearchParams(currentUrl.split('?')[1]).has('dev');
  return isDevMode ? `${url}?dev=true` : url;
}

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

// Sanitize search input to prevent regex special characters from causing issues
function sanitizeSearchInput(input: string): string {
  // Remove potentially dangerous characters but preserve safe ones for search
  // This prevents regex injection while allowing most special characters
  return input.replace(/[\x00-\x1F\x7F]/g, ''); // Remove control characters
}

// Filter simulations based on search query with safe string matching
function filterSimulations(simulations: any[], searchQuery: string): any[] {
  if (!searchQuery.trim()) {
    return simulations;
  }

  const sanitizedQuery = sanitizeSearchInput(searchQuery).toLowerCase();
  if (!sanitizedQuery) {
    return simulations;
  }

  return simulations.filter((simulation) => {
    const name = (simulation.name || '').toLowerCase();
    const status = (simulation.status || '').toLowerCase();
    const assetName = (simulation.batteryAssetName || '').toLowerCase();
    const strategyName = (simulation.strategyName || '').toLowerCase();
    const netPnl = formatCurrency(simulation.netPnl);
    const totalCycles = String(simulation.totalCycles || '');

    return (
      name.includes(sanitizedQuery) ||
      status.includes(sanitizedQuery) ||
      assetName.includes(sanitizedQuery) ||
      strategyName.includes(sanitizedQuery) ||
      netPnl.includes(sanitizedQuery) ||
      totalCycles.includes(sanitizedQuery)
    );
  });
}

export default function SimulationsPage() {
  const router = useRouter();
  const [simulations, setSimulations] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [deletingId, setDeletingId] = React.useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState<number | null>(null);
  const [selectedForCompare, setSelectedForCompare] = React.useState<number[]>([]);
  const { toast } = useToast();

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

  // Handle delete simulation
  const handleDelete = async (simulationId: number) => {
    setDeletingId(simulationId);
    try {
      const response = await fetch(`/api/simulations/${simulationId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete simulation');
      }

      // Remove simulation from state
      setSimulations(simulations.filter(s => s.id !== simulationId));
      setShowDeleteConfirm(null);

      toast({
        title: 'Simulation deleted',
        description: 'The simulation has been deleted successfully.',
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete simulation';
      toast({
        title: 'Delete failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setDeletingId(null);
    }
  };

  // Filter simulations based on search query
  const filteredSimulations = filterSimulations(simulations, searchQuery);

  // Handle compare mode
  const toggleCompareSelection = (simulationId: number) => {
    if (selectedForCompare.includes(simulationId)) {
      setSelectedForCompare(selectedForCompare.filter(id => id !== simulationId));
    } else if (selectedForCompare.length < 2) {
      setSelectedForCompare([...selectedForCompare, simulationId]);
    }
  };

  const handleCompare = () => {
    if (selectedForCompare.length === 2) {
      const isDevMode = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('dev');
      router.push(isDevMode
        ? `/dashboard/simulations/compare?sim1=${selectedForCompare[0]}&sim2=${selectedForCompare[1]}&dev=true`
        : `/dashboard/simulations/compare?sim1=${selectedForCompare[0]}&sim2=${selectedForCompare[1]}`
      );
    }
  };

  const clearCompareSelection = () => {
    setSelectedForCompare([]);
  };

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
        <div className="flex gap-2">
          {selectedForCompare.length > 0 && (
            <>
              <Button variant="outline" onClick={clearCompareSelection}>
                Clear Selection ({selectedForCompare.length}/2)
              </Button>
              <Button
                onClick={handleCompare}
                disabled={selectedForCompare.length !== 2}
                className="gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
                Compare Selected
              </Button>
            </>
          )}
          <Link href="/dashboard/simulations/new">
            <Button className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New Simulation
            </Button>
          </Link>
        </div>
      </div>

      {/* Search Bar */}
      {!isLoading && !error && simulations.length > 0 && (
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
            placeholder="Search simulations by name, status, asset, or strategy..."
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
      ) : filteredSimulations.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-muted-foreground">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No simulations found</h3>
              <p className="text-muted-foreground mb-4">
                No simulations match your search "{searchQuery}"
              </p>
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                Clear Search
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredSimulations.map((simulation) => (
            <Card
              key={simulation.id}
              className={`hover:border-primary/50 transition-colors ${
                selectedForCompare.includes(simulation.id) ? 'border-primary ring-2 ring-primary/20' : ''
              }`}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedForCompare.includes(simulation.id)}
                      onChange={() => toggleCompareSelection(simulation.id)}
                      disabled={!selectedForCompare.includes(simulation.id) && selectedForCompare.length >= 2}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <div>
                      <CardTitle className="text-lg">{simulation.name}</CardTitle>
                      <CardDescription>
                        {formatDate(simulation.startDate)} - {formatDate(simulation.endDate)}
                      </CardDescription>
                    </div>
                  </div>
                  {getStatusBadge(simulation.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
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
                  <div className="flex items-end justify-end gap-2">
                    <Link href={preserveDevMode(`/dashboard/simulations/${simulation.id}`, typeof window !== 'undefined' ? window.location.href : '')}>
                      <Button variant="outline" size="sm">View Results</Button>
                    </Link>
                    {showDeleteConfirm === simulation.id ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowDeleteConfirm(null)}
                          disabled={deletingId === simulation.id}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(simulation.id)}
                          disabled={deletingId === simulation.id}
                        >
                          {deletingId === simulation.id ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                              Deleting...
                            </>
                          ) : (
                            'Confirm'
                          )}
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(simulation.id)}
                        disabled={deletingId !== null}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </Button>
                    )}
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
