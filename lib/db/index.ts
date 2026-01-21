import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Use JEPX_DATABASE_URL if available, otherwise DATABASE_URL, with fallback to local dev
const connectionString = process.env.JEPX_DATABASE_URL ||
  (process.env.DATABASE_URL?.includes('jepx_shadow_trading')
    ? process.env.DATABASE_URL
    : 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

// Log the connection string for debugging (remove in production)
console.log('Database connection string:', connectionString.replace(/:[^:@]+@/, ':****@'));

// Lazy initialization to prevent connection errors during module load
let queryClient: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!dbInstance) {
    console.log('Initializing database connection...');
    queryClient = postgres(connectionString);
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
