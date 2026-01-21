'use client';

import { signIn, useSession } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    // Redirect authenticated users to dashboard
    if (session?.user) {
      router.push('/dashboard');
    }
  }, [session, router]);

  const handleGoogleSignIn = async () => {
    try {
      await signIn.social({
        provider: 'google',
        callbackURL: '/dashboard',
      });
    } catch (error) {
      console.error('Sign in error:', error);
    }
  };

  if (isPending) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <div className="text-center space-y-6">
          <h1 className="text-4xl font-bold">JEPX Shadow Trading</h1>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </main>
    );
  }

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
            className="inline-flex items-center justify-center rounded-md bg-primary px-8 py-3 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    </main>
  );
}
