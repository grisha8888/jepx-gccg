import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

/**
 * Dev-only API endpoint to create/verify test user
 * This bypasses CSRF for development purposes by using server-side API
 */
export async function POST() {
  // Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not allowed in production' }, { status: 403 });
  }

  const TEST_USER = {
    email: 'test@nocodegdn.com',
    password: '123123123',
    name: 'Test User'
  };

  try {
    // Try to sign up using Better Auth server API
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: TEST_USER.email,
        password: TEST_USER.password,
        name: TEST_USER.name
      }
    });

    return NextResponse.json({
      message: 'Test user created successfully',
      user: signUpResult.data?.user,
      password: '123123123'
    });

  } catch (signUpError: any) {
    // Check if user already exists
    const errorMsg = String(signUpError.message || signUpError || '');

    if (errorMsg.includes('already exists') ||
        errorMsg.includes('UNPROCESSABLE_ENTITY')) {
      // User exists - try to sign in to verify password
      try {
        const signInResult = await auth.api.signInEmail({
          body: {
            email: TEST_USER.email,
            password: TEST_USER.password
          }
        });

        if (signInResult.error) {
          return NextResponse.json({
            error: 'User exists but password verification failed',
            details: signInResult.error,
            hint: 'The user may have been created with a different password. Delete the user from the database and try again.',
            debug: {
              email: TEST_USER.email,
              expectedPassword: TEST_USER.password
            }
          }, { status: 400 });
        }

        return NextResponse.json({
          message: 'Test user already exists with correct password',
          user: signInResult.data?.user,
          password: '123123123'
        });

      } catch (signInError: any) {
        return NextResponse.json({
          error: 'User exists but sign-in failed',
          details: signInError.message || String(signInError),
          hint: 'The user exists but the password may be incorrect'
        }, { status: 400 });
      }
    }

    // Some other error
    return NextResponse.json({
      error: 'Failed to create user',
      details: errorMsg
    }, { status: 500 });
  }
}
