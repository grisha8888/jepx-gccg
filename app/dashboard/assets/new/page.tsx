'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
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
import { getDefaultRegion } from '@/lib/user-settings';

const EPCO_REGIONS = [
  { value: 'hokkaido', label: 'Hokkaido' },
  { value: 'tohoku', label: 'Tohoku' },
  { value: 'tokyo', label: 'Tokyo' },
  { value: 'chuubu', label: 'Chuubu' },
  { value: 'hokuriku', label: 'Hokuriku' },
  { value: 'kansai', label: 'Kansai' },
  { value: 'chuugoku', label: 'Chugoku' },
  { value: 'shikoku', label: 'Shikoku' },
  { value: 'kyushu', label: 'Kyushu' },
];

// Default values for common battery configurations
// Note: epcoRegion will be set from user preference in component
const DEFAULT_VALUES = {
  powerCapacityMw: '10',
  energyCapacityMwh: '40',
  durationHours: '4',
  roundTripEfficiency: '0.85',
  minSoc: '0.1',
  maxSoc: '0.9',
  degradationCost: '0',
};

interface FormErrors {
  name?: string;
  epcoRegion?: string;
  powerCapacityMw?: string;
  energyCapacityMwh?: string;
  durationHours?: string;
  roundTripEfficiency?: string;
  minSoc?: string;
  maxSoc?: string;
  degradationCost?: string;
}

