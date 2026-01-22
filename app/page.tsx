'use client';

import { signIn, useSession } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/use-toast';

export default function Home() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { toast } = useToast();

  // Ensure consistent rendering between server and client
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Check for dev mode bypass
    if (mounted && typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const isDevMode = urlParams.get('dev') === 'true';

      // In dev mode, bypass authentication and redirect to dashboard
      if (isDevMode && process.env.NODE_ENV === 'development') {
        router.push('/dashboard?dev=true');
        return;
      }

      // Redirect authenticated users to dashboard
      if (session?.user) {
        router.push('/dashboard');
      }
    }
  }, [session, router, mounted]);

  const handleGoogleSignIn = async () => {
    const result = await signIn.social({
      provider: 'google',
      callbackURL: '/dashboard',
    }) as any;

    // better-auth returns {data, error} - check if there's an error
    if (result.error) {
      console.error('Sign in error:', result.error);
      const errorMessage = result.error?.message || (typeof result.error === 'string' ? result.error : 'An error occurred during sign in. Please try again.');
      toast({
        variant: 'destructive',
        title: 'Sign in failed',
        description: errorMessage,
      });
    }
  };

  // Show loading state only after mount to avoid hydration mismatch
  // Server and client both render the full content initially
  const isLoading = mounted && isPending;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold">JEPX Shadow Trading</h1>
        <p className="text-muted-foreground max-w-md">
          Battery energy storage arbitrage simulation for the Japan Electric Power Exchange
          wholesale electricity market.
        </p>
        <div className="mt-8">
          <button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="inline-flex items-center justify-center rounded-md bg-primary px-8 py-3 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Sign in with Google'}
          </button>
        </div>
      </div>
    </main>
  );
}
