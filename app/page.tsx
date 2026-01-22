'use client';

import { signIn, useSession, authClient } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoadingEmail, setIsLoadingEmail] = useState(false);
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);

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
    setIsLoadingGoogle(true);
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
      setIsLoadingGoogle(false);
    }
  };

  const validateForm = (): boolean => {
    let isValid = true;

    // Clear previous errors
    setEmailError('');
    setPasswordError('');

    // Validate email
    if (!email.trim()) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }

    // Validate password
    if (!password) {
      setPasswordError('Password is required');
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      isValid = false;
    }

    return isValid;
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous login error
    setLoginError('');

    // Validate form before submission
    if (!validateForm()) {
      return;
    }

    setIsLoadingEmail(true);

    // First try to sign in
    const signInResult = await authClient.signIn.email({
      email,
      password,
    });

    if (signInResult.error) {
      // Generic error message - don't reveal whether email exists or password is wrong
      setLoginError('Invalid email or password');
      setIsLoadingEmail(false);
      return;
    }

    // Success - user will be redirected by useEffect
  };

  // Show loading state only after mount to avoid hydration mismatch
  // Server and client both render the full content initially
  const isLoading = mounted && isPending;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header Section */}
        <div className="text-center mb-8 space-y-3">
          <div className="mx-auto w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50">JEPX Shadow Trading</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Battery energy storage arbitrage simulation for the Japan Electric Power Exchange wholesale electricity market.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {/* Email/Password Login Form */}
          <form onSubmit={handleEmailSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="test@nocodegdn.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                  if (loginError) setLoginError('');
                }}
                className={emailError ? 'border-destructive' : ''}
                disabled={isLoadingEmail || isLoadingGoogle || isLoading}
                autoComplete="email"
                aria-invalid={!!emailError}
                required
              />
              {emailError && (
                <p className="text-sm text-destructive">{emailError}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (loginError) setLoginError('');
                }}
                className={passwordError ? 'border-destructive' : ''}
                disabled={isLoadingEmail || isLoadingGoogle || isLoading}
                autoComplete="current-password"
                aria-invalid={!!passwordError}
                required
              />
              {passwordError && (
                <p className="text-sm text-destructive">{passwordError}</p>
              )}
            </div>

            {/* Generic login error message */}
            {loginError && (
              <div className="rounded-md bg-destructive/15 p-3">
                <p className="text-sm font-medium text-destructive">{loginError}</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isLoadingEmail || isLoadingGoogle || isLoading}
            >
              {isLoadingEmail ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Separator - TEMPORARILY DISABLED
              Hidden while Google OAuth button is disabled.
          */}
          <div className="relative hidden">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                Or continue with
              </span>
            </div>
          </div>

          {/* Google Sign In - TEMPORARILY DISABLED
              Button hidden to focus UI on email/password login.
              Functionality preserved for future use.
          */}
          <div className="hidden">
            <Button
              onClick={handleGoogleSignIn}
              disabled={isLoadingGoogle || isLoadingEmail || isLoading}
              variant="outline"
              className="w-full"
            >
              {isLoadingGoogle ? 'Loading...' : 'Sign in with Google'}
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Test account: test@nocodegdn.com / 123123123
        </p>
      </div>
    </main>
  );
}
