'use client';

import * as React from 'react';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { Activity, ArrowRight, TrendingDown, TrendingUp, Clock, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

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

interface RecentSimulationsProps {
  simulations?: Simulation[];
  isLoading?: boolean;
  error?: string;
}

export function RecentSimulations({ simulations = [], isLoading = false, error }: RecentSimulationsProps) {
  // Status badge styling
  const getStatusBadge = (status: Simulation['status']) => {
    switch (status) {
      case 'completed':
        return <Badge variant="success">Completed</Badge>;
      case 'running':
        return <Badge variant="default">Running</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // P&L styling
  const getPnlDisplay = (pnl: string | null) => {
    if (!pnl) return null;
    const value = parseFloat(pnl);
    const isPositive = value >= 0;
    const Icon = isPositive ? TrendingUp : TrendingDown;

    return (
      <div className={`flex items-center gap-1 font-mono text-sm ${isPositive ? 'text-profit' : 'text-loss'}`}>
        <Icon className="h-4 w-4" />
        <span>{isPositive ? '+' : ''}{value.toLocaleString('ja-JP', { style: 'currency', currency: 'JPY' })}</span>
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Simulations
          </CardTitle>
          <CardDescription>Your latest simulation runs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Simulations
          </CardTitle>
          <CardDescription>Your latest simulation runs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>Failed to load simulations</p>
            <p className="text-sm">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (simulations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Simulations
          </CardTitle>
          <CardDescription>Your latest simulation runs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">No simulations yet</p>
            <Button asChild>
              <Link href="/dashboard/simulations/new">Create Your First Simulation</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Simulations
          </CardTitle>
          <CardDescription>Your latest simulation runs</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/simulations" className="flex items-center gap-1">
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {simulations.map((simulation) => (
            <Link
              key={simulation.id}
              href={`/dashboard/simulations/${simulation.id}`}
              className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg"
            >
              <div className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors focus-visible:outline-none">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{simulation.name}</span>
                    {getStatusBadge(simulation.status)}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {simulation.batteryAssetName && (
                      <span>{simulation.batteryAssetName}</span>
                    )}
                    {simulation.strategyName && (
                      <span>{simulation.strategyName}</span>
                    )}
                    <span>
                      {format(new Date(simulation.startDate), 'MMM d')} - {format(new Date(simulation.endDate), 'MMM d, yyyy')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDistanceToNow(new Date(simulation.createdAt), { addSuffix: true })}</span>
                  </div>
                </div>
                <div className="text-right">
                  {simulation.status === 'completed' && getPnlDisplay(simulation.netPnl)}
                  {simulation.status === 'running' && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">Running...</span>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default RecentSimulations;
