'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

interface Asset {
  id: number;
  name: string;
  epcoRegion: string;
  powerCapacityMw: string;
  energyCapacityMwh: string;
}

interface Strategy {
  id: number;
  name: string;
  strategyType: string;
  minSpreadThreshold: string;
}

interface FormData {
  name: string;
  batteryAssetId: string;
  strategyId: string;
  startDate: string;
  endDate: string;
}

interface FormErrors {
  name?: string;
  batteryAssetId?: string;
  strategyId?: string;
  startDate?: string;
  endDate?: string;
  dateRange?: string;
}

export default function NewSimulationPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  // Use ref to track submission state immediately to prevent double-click
  const isSubmittingRef = React.useRef(false);
  const [assets, setAssets] = React.useState<Asset[]>([]);
  const [strategies, setStrategies] = React.useState<Strategy[]>([]);
  const [isLoadingAssets, setIsLoadingAssets] = React.useState(true);
  const [isLoadingStrategies, setIsLoadingStrategies] = React.useState(true);

  // Default date range: last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [formData, setFormData] = React.useState<FormData>({
    name: '',
    batteryAssetId: '',
    strategyId: '',
    startDate: thirtyDaysAgo.toISOString().split('T')[0],
    endDate: today.toISOString().split('T')[0],
  });
  const [errors, setErrors] = React.useState<FormErrors>({});

  // Check if we're in dev mode (URL has dev=true)
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

  // Prevent navigation away during save operation
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isSubmitting) {
        // Show confirmation dialog
        e.preventDefault();
        e.returnValue = ''; // Chrome requires this to show the dialog
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isSubmitting]);

  // Fetch assets and strategies on mount
  React.useEffect(() => {
    async function fetchAssets() {
      try {
        const response = await fetch('/api/assets?limit=100', {
          headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
        });
        if (response.ok) {
          const data = await response.json();
          setAssets(data.assets || []);
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to load battery assets',
          });
        }
      } catch (err) {
        console.error('Error fetching assets:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load battery assets',
        });
      } finally {
        setIsLoadingAssets(false);
      }
    }

    async function fetchStrategies() {
      try {
        const response = await fetch('/api/strategies?limit=100', {
          headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
        });
        if (response.ok) {
          const data = await response.json();
          setStrategies(data.strategies || []);
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to load trading strategies',
          });
        }
      } catch (err) {
        console.error('Error fetching strategies:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load trading strategies',
        });
      } finally {
        setIsLoadingStrategies(false);
      }
    }

    fetchAssets();
    fetchStrategies();
  }, [toast, isDevMode]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Simulation name is required';
    }

    if (!formData.batteryAssetId) {
      newErrors.batteryAssetId = 'Please select a battery asset';
    }

    if (!formData.strategyId) {
      newErrors.strategyId = 'Please select a strategy';
    }

    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }

    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    }

    // Validate date range
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      if (start > end) {
        newErrors.dateRange = 'Start date must be before end date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    // Clear date range error when dates change
    if (name === 'startDate' || name === 'endDate') {
      setErrors((prev) => ({ ...prev, dateRange: undefined }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Prevent double-click submission using ref check
    if (isSubmittingRef.current) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    // Set both ref and state to prevent duplicate submissions
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/simulations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          batteryAssetId: parseInt(formData.batteryAssetId, 10),
          strategyId: parseInt(formData.strategyId, 10),
          startDate: formData.startDate,
          endDate: formData.endDate,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create simulation');
      }

      // Redirect to simulations list on success (preserve dev mode)
      router.push(isDevMode ? '/dashboard/simulations?dev=true' : '/dashboard/simulations');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create simulation';
      setSubmitError(errorMessage);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
      // Reset ref to allow new submissions after completion
      isSubmittingRef.current = false;
    }
  };

  // Get selected asset and strategy details for preview
  const selectedAsset = assets.find((a) => a.id.toString() === formData.batteryAssetId);
  const selectedStrategy = strategies.find((s) => s.id.toString() === formData.strategyId);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Create New Simulation</h1>
          <p className="text-muted-foreground mt-1">
            Configure a new BESS arbitrage backtest simulation
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Simulation Configuration</CardTitle>
            <CardDescription>
              Select a battery asset and strategy, then choose the date range to simulate
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {submitError && (
              <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">
                {submitError}
              </div>
            )}

            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Basic Information</h3>

              <div className="space-y-2">
                <Label htmlFor="name">Simulation Name *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g., Q1 2024 Kyushu Backtest"
                  value={formData.name}
                  onChange={handleInputChange}
                  className={errors.name ? 'border-destructive' : ''}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>
            </div>

            {/* Asset and Strategy Selection */}
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Asset & Strategy</h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="batteryAssetId">Battery Asset *</Label>
                  <Select
                    value={formData.batteryAssetId}
                    onValueChange={(value) => handleSelectChange('batteryAssetId', value)}
                    disabled={isLoadingAssets}
                  >
                    <SelectTrigger id="batteryAssetId" className={errors.batteryAssetId ? 'border-destructive' : ''}>
                      <SelectValue placeholder={isLoadingAssets ? 'Loading assets...' : 'Select battery asset'} />
                    </SelectTrigger>
                    <SelectContent>
                      {assets.length === 0 ? (
                        <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                          No assets available. <Link href="/dashboard/assets/new" className="text-primary underline">Create one first</Link>
                        </div>
                      ) : (
                        assets.map((asset) => (
                          <SelectItem key={asset.id} value={asset.id.toString()}>
                            {asset.name} ({asset.powerCapacityMw} MW, {asset.epcoRegion})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {errors.batteryAssetId && (
                    <p className="text-sm text-destructive">{errors.batteryAssetId}</p>
                  )}
                  {selectedAsset && (
                    <p className="text-xs text-muted-foreground">
                      {selectedAsset.energyCapacityMwh} MWh capacity in {selectedAsset.epcoRegion} region
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="strategyId">Trading Strategy *</Label>
                  <Select
                    value={formData.strategyId}
                    onValueChange={(value) => handleSelectChange('strategyId', value)}
                    disabled={isLoadingStrategies}
                  >
                    <SelectTrigger id="strategyId" className={errors.strategyId ? 'border-destructive' : ''}>
                      <SelectValue placeholder={isLoadingStrategies ? 'Loading strategies...' : 'Select strategy'} />
                    </SelectTrigger>
                    <SelectContent>
                      {strategies.length === 0 ? (
                        <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                          No strategies available. <Link href="/dashboard/strategies/new" className="text-primary underline">Create one first</Link>
                        </div>
                      ) : (
                        strategies.map((strategy) => (
                          <SelectItem key={strategy.id} value={strategy.id.toString()}>
                            {strategy.name} ({strategy.strategyType.replace('_', ' ')})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {errors.strategyId && (
                    <p className="text-sm text-destructive">{errors.strategyId}</p>
                  )}
                  {selectedStrategy && (
                    <p className="text-xs text-muted-foreground">
                      Min spread: {selectedStrategy.minSpreadThreshold} JPY/MWh
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Date Range */}
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Simulation Period</h3>
              <p className="text-sm text-muted-foreground">
                Select the date range for the backtest simulation
              </p>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    name="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={handleInputChange}
                    className={errors.startDate || errors.dateRange ? 'border-destructive' : ''}
                  />
                  {errors.startDate && (
                    <p className="text-sm text-destructive">{errors.startDate}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date *</Label>
                  <Input
                    id="endDate"
                    name="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={handleInputChange}
                    className={errors.endDate || errors.dateRange ? 'border-destructive' : ''}
                  />
                  {errors.endDate && (
                    <p className="text-sm text-destructive">{errors.endDate}</p>
                  )}
                </div>
              </div>

              {errors.dateRange && (
                <p className="text-sm text-destructive">{errors.dateRange}</p>
              )}

              {formData.startDate && formData.endDate && !errors.dateRange && (
                <p className="text-sm text-muted-foreground">
                  Simulation will cover{' '}
                  {Math.ceil((new Date(formData.endDate).getTime() - new Date(formData.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1}{' '}
                  days of historical data
                </p>
              )}
            </div>

            {/* Summary Preview */}
            {(selectedAsset || selectedStrategy) && (
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Simulation Summary</h3>
                <div className="p-4 border rounded-lg bg-muted/30 space-y-2 text-sm">
                  {formData.name && (
                    <p><span className="text-muted-foreground">Name:</span> {formData.name}</p>
                  )}
                  {selectedAsset && (
                    <p><span className="text-muted-foreground">Asset:</span> {selectedAsset.name} ({selectedAsset.powerCapacityMw} MW / {selectedAsset.energyCapacityMwh} MWh)</p>
                  )}
                  {selectedStrategy && (
                    <p><span className="text-muted-foreground">Strategy:</span> {selectedStrategy.name} ({selectedStrategy.strategyType})</p>
                  )}
                  {formData.startDate && formData.endDate && (
                    <p><span className="text-muted-foreground">Period:</span> {formData.startDate} to {formData.endDate}</p>
                  )}
                </div>
              </div>
            )}

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-4 pt-4 border-t">
              <Link href={isDevMode ? '/dashboard/simulations?dev=true' : '/dashboard/simulations'}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={isSubmitting || assets.length === 0 || strategies.length === 0}
              >
                {isSubmitting ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Creating...
                  </>
                ) : (
                  'Create Simulation'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
