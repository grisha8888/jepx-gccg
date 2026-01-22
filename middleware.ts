import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware to track user activity and refresh sessions
 *
 * This middleware:
 * 1. Tracks user activity via API calls and page navigations
 * 2. Adds activity timestamp to response headers for client-side tracking
 * 3. Ensures sessions are refreshed periodically through Better Auth's built-in mechanisms
 */
export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Add headers to enable activity tracking
  response.headers.set('x-activity-timestamp', Date.now().toString());

  // For authenticated requests, the session will be automatically refreshed
  // by Better Auth based on the updateAge configuration (30 minutes)

  return response;
}

export const config = {
  matcher: [
    // Match all paths except for static files and API routes that don't need activity tracking
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
