import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware for authentication and activity tracking
 *
 * This middleware:
 * 1. Protects dashboard routes - redirects unauthenticated users to login
 * 2. Tracks user activity via API calls and page navigations
 * 3. Adds activity timestamp to response headers for client-side tracking
 * 4. Ensures sessions are refreshed periodically through Better Auth's built-in mechanisms
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Define protected routes (all dashboard routes)
  const isProtectedRoute = pathname.startsWith('/dashboard');

  // Define auth routes (redirect authenticated users away from login)
  const isAuthRoute = pathname === '/';

  // Get session token from cookies
  // Better Auth may use different cookie names depending on environment
  const sessionToken = request.cookies.get('better-auth.session_token')?.value ||
                      request.cookies.get('__Secure-better-auth.session_token')?.value ||
                      request.cookies.get('session_token')?.value ||
                      request.cookies.get('__Secure-session_token')?.value;

  // For protected routes, check authentication via cookie presence
  // (Full session validation happens on page load via useSession hook)
  if (isProtectedRoute) {
    if (!sessionToken) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  // If already authenticated and trying to access login page, redirect to dashboard
  if (isAuthRoute && sessionToken) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  // Continue to the requested route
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
