'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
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

export default function NewStrategyPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  // Use ref to track submission state immediately to prevent double-click
  const isSubmittingRef = React.useRef(false);
  const [formData, setFormData] = React.useState<FormData>({
    name: '',
    description: '',
    strategyType: '',
    minSpreadThreshold: '5',
    chargeStartPeriod: '1',
    chargeEndPeriod: '12',
    dischargeStartPeriod: '25',
    dischargeEndPeriod: '36',
    maxCyclesPerDay: '2',
    configJson: '',
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [showAdvancedConfig, setShowAdvancedConfig] = React.useState(false);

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

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Strategy name is required';
    }

    if (!formData.strategyType) {
      newErrors.strategyType = 'Strategy type is required';
    }

    const minSpread = parseFloat(formData.minSpreadThreshold);
    if (isNaN(minSpread) || minSpread < 0) {
      newErrors.minSpreadThreshold = 'Min spread must be a positive number';
    }

    const chargeStart = parseInt(formData.chargeStartPeriod);
    if (isNaN(chargeStart) || chargeStart < 1 || chargeStart > 48) {
      newErrors.chargeStartPeriod = 'Must be between 1 and 48';
    }

    const chargeEnd = parseInt(formData.chargeEndPeriod);
    if (isNaN(chargeEnd) || chargeEnd < 1 || chargeEnd > 48) {
      newErrors.chargeEndPeriod = 'Must be between 1 and 48';
    }

    const dischargeStart = parseInt(formData.dischargeStartPeriod);
    if (isNaN(dischargeStart) || dischargeStart < 1 || dischargeStart > 48) {
      newErrors.dischargeStartPeriod = 'Must be between 1 and 48';
    }

    const dischargeEnd = parseInt(formData.dischargeEndPeriod);
    if (isNaN(dischargeEnd) || dischargeEnd < 1 || dischargeEnd > 48) {
      newErrors.dischargeEndPeriod = 'Must be between 1 and 48';
    }

    const maxCycles = parseInt(formData.maxCyclesPerDay);
    if (isNaN(maxCycles) || maxCycles < 1 || maxCycles > 10) {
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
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
      const requestBody: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        strategyType: formData.strategyType,
        minSpreadThreshold: parseFloat(formData.minSpreadThreshold),
        chargeStartPeriod: parseInt(formData.chargeStartPeriod),
        chargeEndPeriod: parseInt(formData.chargeEndPeriod),
        dischargeStartPeriod: parseInt(formData.dischargeStartPeriod),
        dischargeEndPeriod: parseInt(formData.dischargeEndPeriod),
        maxCyclesPerDay: parseInt(formData.maxCyclesPerDay),
      };

      // Only include configJson if provided
      if (formData.configJson.trim()) {
        try {
          requestBody.configJson = JSON.parse(formData.configJson);
        } catch (e) {
          // JSON validation already happened in validateForm()
        }
      }

      const response = await fetch('/api/strategies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create strategy');
      }

      // Redirect to strategies list on success
      router.push(isDevMode ? '/dashboard/strategies?dev=true' : '/dashboard/strategies');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create strategy';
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Create New Strategy</h1>
          <p className="text-muted-foreground mt-1">
            Configure a new trading strategy for arbitrage simulations
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Strategy Configuration</CardTitle>
            <CardDescription>
              Define the parameters for your trading strategy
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

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Strategy Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="e.g., Peak Arbitrage Strategy"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="strategyType">Strategy Type *</Label>
                  <Select
                    value={formData.strategyType}
                    onValueChange={(value) => handleSelectChange('strategyType', value)}
                  >
                    <SelectTrigger id="strategyType" className={errors.strategyType ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Select strategy type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="simple_arbitrage">Simple Arbitrage</SelectItem>
                      <SelectItem value="threshold">Threshold Based</SelectItem>
                      <SelectItem value="ai_optimized">AI Optimized</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.strategyType && (
                    <p className="text-sm text-destructive">{errors.strategyType}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  name="description"
                  placeholder="Optional description of the strategy"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            {/* Trading Parameters */}
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Trading Parameters</h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="minSpreadThreshold">Min Spread Threshold (JPY/MWh) *</Label>
                  <Input
                    id="minSpreadThreshold"
                    name="minSpreadThreshold"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="5"
                    value={formData.minSpreadThreshold}
                    onChange={handleInputChange}
                    className={errors.minSpreadThreshold ? 'border-destructive' : ''}
                  />
                  {errors.minSpreadThreshold && (
                    <p className="text-sm text-destructive">{errors.minSpreadThreshold}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Minimum price spread required to trigger a trade
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxCyclesPerDay">Max Cycles Per Day *</Label>
                  <Input
                    id="maxCyclesPerDay"
                    name="maxCyclesPerDay"
                    type="number"
                    step="1"
                    min="1"
                    max="10"
                    placeholder="2"
                    value={formData.maxCyclesPerDay}
                    onChange={handleInputChange}
                    className={errors.maxCyclesPerDay ? 'border-destructive' : ''}
                  />
                  {errors.maxCyclesPerDay && (
                    <p className="text-sm text-destructive">{errors.maxCyclesPerDay}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Maximum charge/discharge cycles allowed per day
                  </p>
                </div>
              </div>
            </div>

            {/* Period Configuration */}
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Period Configuration</h3>
              <p className="text-sm text-muted-foreground">
                JEPX periods are 30-minute intervals (1-48), where period 1 = 00:00-00:30
              </p>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 border rounded-lg space-y-4 bg-muted/30">
                  <h4 className="font-medium text-green-600 dark:text-green-400">Charge Periods</h4>
                  <div className="grid gap-4 grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="chargeStartPeriod">Start Period *</Label>
                      <Input
                        id="chargeStartPeriod"
                        name="chargeStartPeriod"
                        type="number"
                        step="1"
                        min="1"
                        max="48"
                        placeholder="1"
                        value={formData.chargeStartPeriod}
                        onChange={handleInputChange}
                        className={errors.chargeStartPeriod ? 'border-destructive' : ''}
                      />
                      {errors.chargeStartPeriod && (
                        <p className="text-sm text-destructive">{errors.chargeStartPeriod}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="chargeEndPeriod">End Period *</Label>
                      <Input
                        id="chargeEndPeriod"
                        name="chargeEndPeriod"
                        type="number"
                        step="1"
                        min="1"
                        max="48"
                        placeholder="12"
                        value={formData.chargeEndPeriod}
                        onChange={handleInputChange}
                        className={errors.chargeEndPeriod ? 'border-destructive' : ''}
                      />
                      {errors.chargeEndPeriod && (
                        <p className="text-sm text-destructive">{errors.chargeEndPeriod}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 border rounded-lg space-y-4 bg-muted/30">
                  <h4 className="font-medium text-red-600 dark:text-red-400">Discharge Periods</h4>
                  <div className="grid gap-4 grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="dischargeStartPeriod">Start Period *</Label>
                      <Input
                        id="dischargeStartPeriod"
                        name="dischargeStartPeriod"
                        type="number"
                        step="1"
                        min="1"
                        max="48"
                        placeholder="25"
                        value={formData.dischargeStartPeriod}
                        onChange={handleInputChange}
                        className={errors.dischargeStartPeriod ? 'border-destructive' : ''}
                      />
                      {errors.dischargeStartPeriod && (
                        <p className="text-sm text-destructive">{errors.dischargeStartPeriod}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dischargeEndPeriod">End Period *</Label>
                      <Input
                        id="dischargeEndPeriod"
                        name="dischargeEndPeriod"
                        type="number"
                        step="1"
                        min="1"
                        max="48"
                        placeholder="36"
                        value={formData.dischargeEndPeriod}
                        onChange={handleInputChange}
                        className={errors.dischargeEndPeriod ? 'border-destructive' : ''}
                      />
                      {errors.dischargeEndPeriod && (
                        <p className="text-sm text-destructive">{errors.dischargeEndPeriod}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Configuration (JSON Editor) */}
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-medium">Advanced Configuration</h3>
                  <p className="text-sm text-muted-foreground">Custom strategy parameters (optional)</p>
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
              {showAdvancedConfig && (
                <div className="space-y-4">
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
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-4 pt-4 border-t">
              <Link href={`/dashboard/strategies${isDevMode ? '?dev=true' : ''}`}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isSubmitting}>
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
                  'Create Strategy'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
