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

    // Success - explicitly redirect to dashboard
    // Don't rely on useSession hook as it may not update immediately
    router.push('/dashboard');
    router.refresh();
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

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
          {/* Welcome Text */}
          <div className="text-center space-y-1">
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Welcome back</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Sign in to your account to continue</p>
          </div>

          {/* Email/Password Login Form */}
          <form onSubmit={handleEmailSignIn} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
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
                <p className="text-sm text-destructive flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">Password</Label>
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
                <p className="text-sm text-destructive flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {passwordError}
                </p>
              )}
            </div>

            {/* Generic login error message */}
            {loginError && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
                <p className="text-sm font-medium text-destructive flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  {loginError}
                </p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 text-base font-medium shadow-sm hover:shadow-md transition-shadow"
              disabled={isLoadingEmail || isLoadingGoogle || isLoading}
            >
              {isLoadingEmail ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

        </div>

        {/* Test Account Info */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
            <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Test account: <span className="font-mono font-medium">gssg@nocodegdn.com</span> / <span className="font-mono font-medium">123123123</span>
            </span>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © 2024 JEPX Shadow Trading. All rights reserved.
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            GSSG Solar - Proof of Concept
          </p>
        </footer>
      </div>
    </main>
  );
}
