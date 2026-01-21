'use client';

import * as React from 'react';
import { RecentSimulations } from '@/components/dashboard/recent-simulations';

// Mock data for testing - will be replaced with real API calls
const mockSimulations = [
  {
    id: 1,
    name: 'Kyushu January Test',
    status: 'completed' as const,
    netPnl: '125000',
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    createdAt: '2024-01-31T10:30:00Z',
    batteryAssetName: 'Kyushu BESS 10MW',
    strategyName: 'Simple Arbitrage',
  },
  {
    id: 2,
    name: 'Peak Shaving Strategy',
    status: 'running' as const,
    netPnl: null,
    startDate: '2024-02-01',
    endDate: '2024-02-15',
    createdAt: '2024-02-15T08:00:00Z',
    batteryAssetName: 'Tokyo BESS 5MW',
    strategyName: 'Threshold Trading',
  },
  {
    id: 3,
    name: 'December Backtest',
    status: 'completed' as const,
    netPnl: '-45000',
    startDate: '2023-12-01',
    endDate: '2023-12-31',
    createdAt: '2024-01-05T14:20:00Z',
    batteryAssetName: 'Kansai BESS 8MW',
    strategyName: 'AI Optimized',
  },
];

interface Simulation {
  id: number;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  netPnl: string | null;
  startDate: string;
  endDate: string;
  createdAt: string;
  batteryAssetName?: string;
  strategyName?: string;
}

export default function DashboardPage() {
  const [simulations, setSimulations] = React.useState<Simulation[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function fetchSimulations() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/simulations?limit=5');

        if (!response.ok) {
          throw new Error('Failed to fetch simulations');
        }

        const data = await response.json();
        setSimulations(data.simulations || []);
      } catch (err) {
        console.error('Error fetching simulations:', err);
        // If API fails (e.g., no DB), show empty state instead of error
        setSimulations([]);
        setError(null); // Don't show error, just show empty state
      } finally {
        setIsLoading(false);
      }
    }

    fetchSimulations();
  }, []);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome to JEPX Shadow Trading. Monitor your battery arbitrage simulations.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Recent Simulations Section */}
        <RecentSimulations
          simulations={simulations}
          isLoading={isLoading}
          error={error || undefined}
        />
      </div>
    </div>
  );
}
