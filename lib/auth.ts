import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';
import * as schema from './db/schema';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // For development testing only - allows auto-verification
    autoSignIn: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days absolute expiration
    updateAge: 60 * 30, // Update session every 30 minutes of activity
    cookieCache: {
      maxAge: 60 * 30, // Cache session for 30 minutes
      enable: true,
    },
  },
  advanced: {
    // Enable session refresh on activity
    sessionRefresh: {
      enable: true,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
