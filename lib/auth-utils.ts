import { auth } from './auth';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

// Dev mode test user for UI testing without real OAuth
const DEV_TEST_USER = {
  id: 'dev-test-user-001',
  name: 'Test User',
  email: 'test@example.com',
  emailVerified: true,
  image: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

export async function getSession() {
  try {
    const headersList = await headers();

    // Check for dev mode bypass in development
    if (process.env.NODE_ENV === 'development') {
      const referer = headersList.get('referer') || '';
      const devModeHeader = headersList.get('x-dev-mode');
      if (referer.includes('dev=true') || devModeHeader === 'true') {
        return {
          user: DEV_TEST_USER,
          session: {
            id: 'dev-session-001',
            userId: DEV_TEST_USER.id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        };
      }
    }

    // Try real auth, but if it fails in dev mode, allow bypass
    try {
      return await auth.api.getSession({
        headers: headersList,
      });
    } catch (authError) {
      // In development, if no real session, check for dev mode indicators again
      if (process.env.NODE_ENV === 'development') {
        const url = headersList.get('x-url') || '';
        const origin = headersList.get('origin') || '';
        if (origin.includes('localhost') || url.includes('dev=true')) {
          return {
            user: DEV_TEST_USER,
            session: {
              id: 'dev-session-001',
              userId: DEV_TEST_USER.id,
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          };
        }
      }
      throw authError;
    }
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: 'Unauthorized', message: 'Authentication required' },
        { status: 401 }
      ),
      session: null,
      user: null,
    };
  }
  return {
    error: null,
    session,
    user: session.user,
  };
}
