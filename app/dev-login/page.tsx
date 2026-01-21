'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function DevLoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDevLogin = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // First try to sign in, if that fails try to sign up
      const signInResult = await authClient.signIn.email({
        email: 'dev@test.local',
        password: 'devpassword123',
      });

      if (signInResult.error) {
        // User doesn't exist, try to sign up
        const signUpResult = await authClient.signUp.email({
          email: 'dev@test.local',
          password: 'devpassword123',
          name: 'Dev User',
        });

        if (signUpResult.error) {
          setError(signUpResult.error.message || 'Failed to create dev user');
          return;
        }
      }

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Development Login</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This page is for development testing only.
            <br />
            Click the button below to sign in as a test user.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-md text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleDevLogin}
          disabled={isLoading}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-3 rounded-md font-medium transition-colors disabled:opacity-50"
        >
          {isLoading ? 'Signing in...' : 'Sign in as Dev User'}
        </button>

        <p className="text-xs text-muted-foreground">
          Test credentials: dev@test.local / devpassword123
        </p>
      </div>
    </div>
  );
}
