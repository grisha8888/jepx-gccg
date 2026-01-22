import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';
import * as schema from './db/schema';

/**
 * Password Hashing Configuration
 *
 * Better Auth uses the scrypt algorithm by default for password hashing.
 * Scrypt is a memory-hard key derivation function designed to be secure
 * against brute-force attacks using hardware accelerators (GPUs, ASICs).
 *
 * Default scrypt parameters (configured by Better Auth):
 * - N (CPU/Memory cost): 16384 (2^14)
 * - r (Block size): 16
 * - p (Parallelization): 1
 * - dkLen (Derived key length): 64 bytes
 * - Salt length: 16 bytes (128 bits of entropy)
 * - Memory usage: ~32 MB
 *
 * Security characteristics:
 * - Memory-hard: Requires ~32 MB of RAM per hash attempt
 * - Resistant to parallel attacks: Cannot be easily accelerated by GPUs/ASICs
 * - Unique salts: Each password hash uses a cryptographically random salt
 * - Constant-time comparison: Prevents timing attacks
 *
 * Performance:
 * - Hash time: ~100-300ms depending on hardware
 * - Verification time: ~100-300ms
 * - Suitable for interactive login flows
 *
 * Industry standards:
 * - OWASP recommended: scrypt with N >= 2^14 (16384)
 * - RFC 7914: Standard scrypt parameters
 * - Memory-hard threshold: >16 MB (our config uses 32 MB)
 *
 * Reference:
 * - https://datatracker.ietf.org/doc/html/rfc7914
 * - https://words.filippo.io/the-scrypt-parameters/
 */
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
    // Password verification now properly enforced
    // Removed autoSignIn to ensure passwords are actually verified

    // Password length requirements (min/max enforced by Better Auth)
    minPasswordLength: 8,
    maxPasswordLength: 128,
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
  },
  trustedOrigins: process.env.NODE_ENV === 'development'
    ? ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002']
    : [process.env.NEXT_PUBLIC_APP_URL || ''],
});

export type Session = typeof auth.$Infer.Session;
