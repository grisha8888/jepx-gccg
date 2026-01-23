import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Use JEPX_DATABASE_URL if available, otherwise DATABASE_URL
// Fallback to local dev only if neither is set
const connectionString = process.env.JEPX_DATABASE_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';

// Debug: Log which env var is being used
console.log('ENV CHECK - JEPX_DATABASE_URL:', process.env.JEPX_DATABASE_URL ? 'SET' : 'NOT SET');
console.log('ENV CHECK - DATABASE_URL:', process.env.DATABASE_URL ? 'SET' : 'NOT SET');
console.log('Database connection string:', connectionString.replace(/:[^:@]+@/, ':****@'));

// Lazy initialization to prevent connection errors during module load
let queryClient: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!dbInstance) {
    console.log('Initializing database connection...');
    // Add SSL support for Neon
    queryClient = postgres(connectionString, {
      ssl: connectionString.includes('neon.tech') ? 'require' : false,
      max: 1, // Limit connections for serverless
    });
    dbInstance = drizzle(queryClient, { schema });
  }
  return dbInstance;
}

// Legacy export for compatibility - will throw if DB not available
// Consider migrating to getDb() for lazy initialization
export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(target, prop) {
    return getDb()[prop as keyof typeof dbInstance];
  }
});

// Export schema for convenience
export * from './schema';
