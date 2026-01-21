import { auth } from './auth';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function getSession() {
  try {
    const headersList = await headers();
    return auth.api.getSession({
      headers: headersList,
    });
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
