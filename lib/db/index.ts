import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/jepx_shadow_trading';

// Lazy initialization to prevent connection errors during module load
let queryClient: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!dbInstance) {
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
