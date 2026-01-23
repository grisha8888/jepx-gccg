import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { user, account, session } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Dev-only API endpoint to reset test user
 * Deletes existing test user and recreates with known password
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
    // First, delete any existing test user (cascade to sessions and accounts)
    const existingUsers = await db
      .select()
      .from(user)
      .where(eq(user.email, TEST_USER.email))
      .limit(1);

    if (existingUsers.length > 0) {
      const userId = existingUsers[0].id;

      // Delete sessions first (cascade should handle this, but let's be explicit)
      await db.delete(session).where(eq(session.userId, userId));

      // Delete accounts
      await db.delete(account).where(eq(account.userId, userId));

      // Delete user
      await db.delete(user).where(eq(user.email, TEST_USER.email));

      console.log('✅ Deleted existing test user');
    }

    // Now create fresh user
    let signUpResult;
    try {
      signUpResult = await auth.api.signUpEmail({
        body: {
          email: TEST_USER.email,
          password: TEST_USER.password,
          name: TEST_USER.name
        }
      });
    } catch (signUpError: any) {
      return NextResponse.json({
        error: 'Failed to create user after deletion',
        details: signUpError.message || String(signUpError)
      }, { status: 500 });
    }

    // Verify the password works
    try {
      await auth.api.signInEmail({
        body: {
          email: TEST_USER.email,
          password: TEST_USER.password
        }
      });
    } catch (signInError: any) {
      return NextResponse.json({
        error: 'User created but password verification failed',
        details: signInError.message || String(signInError)
      }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Test user reset successfully',
      user: signUpResult.user,
      password: '123123123',
      loginTest: 'PASSED'
    });

  } catch (error: any) {
    return NextResponse.json({
      error: 'Failed to reset test user',
      details: error.message || String(error)
    }, { status: 500 });
  }
}
