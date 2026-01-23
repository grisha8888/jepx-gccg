'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sidebar } from '@/components/dashboard/sidebar';
import { signOut, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Toaster } from '@/components/ui/toaster';
import { getDefaultRegion } from '@/lib/user-settings';

// Helper function to get initials from name
function getInitials(name: string | undefined | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function DashboardLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const [userData, setUserData] = React.useState<{ name?: string; email?: string; image?: string } | null>(null);
  const [defaultRegion, setDefaultRegion] = React.useState('kyushu');
  const router = useRouter();
  const searchParams = useSearchParams();

  // Use the session hook for real-time session data
  const { data: session } = useSession();

  // Handle logout
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      // In dev mode, set logout flag in session storage to prevent re-authentication
      if (devMode) {
        sessionStorage.setItem('devModeLoggedOut', 'true');
      }
      // Clear authentication state immediately
      setIsAuthenticated(false);
      setUserData(null);
      // Redirect after state is cleared
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
      // Still clear state and redirect on error - better UX
      if (devMode) {
        sessionStorage.setItem('devModeLoggedOut', 'true');
      }
      setIsAuthenticated(false);
      setUserData(null);
      router.push('/');
    }
  };

  // Development mode bypass for UI testing (only in dev environment)
  const devMode = searchParams.get('dev') === 'true' && process.env.NODE_ENV === 'development';

  // Check authentication on client side
  React.useEffect(() => {
    // Skip auth check in dev mode for UI testing, but respect logout
    if (devMode) {
      // Check session storage for logout flag (persists across navigations)
      const hasLoggedOut = sessionStorage.getItem('devModeLoggedOut');
      if (hasLoggedOut === 'true') {
        // User has logged out in dev mode, don't auto-auth
        setIsAuthenticated(false);
        setUserData(null);
        setIsLoading(false);
        return;
      }
      setIsAuthenticated(true);
      setUserData({
        name: 'Dev User',
        email: 'dev@example.com',
        image: undefined,
      });
      setIsLoading(false);
      return;
    }

    async function checkAuth() {
      try {
        const response = await fetch('/api/auth/session');
        if (response.ok) {
          const data = await response.json();
          if (data?.user) {
            setIsAuthenticated(true);
            setUserData({
              name: data.user.name,
              email: data.user.email,
              image: data.user.image,
            });
          } else {
            router.push('/');
          }
        } else {
          router.push('/');
        }
      } catch (error) {
        router.push('/');
      } finally {
        setIsLoading(false);
      }
    }
    checkAuth();
  }, [router, devMode]);

  // Update user data when session changes
  React.useEffect(() => {
    if (session?.user && !devMode) {
      setUserData({
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      });
    }
  }, [session, devMode]);

  // Load default region from localStorage
  React.useEffect(() => {
    setDefaultRegion(getDefaultRegion());
  }, []);

  // Redirect to home if not authenticated in dev mode (after logout)
  React.useEffect(() => {
    if (devMode && !isLoading && !isAuthenticated) {
      // User is in dev mode but not authenticated (logged out)
      // Check if we're not already on the home page
      if (window.location.pathname !== '/') {
        router.push('/');
      }
    }
  }, [devMode, isLoading, isAuthenticated, router]);

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Don't render anything if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      {/* Mobile overlay when menu is open */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            {/* Mobile hamburger menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </Button>
            <h2 className="text-lg font-medium text-foreground">Dashboard</h2>
          </div>
          <div className="flex items-center gap-4">
            {/* Default region display from user settings */}
            <div className="text-sm text-muted-foreground">
              Region: <span className="font-medium text-foreground capitalize">{defaultRegion}</span>
            </div>
            {/* User profile - Feature #8 */}
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={userData?.image || undefined} alt={userData?.name || 'User'} />
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                  {getInitials(userData?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col">
                <span className="text-sm font-medium text-foreground leading-tight">
                  {userData?.name || 'User'}
                </span>
                <span className="text-xs text-muted-foreground leading-tight">
                  {userData?.email || ''}
                </span>
              </div>
            </div>
            {/* Logout button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-2"
            >
              {isLoggingOut ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Logging out...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Logout
                </>
              )}
            </Button>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
      <Toaster />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      }
    >
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
