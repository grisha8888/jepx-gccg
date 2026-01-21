import { createAuthClient } from 'better-auth/react';

// Use relative URL so it works on any port
export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
});

export const { signIn, signOut, useSession } = authClient;
