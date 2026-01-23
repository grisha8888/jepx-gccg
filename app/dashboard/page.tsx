'use client';

import * as React from 'react';
import { RecentSimulations } from '@/components/dashboard/recent-simulations';
import { KpiStats } from '@/components/dashboard/kpi-stats';
import { FloatingAiChat } from '@/components/dashboard/floating-ai-chat';
import { getDefaultRegion } from '@/lib/user-settings';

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
  const [defaultRegion, setDefaultRegion] = React.useState('kyushu');
  const [isMounted, setIsMounted] = React.useState(false);

  // Load default region from localStorage on mount
  React.useEffect(() => {
    setDefaultRegion(getDefaultRegion());
    setIsMounted(true);
  }, []);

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

      {/* Full width layout */}
      <div className="space-y-6">
        {/* KPI Stats Section */}
        {isMounted && <KpiStats initialRegion={defaultRegion} />}

        {/* Recent Simulations Section */}
        <RecentSimulations
          simulations={simulations}
          isLoading={isLoading}
          error={error || undefined}
        />
      </div>

      {/* Floating AI Chat */}
      <FloatingAiChat defaultOpen={true} />
    </div>
  );
}
