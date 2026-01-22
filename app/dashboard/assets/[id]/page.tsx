'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { BatteryAsset } from '@/lib/db/schema';
import { useToast } from '@/components/ui/use-toast';

const EPCO_REGION_LABELS: Record<string, string> = {
  hokkaido: 'Hokkaido',
  tohoku: 'Tohoku',
  tokyo: 'Tokyo',
  chuubu: 'Chuubu',
  hokuriku: 'Hokuriku',
  kansai: 'Kansai',
  chuugoku: 'Chugoku',
  shikoku: 'Shikoku',
  kyushu: 'Kyushu',
};

export default function AssetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [asset, setAsset] = React.useState<BatteryAsset | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isTogglingActive, setIsTogglingActive] = React.useState(false);

  const assetId = params?.id as string;

  // Check if we're in dev mode once on mount
  const isDevMode = typeof window !== 'undefined' && window.location.search.includes('dev=true');

  React.useEffect(() => {
    async function fetchAsset() {
      if (!assetId) return;

      try {
        const response = await fetch(`/api/assets/${assetId}`, {
          headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
        });
        if (!response.ok) {
          if (response.status === 401) {
            setError('Please log in to view this asset');
          } else if (response.status === 404) {
            setError('Asset not found');
          } else {
            setError('Failed to load asset');
          }
          return;
        }
        const data = await response.json();
        setAsset(data.asset);
      } catch (err) {
        setError('Failed to load asset');
      } finally {
        setIsLoading(false);
      }
    }
    fetchAsset();
  }, [assetId]);

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/assets">
            <Button variant="ghost" size="icon">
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
          </Link>
          <div>
            <div className="h-8 w-48 bg-muted animate-pulse rounded"></div>
            <div className="h-4 w-32 bg-muted animate-pulse rounded mt-2"></div>
          </div>
        </div>
        <Card>
          <CardContent className="py-12">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/assets">
            <Button variant="ghost" size="icon">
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
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Asset Details</h1>
          </div>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-muted-foreground mb-4"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Link href="/dashboard/assets">
              <Button variant="outline">Back to Assets</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Asset not found (shouldn't happen if error is properly set)
  if (!asset) {
    return null;
  }

  const regionLabel = EPCO_REGION_LABELS[asset.epcoRegion] || asset.epcoRegion;
  const efficiency = parseFloat(String(asset.roundTripEfficiency)) * 100;
  const minSoc = parseFloat(String(asset.minSoc)) * 100;
  const maxSoc = parseFloat(String(asset.maxSoc)) * 100;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/assets/${assetId}`, {
        method: 'DELETE',
        headers: isDevMode ? { 'x-dev-mode': 'true' } : {},
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete asset');
      }

      toast({
        title: 'Asset deleted',
        description: `"${asset.name}" has been successfully deleted.`,
      });

      // Redirect to assets list after a short delay
      setTimeout(() => {
        const redirectUrl = isDevMode ? '/dashboard/assets?dev=true' : '/dashboard/assets';
        router.push(redirectUrl);
      }, 1000);
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'An error occurred while deleting the asset',
        variant: 'destructive',
      });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleToggleActive = async () => {
    if (!asset) return;

    setIsTogglingActive(true);
    const newActiveState = !asset.isActive;

    try {
      const response = await fetch(`/api/assets/${assetId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(isDevMode ? { 'x-dev-mode': 'true' } : {}),
        },
        body: JSON.stringify({ isActive: newActiveState }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update asset status');
      }

      const data = await response.json();
      setAsset(data.asset);

      toast({
        title: 'Asset updated',
        description: `"${asset.name}" is now ${newActiveState ? 'active' : 'inactive'}.`,
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'An error occurred while updating the asset',
        variant: 'destructive',
      });
    } finally {
      setIsTogglingActive(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/assets">
            <Button variant="ghost" size="icon">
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
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{asset.name}</h1>
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  asset.isActive
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                }`}
              >
                {asset.isActive ? 'Active' : 'Inactive'}
              </span>
              <div className="flex items-center gap-2 ml-2">
                <span className="text-sm text-muted-foreground">
                  {asset.isActive ? 'Active' : 'Inactive'}
                </span>
                <Switch
                  checked={asset.isActive}
                  onCheckedChange={handleToggleActive}
                  disabled={isTogglingActive}
                />
              </div>
            </div>
            <p className="text-muted-foreground">{regionLabel} Region</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/assets/${asset.id}/edit${isDevMode ? '?dev=true' : ''}`}>
            <Button variant="outline">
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
                className="mr-2"
              >
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                <path d="m15 5 4 4" />
              </svg>
              Edit
            </Button>
          </Link>
          {!showDeleteConfirm ? (
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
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
                className="mr-2"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
              Delete
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Deleting...
                  </>
                ) : (
                  <>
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
                      className="mr-2"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                    Confirm Delete
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Capacity Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Capacity</CardTitle>
            <CardDescription>Power and energy specifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Power Capacity</span>
              <span className="font-semibold text-lg">{asset.powerCapacityMw} MW</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Energy Capacity</span>
              <span className="font-semibold text-lg">{asset.energyCapacityMwh} MWh</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Duration</span>
              <span className="font-semibold text-lg">{asset.durationHours} hours</span>
            </div>
          </CardContent>
        </Card>

        {/* Performance Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Performance</CardTitle>
            <CardDescription>Efficiency and operating parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Round Trip Efficiency</span>
              <span className="font-semibold text-lg">{efficiency.toFixed(0)}%</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Min SOC</span>
              <span className="font-semibold text-lg">{minSoc.toFixed(0)}%</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Max SOC</span>
              <span className="font-semibold text-lg">{maxSoc.toFixed(0)}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Costs Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Costs</CardTitle>
            <CardDescription>Operating costs and degradation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Degradation Cost</span>
              <span className="font-semibold text-lg">
                {asset.degradationCost ? `¥${asset.degradationCost}/MWh` : '¥0/MWh'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Metadata Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Information</CardTitle>
            <CardDescription>Asset metadata and timestamps</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Asset ID</span>
              <span className="font-mono text-sm">{asset.id}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Created</span>
              <span className="text-sm">
                {asset.createdAt
                  ? new Date(asset.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Last Updated</span>
              <span className="text-sm">
                {asset.updatedAt
                  ? new Date(asset.updatedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'N/A'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions Footer */}
      <Card>
        <CardContent className="py-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Use this asset in simulations to test trading strategies
            </p>
            <div className="flex gap-2">
              <Link href="/dashboard/simulations/new">
                <Button>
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
                    className="mr-2"
                  >
                    <polygon points="6 3 20 12 6 21 6 3" />
                  </svg>
                  Run Simulation
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
