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
  configJson: string;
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
  configJson?: string;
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
    configJson: '',
  });
  const [showAdvancedConfig, setShowAdvancedConfig] = React.useState(false);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isTogglingActive, setIsTogglingActive] = React.useState(false);

  // Check if we're in dev mode
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

  React.useEffect(() => {
    async function fetchStrategy() {
      try {
        const response = await fetch(`/api/strategies/${params.id}`, {
          headers: {
            ...(isDevMode && { 'x-dev-mode': 'true' }),
          },
        });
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
  }, [params.id, isDevMode]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Strategy name is required';
    }

    if (!formData.strategyType) {
      newErrors.strategyType = 'Strategy type is required';
    }

    const minSpread = parseFloat(formData.minSpreadThreshold);
    if (formData.minSpreadThreshold && (isNaN(minSpread) || minSpread < 0)) {
      newErrors.minSpreadThreshold = 'Min spread must be a positive number';
    }

    const maxCycles = parseInt(formData.maxCyclesPerDay);
    if (!formData.maxCyclesPerDay || isNaN(maxCycles) || maxCycles < 1 || maxCycles > 10) {
      newErrors.maxCyclesPerDay = 'Must be between 1 and 10';
    }

    // Validate JSON if provided
    if (formData.configJson.trim()) {
      try {
        JSON.parse(formData.configJson);
      } catch (e) {
        newErrors.configJson = 'Invalid JSON format';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEditClick = () => {
    if (strategy) {
      setFormData({
        name: strategy.name,
        description: strategy.description || '',
        strategyType: strategy.strategyType,
        minSpreadThreshold: strategy.minSpreadThreshold || '',
        chargeStartPeriod: strategy.chargeStartPeriod?.toString() || '',
        chargeEndPeriod: strategy.chargeEndPeriod?.toString() || '',
        dischargeStartPeriod: strategy.dischargeStartPeriod?.toString() || '',
        dischargeEndPeriod: strategy.dischargeEndPeriod?.toString() || '',
        maxCyclesPerDay: strategy.maxCyclesPerDay.toString(),
        configJson: strategy.configJson ? JSON.stringify(strategy.configJson, null, 2) : '',
      });
      setIsEditing(true);
      setErrors({});
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setErrors({});
    setSubmitError(null);
    setShowAdvancedConfig(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    setIsSaving(true);

    try {
      const updateData: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        strategyType: formData.strategyType,
        maxCyclesPerDay: parseInt(formData.maxCyclesPerDay),
      };

      if (formData.minSpreadThreshold) {
        updateData.minSpreadThreshold = parseFloat(formData.minSpreadThreshold);
      }
      if (formData.chargeStartPeriod) {
        updateData.chargeStartPeriod = parseInt(formData.chargeStartPeriod);
      }
      if (formData.chargeEndPeriod) {
        updateData.chargeEndPeriod = parseInt(formData.chargeEndPeriod);
      }
      if (formData.dischargeStartPeriod) {
        updateData.dischargeStartPeriod = parseInt(formData.dischargeStartPeriod);
      }
      if (formData.dischargeEndPeriod) {
        updateData.dischargeEndPeriod = parseInt(formData.dischargeEndPeriod);
      }
      if (formData.configJson.trim()) {
        try {
          updateData.configJson = JSON.parse(formData.configJson);
        } catch (e) {
          // JSON validation already happened in validateForm()
        }
      } else {
        updateData.configJson = null;
      }

      const response = await fetch(`/api/strategies/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update strategy');
      }

      const result = await response.json();
      setStrategy(result.strategy);
      setIsEditing(false);
      toast({
        title: 'Strategy updated',
        description: 'The strategy has been updated successfully.',
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update strategy';
      setSubmitError(errorMessage);
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/strategies/${params.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete strategy');
      }

      toast({
        title: 'Strategy deleted',
        description: `"${strategy?.name}" has been successfully deleted.`,
      });

      // Redirect to strategies list after a short delay
      setTimeout(() => {
        const redirectUrl = isDevMode ? '/dashboard/strategies?dev=true' : '/dashboard/strategies';
        router.push(redirectUrl);
      }, 1000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete strategy';
      toast({
        title: 'Delete failed',
        description: errorMessage,
        variant: 'destructive',
      });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleToggleActive = async () => {
    setIsTogglingActive(true);
    try {
      const response = await fetch(`/api/strategies/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
        body: JSON.stringify({ isActive: !strategy?.isActive }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update strategy status');
      }

      const result = await response.json();
      setStrategy(result.strategy);
      toast({
        title: 'Status updated',
        description: `Strategy is now ${result.strategy.isActive ? 'active' : 'inactive'}.`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update strategy status';
      toast({
        title: 'Update failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsTogglingActive(false);
    }
  };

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
          <Link href={`/dashboard/strategies${isDevMode ? '?dev=true' : ''}`}>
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
          <Link href={`/dashboard/strategies${isDevMode ? '?dev=true' : ''}`}>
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
              {isEditing ? 'Edit Strategy' : 'Strategy Configuration Details'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <>
              <Button
                onClick={handleToggleActive}
                variant="outline"
                size="sm"
                disabled={isTogglingActive}
                className={`${
                  strategy.isActive
                    ? 'border-green-500 text-green-700 hover:bg-green-50 dark:border-green-600 dark:text-green-400 dark:hover:bg-green-950'
                    : 'border-gray-400 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-900'
                }`}
              >
                {isTogglingActive ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      strategy.isActive ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                    {strategy.isActive ? 'Active' : 'Inactive'}
                  </>
                )}
              </Button>
              <Button onClick={handleEditClick} variant="default" size="sm">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                </svg>
                Edit
              </Button>
              {!showDeleteConfirm ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                  Delete
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Deleting...
                      </>
                    ) : (
                      'Confirm Delete'
                    )}
                  </Button>
                </>
              )}
            </>
          ) : (
            <>
              <Button onClick={handleCancelEdit} variant="outline" size="sm" disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSave} variant="default" size="sm" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Edit Form */}
      {isEditing && (
        <form onSubmit={handleSave} className="space-y-6">
          {submitError && (
            <Card className="border-destructive">
              <CardContent className="pt-6">
                <p className="text-sm text-destructive">{submitError}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Edit Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Strategy Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="strategyType">Strategy Type *</Label>
                  <Select
                    value={formData.strategyType}
                    onValueChange={(value) => handleSelectChange('strategyType', value)}
                  >
                    <SelectTrigger id="strategyType" className={errors.strategyType ? 'border-destructive' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="simple_arbitrage">Simple Arbitrage</SelectItem>
                      <SelectItem value="threshold">Threshold Based</SelectItem>
                      <SelectItem value="ai_optimized">AI Optimized</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.strategyType && <p className="text-sm text-destructive mt-1">{errors.strategyType}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="maxCyclesPerDay">Max Cycles/Day *</Label>
                    <Input
                      id="maxCyclesPerDay"
                      name="maxCyclesPerDay"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.maxCyclesPerDay}
                      onChange={handleInputChange}
                      className={errors.maxCyclesPerDay ? 'border-destructive' : ''}
                    />
                    {errors.maxCyclesPerDay && <p className="text-sm text-destructive mt-1">{errors.maxCyclesPerDay}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Edit Trading Parameters</CardTitle>
                <CardDescription>Strategy thresholds and limits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="minSpreadThreshold">Min Spread Threshold (JPY/MWh)</Label>
                  <Input
                    id="minSpreadThreshold"
                    name="minSpreadThreshold"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.minSpreadThreshold}
                    onChange={handleInputChange}
                    className={errors.minSpreadThreshold ? 'border-destructive' : ''}
                    placeholder="Optional minimum spread threshold"
                  />
                  {errors.minSpreadThreshold && <p className="text-sm text-destructive mt-1">{errors.minSpreadThreshold}</p>}
                  <p className="text-xs text-muted-foreground mt-1">Minimum price spread required to trigger trading</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Advanced Configuration (JSON Editor) */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Advanced Configuration</CardTitle>
                  <CardDescription>Custom strategy parameters (JSON format)</CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAdvancedConfig(!showAdvancedConfig)}
                >
                  {showAdvancedConfig ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                        <polyline points="18 15 12 9 6 15" />
                      </svg>
                      Hide
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                      Show
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            {showAdvancedConfig && (
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="configJson">JSON Configuration</Label>
                  <Textarea
                    id="configJson"
                    name="configJson"
                    value={formData.configJson}
                    onChange={handleInputChange}
                    rows={10}
                    className={`font-mono text-sm ${errors.configJson ? 'border-destructive' : ''}`}
                    placeholder='{"customParam": "value", "anotherParam": 123}'
                  />
                  {errors.configJson && <p className="text-sm text-destructive mt-1">{errors.configJson}</p>}
                  <p className="text-xs text-muted-foreground mt-1">
                    Enter custom configuration parameters in JSON format. This allows for advanced strategy customization beyond the standard parameters.
                  </p>
                </div>
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm font-medium mb-1">Example JSON:</p>
                  <pre className="text-xs font-mono text-muted-foreground">
{`{
  "customEfficiencyCurve": [0.95, 0.92, 0.88],
  "priceForecastWeight": 0.3,
  "riskTolerance": "medium",
  "maxPositionSize": 0.8
}`}
                  </pre>
                </div>
              </CardContent>
            )}
          </Card>
        </form>
      )}

      {/* View Mode Details */}
      {!isEditing && (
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

        {/* Advanced Configuration (if exists) */}
        {strategy.configJson && Object.keys(strategy.configJson).length > 0 && (
          <Card className="md:col-span-2">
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
      )}
    </div>
  );
}
