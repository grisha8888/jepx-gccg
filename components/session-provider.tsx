'use client';

import { useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { startActivityTracking, stopActivityTracking } from '@/lib/session-activity-tracker';

/**
 * SessionActivityProvider Component
 *
 * This component:
 * 1. Starts activity tracking when user is authenticated
 * 2. Stops tracking when user logs out or unmounts
 * 3. Ensures sessions are refreshed based on user activity
 */
export function SessionActivityProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();

  useEffect(() => {
    // Only start tracking if user is authenticated
    if (session?.user) {
      startActivityTracking();

      // Cleanup on unmount or logout
      return () => {
        stopActivityTracking();
      };
    } else {
      // Stop tracking if user is not authenticated
      stopActivityTracking();
    }
  }, [session?.user]);

  return <>{children}</>;
}