export default function NewAssetPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isMounted, setIsMounted] = React.useState(false);
  // Use ref to track submission state immediately to prevent double-click
  const isSubmittingRef = React.useRef(false);

  // Form state with default values
  // Note: epcoRegion will be initialized from user preference in useEffect
  const [formData, setFormData] = React.useState({
    name: '',
    epcoRegion: 'kyushu', // Fallback default, will be overridden by user preference
    powerCapacityMw: DEFAULT_VALUES.powerCapacityMw,
    energyCapacityMwh: DEFAULT_VALUES.energyCapacityMwh,
    durationHours: DEFAULT_VALUES.durationHours,
    roundTripEfficiency: DEFAULT_VALUES.roundTripEfficiency,
    minSoc: DEFAULT_VALUES.minSoc,
    maxSoc: DEFAULT_VALUES.maxSoc,
    degradationCost: DEFAULT_VALUES.degradationCost,
  });

  // Load user's default region preference on mount
  React.useEffect(() => {
    setIsMounted(true);
    const userDefaultRegion = getDefaultRegion();
    setFormData((prev) => ({
      ...prev,
      epcoRegion: userDefaultRegion,
    }));
  }, []);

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({ ...prev, epcoRegion: value }));
    if (errors.epcoRegion) {
      setErrors((prev) => ({ ...prev, epcoRegion: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Asset name is required';
    }

    // Region validation
    if (!formData.epcoRegion) {
      newErrors.epcoRegion = 'EPCO region is required';
    }

    // Power capacity validation
    const powerCapacity = parseFloat(formData.powerCapacityMw);
    if (isNaN(powerCapacity) || powerCapacity <= 0) {
      newErrors.powerCapacityMw = 'Power capacity must be a positive number';
    }

    // Energy capacity validation
    const energyCapacity = parseFloat(formData.energyCapacityMwh);
    if (isNaN(energyCapacity) || energyCapacity <= 0) {
      newErrors.energyCapacityMwh = 'Energy capacity must be a positive number';
    }

    // Duration validation
    const duration = parseFloat(formData.durationHours);
    if (isNaN(duration) || duration <= 0) {
      newErrors.durationHours = 'Duration must be a positive number';
    }

    // Efficiency validation (0-1 range)
    const efficiency = parseFloat(formData.roundTripEfficiency);
    if (isNaN(efficiency) || efficiency <= 0 || efficiency > 1) {
      newErrors.roundTripEfficiency = 'Efficiency must be between 0 and 1';
    }

    // Min SOC validation (0-1 range)
    const minSoc = parseFloat(formData.minSoc);
    if (isNaN(minSoc) || minSoc < 0 || minSoc > 1) {
      newErrors.minSoc = 'Min SOC must be between 0 and 1';
    }

    // Max SOC validation (0-1 range)
    const maxSoc = parseFloat(formData.maxSoc);
    if (isNaN(maxSoc) || maxSoc < 0 || maxSoc > 1) {
      newErrors.maxSoc = 'Max SOC must be between 0 and 1';
    }

    // Min SOC must be less than Max SOC
    if (!isNaN(minSoc) && !isNaN(maxSoc) && minSoc >= maxSoc) {
      newErrors.minSoc = 'Min SOC must be less than Max SOC';
    }

    // Degradation cost validation
    const degradationCost = parseFloat(formData.degradationCost);
    if (isNaN(degradationCost) || degradationCost < 0) {
      newErrors.degradationCost = 'Degradation cost must be 0 or positive';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Prevent double-click submission using ref check
    // This is checked immediately before state update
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
      // Check if we're in dev mode (URL has dev=true)
      const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

      const response = await fetch('/api/assets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode && { 'x-dev-mode': 'true' }),
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          epcoRegion: formData.epcoRegion,
          powerCapacityMw: parseFloat(formData.powerCapacityMw),
          energyCapacityMwh: parseFloat(formData.energyCapacityMwh),
          durationHours: parseFloat(formData.durationHours),
          roundTripEfficiency: parseFloat(formData.roundTripEfficiency),
          minSoc: parseFloat(formData.minSoc),
          maxSoc: parseFloat(formData.maxSoc),
          degradationCost: parseFloat(formData.degradationCost),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to create asset');
      }

      // Show success toast
      toast({
        title: 'Asset created successfully',
        description: `"${formData.name.trim()}" has been added to your battery assets.`,
      });

      // Redirect to assets list on success (preserve dev mode)
      router.push(isDevMode ? '/dashboard/assets?dev=true' : '/dashboard/assets');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create asset';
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
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');
            router.push(isDevMode ? '/dashboard/assets?dev=true' : '/dashboard/assets');
          }}
        >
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
          >
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Create New Asset</h1>
          <p className="text-muted-foreground">
            Configure a new battery energy storage system
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Asset Configuration</CardTitle>
            <CardDescription>
              Enter the specifications for your battery asset
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Submit Error */}
            {submitError && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {submitError}
              </div>
            )}

            {/* Basic Info */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Asset Name *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g., Kyushu Battery 1"
                  value={formData.name}
                  onChange={handleInputChange}
                  className={errors.name ? 'border-destructive' : ''}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="epcoRegion">EPCO Region *</Label>
                <Select value={formData.epcoRegion} onValueChange={handleSelectChange}>
                  <SelectTrigger id="epcoRegion" className={errors.epcoRegion ? 'border-destructive' : ''}>
                    <SelectValue placeholder="Select a region" />
                  </SelectTrigger>
                  <SelectContent>
                    {EPCO_REGIONS.map((region) => (
                      <SelectItem key={region.value} value={region.value}>
                        {region.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.epcoRegion && (
                  <p className="text-sm text-destructive">{errors.epcoRegion}</p>
                )}
              </div>
            </div>

            {/* Capacity */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="powerCapacityMw">Power Capacity (MW) *</Label>
                <Input
                  id="powerCapacityMw"
                  name="powerCapacityMw"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="10"
                  value={formData.powerCapacityMw}
                  onChange={handleInputChange}
                  className={errors.powerCapacityMw ? 'border-destructive' : ''}
                />
                {errors.powerCapacityMw && (
                  <p className="text-sm text-destructive">{errors.powerCapacityMw}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="energyCapacityMwh">Energy Capacity (MWh) *</Label>
                <Input
                  id="energyCapacityMwh"
                  name="energyCapacityMwh"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="40"
                  value={formData.energyCapacityMwh}
                  onChange={handleInputChange}
                  className={errors.energyCapacityMwh ? 'border-destructive' : ''}
                />
                {errors.energyCapacityMwh && (
                  <p className="text-sm text-destructive">{errors.energyCapacityMwh}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="durationHours">Duration (Hours) *</Label>
                <Input
                  id="durationHours"
                  name="durationHours"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="4"
                  value={formData.durationHours}
                  onChange={handleInputChange}
                  className={errors.durationHours ? 'border-destructive' : ''}
                />
                {errors.durationHours && (
                  <p className="text-sm text-destructive">{errors.durationHours}</p>
                )}
              </div>
            </div>

            {/* Performance */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="roundTripEfficiency">Round Trip Efficiency (0-1) *</Label>
                <Input
                  id="roundTripEfficiency"
                  name="roundTripEfficiency"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  placeholder="0.85"
                  value={formData.roundTripEfficiency}
                  onChange={handleInputChange}
                  className={errors.roundTripEfficiency ? 'border-destructive' : ''}
                />
                {errors.roundTripEfficiency && (
                  <p className="text-sm text-destructive">{errors.roundTripEfficiency}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Typical value: 0.85 (85% efficiency)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="degradationCost">Degradation Cost (JPY/MWh)</Label>
                <Input
                  id="degradationCost"
                  name="degradationCost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={formData.degradationCost}
                  onChange={handleInputChange}
                  className={errors.degradationCost ? 'border-destructive' : ''}
                />
                {errors.degradationCost && (
                  <p className="text-sm text-destructive">{errors.degradationCost}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Cost per cycle for battery wear
                </p>
              </div>
            </div>

            {/* State of Charge Limits */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="minSoc">Minimum SOC (0-1) *</Label>
                <Input
                  id="minSoc"
                  name="minSoc"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  placeholder="0.1"
                  value={formData.minSoc}
                  onChange={handleInputChange}
                  className={errors.minSoc ? 'border-destructive' : ''}
                />
                {errors.minSoc && (
                  <p className="text-sm text-destructive">{errors.minSoc}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Minimum state of charge (e.g., 0.1 = 10%)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxSoc">Maximum SOC (0-1) *</Label>
                <Input
                  id="maxSoc"
                  name="maxSoc"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  placeholder="0.9"
                  value={formData.maxSoc}
                  onChange={handleInputChange}
                  className={errors.maxSoc ? 'border-destructive' : ''}
                />
                {errors.maxSoc && (
                  <p className="text-sm text-destructive">{errors.maxSoc}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Maximum state of charge (e.g., 0.9 = 90%)
                </p>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-4 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');
                  router.push(isDevMode ? '/dashboard/assets?dev=true' : '/dashboard/assets');
                }}
              >
                Cancel
              </Button>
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
                  'Create Asset'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
