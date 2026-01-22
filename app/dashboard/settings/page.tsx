'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme } from '@/components/theme-provider';
import { getDefaultRegion, setDefaultRegion, getDefaultDateRange, setDefaultDateRange } from '@/lib/user-settings';
import { useToast } from '@/components/ui/use-toast';
import { useSession } from '@/lib/auth-client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useSearchParams } from 'next/navigation';

// EPCO regions from app_spec.txt
const EPCO_REGIONS = [
  { value: 'hokkaido', label: 'Hokkaido' },
  { value: 'tohoku', label: 'Tohoku' },
  { value: 'tokyo', label: 'Tokyo' },
  { value: 'chuubu', label: 'Chubu' },
  { value: 'hokuriku', label: 'Hokuriku' },
  { value: 'kansai', label: 'Kansai' },
  { value: 'chuugoku', label: 'Chugoku' },
  { value: 'shikoku', label: 'Shikoku' },
  { value: 'kyushu', label: 'Kyushu' },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [defaultRegion, setDefaultRegionState] = React.useState('kyushu');
  const [defaultDateRange, setDefaultDateRangeState] = React.useState('30');
  const [isMounted, setIsMounted] = React.useState(false);
  const [userData, setUserData] = React.useState<{ name?: string; email?: string; image?: string } | null>(null);

  // Development mode bypass for UI testing
  const devMode = searchParams.get('dev') === 'true' && process.env.NODE_ENV === 'development';

  // Load settings from localStorage on mount
  React.useEffect(() => {
    setIsMounted(true);
    setDefaultRegionState(getDefaultRegion());
    setDefaultDateRangeState(getDefaultDateRange());

    // Set dev mode user data
    if (devMode) {
      setUserData({
        name: 'Dev User',
        email: 'dev@example.com',
        image: undefined,
      });
    }
  }, [devMode]);

  // Update user data when session changes (non-dev mode)
  React.useEffect(() => {
    if (session?.user && !devMode) {
      setUserData({
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      });
    }
  }, [session, devMode]);

  // Get user initials for avatar fallback
  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Handle theme toggle
  const handleThemeChange = (checked: boolean) => {
    const newTheme = checked ? 'dark' : 'light';
    setTheme(newTheme);
  };

  // Handle default region change
  const handleRegionChange = (region: string) => {
    setDefaultRegionState(region);
    setDefaultRegion(region);
    toast({
      title: 'Default region updated',
      description: `Default region set to ${EPCO_REGIONS.find(r => r.value === region)?.label}`,
    });
  };

  // Handle default date range change
  const handleDateRangeChange = (days: string) => {
    setDefaultDateRangeState(days);
    setDefaultDateRange(days);
    toast({
      title: 'Default date range updated',
      description: `Default date range set to ${days} days`,
    });
  };

  // Check if dark mode is enabled
  const isDarkMode = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">
          Manage your preferences and account settings
        </p>
      </div>

      {/* Theme Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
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
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
            Appearance
          </CardTitle>
          <CardDescription>
            Customize how the application looks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="dark-mode">Dark Mode</Label>
              <p className="text-sm text-muted-foreground">
                Toggle between light and dark themes
              </p>
            </div>
            <Switch
              id="dark-mode"
              checked={isDarkMode}
              onCheckedChange={handleThemeChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Default Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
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
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Default Preferences
          </CardTitle>
          <CardDescription>
            Set default values for filters and views
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-2">
            <Label htmlFor="default-region">Default EPCO Region</Label>
            <Select value={defaultRegion} onValueChange={handleRegionChange} disabled={!isMounted}>
              <SelectTrigger id="default-region" className="w-full md:w-[280px]">
                <SelectValue placeholder={isMounted ? "Select region" : "Loading..."} />
              </SelectTrigger>
              <SelectContent>
                {EPCO_REGIONS.map((region) => (
                  <SelectItem key={region.value} value={region.value}>
                    {region.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              This region will be pre-selected in price explorer and dashboard
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="default-date-range">Default Date Range</Label>
            <Select value={defaultDateRange} onValueChange={handleDateRangeChange} disabled={!isMounted}>
              <SelectTrigger id="default-date-range" className="w-full md:w-[280px]">
                <SelectValue placeholder={isMounted ? "Select date range" : "Loading..."} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="14">Last 14 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="60">Last 60 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Default time period for charts and data views
            </p>
          </div>
        </CardContent>
      </Card>

      {/* User Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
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
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            User Profile
          </CardTitle>
          <CardDescription>
            Your account information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarImage src={userData?.image || undefined} alt={userData?.name || 'User'} />
              <AvatarFallback className="bg-primary/10 text-primary text-lg">
                {getInitials(userData?.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-foreground">{userData?.name || 'User'}</p>
              <p className="text-sm text-muted-foreground">
                {userData?.email || 'No email'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Signed in via Google OAuth
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* About Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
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
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
            About
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Application</span>
              <span className="font-medium">JEPX Shadow Trading POC</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Version</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Purpose</span>
              <span className="font-medium">BESS Arbitrage Simulation</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
