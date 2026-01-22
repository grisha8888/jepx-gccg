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
      // Check if user doesn't exist - try to sign up
      const errorText = signInResult.error?.message || typeof signInResult.error === 'string' ? signInResult.error as string : 'Sign in failed';

      if (errorText.includes('not found') || errorText.includes('Invalid')) {
        // User doesn't exist, try to sign them up
        const signUpResult = await authClient.signUp.email({
          email,
          password,
          name: email.split('@')[0], // Use part of email as name
        });

        if (signUpResult.error) {
          toast({
            variant: 'destructive',
            title: 'Sign up failed',
            description: signUpResult.error?.message || 'Failed to create account. Please try again.',
          });
          setIsLoadingEmail(false);
          return;
        }
        // Success - user will be redirected by useEffect
      } else {
        toast({
          variant: 'destructive',
          title: 'Sign in failed',
          description: errorText,
        });
        setIsLoadingEmail(false);
        return;
      }
    }
    // Success - user will be redirected by useEffect
  };

  // Show loading state only after mount to avoid hydration mismatch
  // Server and client both render the full content initially
  const isLoading = mounted && isPending;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold">JEPX Shadow Trading</h1>
          <p className="text-muted-foreground">
            Battery energy storage arbitrage simulation for the Japan Electric Power Exchange
            wholesale electricity market.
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

            <Button
              type="submit"
              className="w-full"
              disabled={isLoadingEmail || isLoadingGoogle || isLoading}
            >
              {isLoadingEmail ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                Or continue with
              </span>
            </div>
          </div>

          {/* Google Sign In */}
          <Button
            onClick={handleGoogleSignIn}
            disabled={isLoadingGoogle || isLoadingEmail || isLoading}
            variant="outline"
            className="w-full"
          >
            {isLoadingGoogle ? 'Loading...' : 'Sign in with Google'}
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Test account: test@nocodegdn.com / 123123123
        </p>
      </div>
    </main>
  );
}
