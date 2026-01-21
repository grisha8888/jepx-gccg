import {
  pgTable,
  serial,
  text,
  timestamp,
  date,
  integer,
  decimal,
  boolean,
  json,
  bigint,
  varchar,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ============================================================================
// Better Auth Tables (required for authentication)
// ============================================================================

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ============================================================================
// Market Data Tables
// ============================================================================

export const spotPrices = pgTable('spot_prices', {
  id: serial('id').primaryKey(),
  datetime: timestamp('datetime', { withTimezone: true }).notNull().unique(),
  date: date('date').notNull(),
  periodId: integer('period_id').notNull(), // 1-48 (30-min periods)
  systemPrice: decimal('system_price', { precision: 10, scale: 2 }),
  hokkaidoPrice: decimal('hokkaido_price', { precision: 10, scale: 2 }),
  tohokuPrice: decimal('tohoku_price', { precision: 10, scale: 2 }),
  tokyoPrice: decimal('tokyo_price', { precision: 10, scale: 2 }),
  chuubuPrice: decimal('chuubu_price', { precision: 10, scale: 2 }),
  hokurikuPrice: decimal('hokuriku_price', { precision: 10, scale: 2 }),
  kansaiPrice: decimal('kansai_price', { precision: 10, scale: 2 }),
  chuugokuPrice: decimal('chuugoku_price', { precision: 10, scale: 2 }),
  shikokuPrice: decimal('shikoku_price', { precision: 10, scale: 2 }),
  kyushuPrice: decimal('kyushu_price', { precision: 10, scale: 2 }),
  contractedVolume: bigint('contracted_volume', { mode: 'number' }),
}, (table) => ({
  dateIdx: uniqueIndex('spot_prices_date_idx').on(table.date),
}));

export const demand = pgTable('demand', {
  id: serial('id').primaryKey(),
  datetime: timestamp('datetime', { withTimezone: true }).notNull().unique(),
  date: date('date').notNull(),
  hour: integer('hour').notNull(), // 0-23
  hokkaido: integer('hokkaido'),
  tohoku: integer('tohoku'),
  tokyo: integer('tokyo'),
  chuubu: integer('chuubu'),
  hokuriku: integer('hokuriku'),
  kansai: integer('kansai'),
  chuugoku: integer('chuugoku'),
  shikoku: integer('shikoku'),
  kyushu: integer('kyushu'),
}, (table) => ({
  dateIdx: uniqueIndex('demand_date_idx').on(table.date),
}));

export const weather = pgTable('weather', {
  id: serial('id').primaryKey(),
  date: date('date').notNull().unique(),
  // Temperature max/min for each city
  sapporoTmax: decimal('sapporo_tmax', { precision: 5, scale: 2 }),
  sapporoTmin: decimal('sapporo_tmin', { precision: 5, scale: 2 }),
  sendaiTmax: decimal('sendai_tmax', { precision: 5, scale: 2 }),
  sendaiTmin: decimal('sendai_tmin', { precision: 5, scale: 2 }),
  tokyoTmax: decimal('tokyo_tmax', { precision: 5, scale: 2 }),
  tokyoTmin: decimal('tokyo_tmin', { precision: 5, scale: 2 }),
  nagoyaTmax: decimal('nagoya_tmax', { precision: 5, scale: 2 }),
  nagoyaTmin: decimal('nagoya_tmin', { precision: 5, scale: 2 }),
  kanazawaTmax: decimal('kanazawa_tmax', { precision: 5, scale: 2 }),
  kanazawaTmin: decimal('kanazawa_tmin', { precision: 5, scale: 2 }),
  osakaTmax: decimal('osaka_tmax', { precision: 5, scale: 2 }),
  osakaTmin: decimal('osaka_tmin', { precision: 5, scale: 2 }),
  hiroshimaTmax: decimal('hiroshima_tmax', { precision: 5, scale: 2 }),
  hiroshimaTmin: decimal('hiroshima_tmin', { precision: 5, scale: 2 }),
  matsuyamaTmax: decimal('matsuyama_tmax', { precision: 5, scale: 2 }),
  matsuyamaTmin: decimal('matsuyama_tmin', { precision: 5, scale: 2 }),
  fukuokaTmax: decimal('fukuoka_tmax', { precision: 5, scale: 2 }),
  fukuokaTmin: decimal('fukuoka_tmin', { precision: 5, scale: 2 }),
});

// ============================================================================
// User Data Tables
// ============================================================================

export const batteryAssets = pgTable('battery_assets', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  epcoRegion: varchar('epco_region', { length: 20 }).notNull(),
  powerCapacityMw: decimal('power_capacity_mw', { precision: 10, scale: 2 }).notNull(),
  energyCapacityMwh: decimal('energy_capacity_mwh', { precision: 10, scale: 2 }).notNull(),
  durationHours: decimal('duration_hours', { precision: 5, scale: 2 }).notNull(),
  roundTripEfficiency: decimal('round_trip_efficiency', { precision: 5, scale: 4 }).notNull(),
  minSoc: decimal('min_soc', { precision: 5, scale: 4 }).notNull().default('0.1'),
  maxSoc: decimal('max_soc', { precision: 5, scale: 4 }).notNull().default('0.9'),
  degradationCost: decimal('degradation_cost', { precision: 10, scale: 2 }).default('0'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const strategies = pgTable('strategies', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  strategyType: varchar('strategy_type', { length: 50 }).notNull(), // simple_arbitrage, threshold, ai_optimized
  minSpreadThreshold: decimal('min_spread_threshold', { precision: 10, scale: 2 }),
  chargeStartPeriod: integer('charge_start_period'), // 1-48
  chargeEndPeriod: integer('charge_end_period'),
  dischargeStartPeriod: integer('discharge_start_period'),
  dischargeEndPeriod: integer('discharge_end_period'),
  maxCyclesPerDay: integer('max_cycles_per_day').default(2),
  configJson: json('config_json'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const simulations = pgTable('simulations', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  batteryAssetId: integer('battery_asset_id').notNull().references(() => batteryAssets.id),
  strategyId: integer('strategy_id').notNull().references(() => strategies.id),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('pending'), // pending, running, completed, failed
  totalRevenue: decimal('total_revenue', { precision: 15, scale: 2 }),
  totalCost: decimal('total_cost', { precision: 15, scale: 2 }),
  netPnl: decimal('net_pnl', { precision: 15, scale: 2 }),
  totalCycles: decimal('total_cycles', { precision: 10, scale: 2 }),
  avgDailyPnl: decimal('avg_daily_pnl', { precision: 15, scale: 2 }),
  resultSummary: json('result_summary'),
  aiExplanation: text('ai_explanation'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
});

export const simulationDailyResults = pgTable('simulation_daily_results', {
  id: serial('id').primaryKey(),
  simulationId: integer('simulation_id').notNull().references(() => simulations.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  chargeRevenue: decimal('charge_revenue', { precision: 15, scale: 2 }),
  dischargeRevenue: decimal('discharge_revenue', { precision: 15, scale: 2 }),
  degradationCost: decimal('degradation_cost', { precision: 15, scale: 2 }),
  netPnl: decimal('net_pnl', { precision: 15, scale: 2 }),
  cyclesUsed: decimal('cycles_used', { precision: 5, scale: 2 }),
  avgChargePrice: decimal('avg_charge_price', { precision: 10, scale: 2 }),
  avgDischargePrice: decimal('avg_discharge_price', { precision: 10, scale: 2 }),
  peakSpread: decimal('peak_spread', { precision: 10, scale: 2 }),
  dispatchSchedule: json('dispatch_schedule'), // 48 period actions
  aiReasoning: text('ai_reasoning'),
}, (table) => ({
  simDateIdx: uniqueIndex('sim_daily_results_sim_date_idx').on(table.simulationId, table.date),
}));

// ============================================================================
// AI Chat Tables
// ============================================================================

export const aiChats = pgTable('ai_chats', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  title: varchar('title', { length: 200 }),
  context: varchar('context', { length: 50 }).default('general'), // general, simulation, analysis
  contextId: integer('context_id'), // optional link to simulation
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const aiMessages = pgTable('ai_messages', {
  id: serial('id').primaryKey(),
  chatId: integer('chat_id').notNull().references(() => aiChats.id, { onDelete: 'cascade' }),
  role: varchar('role', { length: 20 }).notNull(), // user, assistant, system
  content: text('content').notNull(),
  toolCalls: json('tool_calls'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ============================================================================
// Type Exports
// ============================================================================

export type SpotPrice = typeof spotPrices.$inferSelect;
export type NewSpotPrice = typeof spotPrices.$inferInsert;

export type Demand = typeof demand.$inferSelect;
export type NewDemand = typeof demand.$inferInsert;

export type Weather = typeof weather.$inferSelect;
export type NewWeather = typeof weather.$inferInsert;

export type BatteryAsset = typeof batteryAssets.$inferSelect;
export type NewBatteryAsset = typeof batteryAssets.$inferInsert;

export type Strategy = typeof strategies.$inferSelect;
export type NewStrategy = typeof strategies.$inferInsert;

export type Simulation = typeof simulations.$inferSelect;
export type NewSimulation = typeof simulations.$inferInsert;

export type SimulationDailyResult = typeof simulationDailyResults.$inferSelect;
export type NewSimulationDailyResult = typeof simulationDailyResults.$inferInsert;

export type AiChat = typeof aiChats.$inferSelect;
export type NewAiChat = typeof aiChats.$inferInsert;

export type AiMessage = typeof aiMessages.$inferSelect;
export type NewAiMessage = typeof aiMessages.$inferInsert;

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;

export type Session = typeof session.$inferSelect;
export type NewSession = typeof session.$inferInsert;

export type Account = typeof account.$inferSelect;
export type NewAccount = typeof account.$inferInsert;
