'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

interface Strategy {
  id: number;
  name: string;
  description: string | null;
  strategyType: string;
  minSpreadThreshold: string | null;
  chargeStartPeriod: number | null;
  chargeEndPeriod: number | null;
  dischargeStartPeriod: number | null;
  dischargeEndPeriod: number | null;
  maxCyclesPerDay: number;
  configJson: any;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Helper function to convert period number to time string (periods are 1-48, 30-min intervals)
function periodToTime(period: number | null): string {
  if (period === null) return '-';
  const hours = Math.floor((period - 1) / 2);
  const minutes = ((period - 1) % 2) * 30;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// Helper function to format strategy type for display
function formatStrategyType(type: string): string {
  const typeMap: Record<string, string> = {
    simple_arbitrage: 'Simple Arbitrage',
    threshold: 'Threshold Based',
    ai_optimized: 'AI Optimized',
  };
  return typeMap[type] || type;
}

interface FormData {
  name: string;
  description: string;
  strategyType: string;
  minSpreadThreshold: string;
  chargeStartPeriod: string;
  chargeEndPeriod: string;
  dischargeStartPeriod: string;
  dischargeEndPeriod: string;
  maxCyclesPerDay: string;
}

interface FormErrors {
  name?: string;
  strategyType?: string;
  minSpreadThreshold?: string;
  chargeStartPeriod?: string;
  chargeEndPeriod?: string;
  dischargeStartPeriod?: string;
  dischargeEndPeriod?: string;
  maxCyclesPerDay?: string;
}

export default function StrategyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [strategy, setStrategy] = React.useState<Strategy | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState<FormData>({
    name: '',
    description: '',
    strategyType: '',
    minSpreadThreshold: '',
    chargeStartPeriod: '',
    chargeEndPeriod: '',
    dischargeStartPeriod: '',
    dischargeEndPeriod: '',
    maxCyclesPerDay: '',
  });
  const [errors, setErrors] = React.useState<FormErrors>({});

  // Check if we're in dev mode
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

  React.useEffect(() => {
    async function fetchStrategy() {
      try {
        const response = await fetch(`/api/strategies/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setStrategy(data.strategy);
        } else if (response.status === 401) {
          setError('Please log in to view this strategy');
        } else if (response.status === 404) {
          setError('Strategy not found');
        } else {
          setError('Failed to load strategy');
        }
      } catch (err) {
        setError('Failed to load strategy');
      } finally {
        setIsLoading(false);
      }
    }

    if (params.id) {
      fetchStrategy();
    }
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/strategies">
            <Button variant="outline" size="sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Strategies
            </Button>
          </Link>
        </div>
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
      </div>
    );
  }

  if (!strategy) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/strategies">
            <Button variant="outline" size="sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{strategy.name}</h1>
            <p className="text-muted-foreground mt-1">
              Strategy Configuration Details
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            strategy.isActive
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
          }`}>
            {strategy.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Strategy Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Strategy identification and type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Strategy Type</p>
                <p className="font-medium">{formatStrategyType(strategy.strategyType)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="font-medium">{strategy.isActive ? 'Active' : 'Inactive'}</p>
              </div>
            </div>
            {strategy.description && (
              <div>
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="font-medium">{strategy.description}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="font-medium text-sm">
                  {new Date(strategy.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="font-medium text-sm">
                  {new Date(strategy.updatedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trading Parameters */}
        <Card>
          <CardHeader>
            <CardTitle>Trading Parameters</CardTitle>
            <CardDescription>Strategy thresholds and limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Min Spread Threshold</p>
                <p className="font-medium font-mono">
                  {strategy.minSpreadThreshold ? `${strategy.minSpreadThreshold} JPY/MWh` : '-'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Max Cycles Per Day</p>
                <p className="font-medium font-mono">{strategy.maxCyclesPerDay}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Charge Periods */}
        <Card>
          <CardHeader>
            <CardTitle className="text-green-600 dark:text-green-400">Charge Periods</CardTitle>
            <CardDescription>When to charge the battery (buy electricity)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Start Period</p>
                <p className="font-medium font-mono">
                  Period {strategy.chargeStartPeriod || '-'} ({periodToTime(strategy.chargeStartPeriod)})
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">End Period</p>
                <p className="font-medium font-mono">
                  Period {strategy.chargeEndPeriod || '-'} ({periodToTime(strategy.chargeEndPeriod)})
                </p>
              </div>
            </div>
            {strategy.chargeStartPeriod && strategy.chargeEndPeriod && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-950 rounded-md">
                <p className="text-sm text-green-700 dark:text-green-300">
                  Charging window: {periodToTime(strategy.chargeStartPeriod)} - {periodToTime(strategy.chargeEndPeriod)}
                  ({strategy.chargeEndPeriod - strategy.chargeStartPeriod + 1} periods, {((strategy.chargeEndPeriod - strategy.chargeStartPeriod + 1) * 30 / 60).toFixed(1)} hours)
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Discharge Periods */}
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600 dark:text-red-400">Discharge Periods</CardTitle>
            <CardDescription>When to discharge the battery (sell electricity)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Start Period</p>
                <p className="font-medium font-mono">
                  Period {strategy.dischargeStartPeriod || '-'} ({periodToTime(strategy.dischargeStartPeriod)})
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">End Period</p>
                <p className="font-medium font-mono">
                  Period {strategy.dischargeEndPeriod || '-'} ({periodToTime(strategy.dischargeEndPeriod)})
                </p>
              </div>
            </div>
            {strategy.dischargeStartPeriod && strategy.dischargeEndPeriod && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-950 rounded-md">
                <p className="text-sm text-red-700 dark:text-red-300">
                  Discharge window: {periodToTime(strategy.dischargeStartPeriod)} - {periodToTime(strategy.dischargeEndPeriod)}
                  ({strategy.dischargeEndPeriod - strategy.dischargeStartPeriod + 1} periods, {((strategy.dischargeEndPeriod - strategy.dischargeStartPeriod + 1) * 30 / 60).toFixed(1)} hours)
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Advanced Configuration (if exists) */}
      {strategy.configJson && Object.keys(strategy.configJson).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Advanced Configuration</CardTitle>
            <CardDescription>Custom strategy parameters</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="p-4 bg-muted rounded-md overflow-auto text-sm font-mono">
              {JSON.stringify(strategy.configJson, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
