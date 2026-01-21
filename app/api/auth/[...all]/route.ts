import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';
import { NextRequest, NextResponse } from 'next/server';

const handler = toNextJsHandler(auth);

// Rewrite /session to /get-session for Better Auth client compatibility
// Client v0.5.x calls /session but server only exposes /get-session
function rewriteRequest(request: NextRequest): NextRequest {
  const url = new URL(request.url);
  if (url.pathname === '/api/auth/session') {
    url.pathname = '/api/auth/get-session';
    return new NextRequest(url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      cache: request.cache,
      credentials: request.credentials,
      integrity: request.integrity,
      keepalive: request.keepalive,
      mode: request.mode,
      redirect: request.redirect,
      referrer: request.referrer,
      referrerPolicy: request.referrerPolicy,
      signal: request.signal,
    });
  }
  return request;
}

// Wrap handlers with error handling to prevent 404/500 console errors
async function safeHandler(request: NextRequest, method: 'GET' | 'POST') {
  const url = new URL(request.url);
  const isSessionRequest = url.pathname.endsWith('/session') || url.pathname.endsWith('/get-session');

  // Rewrite /session to /get-session
  const rewrittenRequest = rewriteRequest(request);

  try {
    const handlerFn = method === 'GET' ? handler.GET : handler.POST;
    if (!handlerFn) {
      return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const response = await handlerFn(rewrittenRequest);

    // If Better Auth returns 401/404 for session requests (no session found or DB error),
    // convert to a 200 with null session to prevent console errors in browser
    if (isSessionRequest && (response.status === 404 || response.status === 401)) {
      return NextResponse.json({ session: null, user: null }, { status: 200 });
    }

    return response;
  } catch (error) {
    // Log server-side for debugging but return proper JSON response
    console.error(`Auth ${method} error:`, error instanceof Error ? error.message : error);

    // For session requests, return empty session instead of error
    // This prevents console errors on the client side
    if (isSessionRequest) {
      return NextResponse.json({ session: null, user: null }, { status: 200 });
    }

    // For other auth errors, return a proper error response
    return NextResponse.json(
      { error: 'Authentication service unavailable' },
      { status: 503 }
    );
  }
}

export async function GET(request: NextRequest) {
  return safeHandler(request, 'GET');
}

export async function POST(request: NextRequest) {
  return safeHandler(request, 'POST');
}
