# JEPX Shadow Trading - Frontend Technical Architecture

> **Purpose:** Reference document for backend development. Describes the frontend's data models, API contracts, authentication flow, and business logic so the backend can be built to serve this frontend.

---

## 1. System Overview

**JEPX Shadow Trading** is a Battery Energy Storage System (BESS) arbitrage simulation platform for the Japanese Electricity Power Exchange (JEPX). Users configure virtual battery assets and trading strategies, then backtest them against historical JEPX spot prices across Japan's 9 EPCO regions.

**Current state:** The frontend is a full-stack Next.js 16 app with API routes that talk directly to PostgreSQL via Drizzle ORM. The backend repo will replace these API routes.

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.1.4 (App Router, React 19) |
| Language | TypeScript 5.3 |
| Styling | Tailwind CSS 3.4 + shadcn/ui (Radix primitives) |
| Charts | Recharts 2.10 |
| Server State | TanStack React Query 5.17 |
| Auth | Better Auth 0.5 (email/password + Google OAuth) |
| ORM | Drizzle ORM 0.29 (PostgreSQL) |
| AI | Vercel AI SDK 3.0 via OpenRouter (Claude 3.5 Sonnet default) |
| CSV Parsing | csv-parse 5.5 |
| Validation | Zod 3.22 |

---

## 2. Database Schema

All tables use PostgreSQL. Decimal fields use string representation on the wire (Drizzle returns decimals as strings).

### 2.1 Authentication Tables (Better Auth)

```
user
  id              text        PK
  name            text        NOT NULL
  email           text        NOT NULL, UNIQUE
  email_verified  boolean     NOT NULL, default false
  image           text        nullable
  created_at      timestamp   NOT NULL, default now()
  updated_at      timestamp   NOT NULL, default now()

session
  id              text        PK
  expires_at      timestamp   NOT NULL
  token           text        UNIQUE, nullable
  created_at      timestamp   NOT NULL, default now()
  updated_at      timestamp   NOT NULL, default now()
  ip_address      text        nullable
  user_agent      text        nullable
  user_id         text        NOT NULL, FK -> user.id ON DELETE CASCADE

account
  id                        text        PK
  account_id                text        NOT NULL
  provider_id               text        NOT NULL
  user_id                   text        NOT NULL, FK -> user.id ON DELETE CASCADE
  access_token              text        nullable
  refresh_token             text        nullable
  id_token                  text        nullable
  access_token_expires_at   timestamp   nullable
  refresh_token_expires_at  timestamp   nullable
  scope                     text        nullable
  password                  text        nullable (hashed, scrypt)
  created_at                timestamp   NOT NULL, default now()
  updated_at                timestamp   NOT NULL, default now()

verification
  id              text        PK
  identifier      text        NOT NULL
  value           text        NOT NULL
  expires_at      timestamp   NOT NULL
  created_at      timestamp   NOT NULL, default now()
  updated_at      timestamp   NOT NULL, default now()
```

**Auth config:**
- Password hashing: scrypt (N=16384, r=16, p=1)
- Session expiration: 7 days
- Session update age: 30 minutes
- Password length: 8-128 characters
- Providers: email/password, Google OAuth

### 2.2 Market Data Tables

```
spot_prices
  id                  serial      PK
  datetime            timestamptz NOT NULL, UNIQUE
  date                date        NOT NULL
  period_id           integer     NOT NULL          -- 1-48 (30-min periods, JEPX standard)
  system_price        decimal(10,2)                 -- JPY/kWh
  hokkaido_price      decimal(10,2)
  tohoku_price        decimal(10,2)
  tokyo_price         decimal(10,2)
  chuubu_price        decimal(10,2)
  hokuriku_price      decimal(10,2)
  kansai_price        decimal(10,2)
  chuugoku_price      decimal(10,2)
  shikoku_price       decimal(10,2)
  kyushu_price        decimal(10,2)
  contracted_volume   bigint                        -- MWh

demand
  id          serial      PK
  datetime    timestamptz NOT NULL, UNIQUE
  date        date        NOT NULL
  hour        integer     NOT NULL          -- 0-23
  hokkaido    integer                       -- MW
  tohoku      integer
  tokyo       integer
  chuubu      integer
  hokuriku    integer
  kansai      integer
  chuugoku    integer
  shikoku     integer
  kyushu      integer

weather
  id              serial      PK
  date            date        NOT NULL, UNIQUE
  sapporo_tmax    decimal(5,2)              -- degrees Celsius
  sapporo_tmin    decimal(5,2)
  sendai_tmax     decimal(5,2)
  sendai_tmin     decimal(5,2)
  tokyo_tmax      decimal(5,2)
  tokyo_tmin      decimal(5,2)
  nagoya_tmax     decimal(5,2)
  nagoya_tmin     decimal(5,2)
  kanazawa_tmax   decimal(5,2)
  kanazawa_tmin   decimal(5,2)
  osaka_tmax      decimal(5,2)
  osaka_tmin      decimal(5,2)
  hiroshima_tmax  decimal(5,2)
  hiroshima_tmin  decimal(5,2)
  matsuyama_tmax  decimal(5,2)
  matsuyama_tmin  decimal(5,2)
  fukuoka_tmax    decimal(5,2)
  fukuoka_tmin    decimal(5,2)
```

**EPCO Region to Weather City mapping:**
| Region | City |
|--------|------|
| Hokkaido | Sapporo |
| Tohoku | Sendai |
| Tokyo | Tokyo |
| Chuubu | Nagoya |
| Hokuriku | Kanazawa |
| Kansai | Osaka |
| Chuugoku | Hiroshima |
| Shikoku | Matsuyama |
| Kyushu | Fukuoka |

### 2.3 User Data Tables

```
battery_assets
  id                      serial          PK
  user_id                 text            NOT NULL
  name                    varchar(100)    NOT NULL
  epco_region             varchar(20)     NOT NULL
  power_capacity_mw       decimal(10,2)   NOT NULL
  energy_capacity_mwh     decimal(10,2)   NOT NULL
  duration_hours          decimal(5,2)    NOT NULL
  round_trip_efficiency   decimal(5,4)    NOT NULL        -- 0-1 (e.g. 0.8700)
  min_soc                 decimal(5,4)    NOT NULL, default 0.1
  max_soc                 decimal(5,4)    NOT NULL, default 0.9
  degradation_cost        decimal(10,2)   default 0       -- JPY/kWh per cycle
  is_active               boolean         NOT NULL, default true
  created_at              timestamp       NOT NULL, default now()
  updated_at              timestamp       NOT NULL, default now()

strategies
  id                      serial          PK
  user_id                 text            NOT NULL
  name                    varchar(100)    NOT NULL
  description             text            nullable
  strategy_type           varchar(50)     NOT NULL        -- 'simple_arbitrage' | 'threshold' | 'ai_optimized'
  min_spread_threshold    decimal(10,2)   nullable        -- JPY/kWh minimum spread to trade
  charge_start_period     integer         nullable        -- 1-48
  charge_end_period       integer         nullable        -- 1-48
  discharge_start_period  integer         nullable        -- 1-48
  discharge_end_period    integer         nullable        -- 1-48
  max_cycles_per_day      integer         default 2
  config_json             json            nullable        -- extensible config
  is_active               boolean         NOT NULL, default true
  created_at              timestamp       NOT NULL, default now()
  updated_at              timestamp       NOT NULL, default now()

simulations
  id                  serial          PK
  user_id             text            NOT NULL
  name                varchar(100)    NOT NULL
  battery_asset_id    integer         NOT NULL, FK -> battery_assets.id
  strategy_id         integer         NOT NULL, FK -> strategies.id
  start_date          date            NOT NULL
  end_date            date            NOT NULL
  status              varchar(20)     NOT NULL, default 'pending'  -- pending | running | completed | failed
  total_revenue       decimal(15,2)   nullable
  total_cost          decimal(15,2)   nullable
  net_pnl             decimal(15,2)   nullable
  total_cycles        decimal(10,2)   nullable
  avg_daily_pnl       decimal(15,2)   nullable
  result_summary      json            nullable        -- { daysSimulated, profitableDays, avgSpread }
  ai_explanation      text            nullable        -- LLM-generated summary
  created_at          timestamp       NOT NULL, default now()
  completed_at        timestamp       nullable

simulation_daily_results
  id                  serial          PK
  simulation_id       integer         NOT NULL, FK -> simulations.id ON DELETE CASCADE
  date                date            NOT NULL
  charge_revenue      decimal(15,2)   nullable        -- negative (cost of buying)
  discharge_revenue   decimal(15,2)   nullable        -- positive (revenue from selling)
  degradation_cost    decimal(15,2)   nullable
  net_pnl             decimal(15,2)   nullable
  cycles_used         decimal(5,2)    nullable
  avg_charge_price    decimal(10,2)   nullable
  avg_discharge_price decimal(10,2)   nullable
  peak_spread         decimal(10,2)   nullable
  dispatch_schedule   json            nullable        -- array of 48 strings: 'idle' | 'charge' | 'discharge'
  ai_reasoning        text            nullable

  UNIQUE INDEX: (simulation_id, date)
```

### 2.4 AI Chat Tables

```
ai_chats
  id          serial          PK
  user_id     text            NOT NULL
  title       varchar(200)    nullable
  context     varchar(50)     default 'general'  -- 'general' | 'simulation' | 'analysis'
  context_id  integer         nullable           -- optional FK to simulation
  created_at  timestamp       NOT NULL, default now()
  updated_at  timestamp       NOT NULL, default now()

ai_messages
  id          serial          PK
  chat_id     integer         NOT NULL, FK -> ai_chats.id ON DELETE CASCADE
  role        varchar(20)     NOT NULL            -- 'user' | 'assistant' | 'system'
  content     text            NOT NULL
  tool_calls  json            nullable
  created_at  timestamp       NOT NULL, default now()
```

---

## 3. API Endpoints (Full Contract)

All endpoints require authentication unless noted. Auth is via session cookie. All responses are JSON unless noted.

### 3.1 Battery Assets

#### `GET /api/assets`
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | query, string | "50" | Page size |
| offset | query, string | "0" | Pagination offset |

**Response 200:**
```json
{
  "assets": [BatteryAsset],
  "pagination": { "limit": number, "offset": number, "hasMore": boolean }
}
```

#### `POST /api/assets`
**Body:**
```json
{
  "name": "string (required)",
  "epcoRegion": "string (required)",
  "powerCapacityMw": "number (required)",
  "energyCapacityMwh": "number (required)",
  "durationHours": "number (required)",
  "roundTripEfficiency": "number (required)",
  "minSoc": "number (optional, default 0.1)",
  "maxSoc": "number (optional, default 0.9)",
  "degradationCost": "number (optional, default 0)"
}
```
**Response 201:** `{ "asset": BatteryAsset }`

#### `GET /api/assets/:id`
**Response 200:** `{ "asset": BatteryAsset }`
**403** if user doesn't own the asset. **404** if not found.

#### `PUT /api/assets/:id`
**Body:** Partial BatteryAsset fields (all optional). Also accepts `isActive`.
**Response 200:** `{ "asset": BatteryAsset }`

#### `DELETE /api/assets/:id`
**Response 200:** `{ "success": true, "message": "Asset deleted" }`
**409** if simulations reference this asset:
```json
{ "error": "...", "hasDependencies": true, "simulationCount": number }
```

---

### 3.2 Strategies

#### `GET /api/strategies`
Same pagination pattern as assets (limit/offset, default 50).

**Response 200:**
```json
{
  "strategies": [Strategy],
  "pagination": { "limit": number, "offset": number, "hasMore": boolean }
}
```

#### `POST /api/strategies`
**Body:**
```json
{
  "name": "string (required)",
  "strategyType": "'simple_arbitrage' | 'threshold' | 'ai_optimized' (required)",
  "description": "string (optional)",
  "minSpreadThreshold": "number (optional)",
  "chargeStartPeriod": "number 1-48 (optional)",
  "chargeEndPeriod": "number 1-48 (optional)",
  "dischargeStartPeriod": "number 1-48 (optional)",
  "dischargeEndPeriod": "number 1-48 (optional)",
  "maxCyclesPerDay": "number (optional, default 2)",
  "configJson": "any (optional)"
}
```
**Response 201:** `{ "strategy": Strategy }`

#### `GET /api/strategies/:id`
**Response 200:** `{ "strategy": Strategy }`

#### `PUT /api/strategies/:id`
Partial update, validates `strategyType` if provided.

#### `DELETE /api/strategies/:id`
**Response 200:** `{ "success": true, "message": "Strategy deleted" }`

---

### 3.3 Simulations

#### `GET /api/simulations`
Default limit is **5** (not 50 like other resources).

**Response 200:**
```json
{
  "simulations": [{
    "id": number,
    "name": string,
    "status": string,
    "netPnl": string,
    "startDate": string,
    "endDate": string,
    "createdAt": timestamp,
    "completedAt": timestamp | null,
    "totalRevenue": string,
    "totalCost": string,
    "totalCycles": string,
    "avgDailyPnl": string,
    "batteryAssetId": number,
    "strategyId": number,
    "batteryAssetName": string,
    "strategyName": string
  }],
  "pagination": { "limit": number, "offset": number, "hasMore": boolean }
}
```

#### `POST /api/simulations`
Creates AND runs the simulation synchronously. Returns completed simulation.

**Body:**
```json
{
  "name": "string (required)",
  "batteryAssetId": "number (required)",
  "strategyId": "number (required)",
  "startDate": "YYYY-MM-DD (required)",
  "endDate": "YYYY-MM-DD (required)"
}
```
**Response 201:** Completed simulation object.
**404** if battery asset or strategy not found.

#### `GET /api/simulations/:id`
Returns simulation with joined asset/strategy info and all daily results.

**Query params:**
- `format=csv` - Returns CSV download instead of JSON

**Response 200 (JSON):**
```json
{
  "simulation": {
    ...simulationFields,
    "batteryAssetName": string,
    "batteryAsset": { "id", "name", "epcoRegion", "powerCapacityMw", "energyCapacityMwh", "roundTripEfficiency" },
    "strategyName": string,
    "strategy": { "id", "name", "description", "strategyType" },
    "dailyResults": [SimulationDailyResult]  // dispatch_schedule excluded from list
  }
}
```

#### `DELETE /api/simulations/:id`
Daily results cascade-delete automatically.
**Response 200:** `{ "success": true }`

#### `POST /api/simulations/:id/rerun`
Creates a new simulation with same parameters as the original. Runs it.
**Response 200:**
```json
{
  "success": true,
  "simulation": Simulation,
  "message": "Simulation re-created successfully..."
}
```

---

### 3.4 Market Data - Prices

#### `GET /api/prices/spot`
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| region | query | "kyushu" | system, hokkaido, tohoku, tokyo, chuubu, hokuriku, kansai, chuugoku, shikoku, kyushu |
| startDate | query | - | YYYY-MM-DD |
| endDate | query | - | YYYY-MM-DD |
| resolution | query | "daily" | "daily" or "30min" |

**Response 200 (daily):**
```json
{
  "data": [{ "date": string, "avgPrice": number, "minPrice": number, "maxPrice": number, "totalVolume": number }],
  "region": string, "resolution": string, "count": number
}
```

**Response 200 (30min):**
```json
{
  "data": [{ "id": number, "datetime": string, "date": string, "periodId": number, "price": number, "volume": number }],
  "region": string, "resolution": string, "count": number
}
```

#### `GET /api/prices/export`
Same query params as spot. Returns CSV file download.

---

### 3.5 Market Data - Demand

#### `GET /api/demand`
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| regions | query | "kyushu" | Comma-separated region names |
| startDate | query | - | YYYY-MM-DD |
| endDate | query | - | YYYY-MM-DD |

**Response 200:**
```json
{
  "data": [{ "datetime": string, "date": string, "hour": number, ...regionValues }],
  "regions": [string],
  "stats": { "peakDemand": number, "minDemand": number, "avgDemand": number, "peakHour": number },
  "hourlyProfile": [{ "hour": number, "avgDemand": number }],
  "count": number
}
```

#### `GET /api/demand/export`
Same query params. Returns CSV.

---

### 3.6 Market Data - Weather

#### `GET /api/weather`
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| startDate | query | - | YYYY-MM-DD |
| endDate | query | - | YYYY-MM-DD |
| cities | query | - | Comma-separated city names |

**Response 200:** Array of weather rows with requested city columns.

#### `GET /api/weather/export`
| Param | Default |
|-------|---------|
| cities | "fukuoka" |
Returns CSV.

---

### 3.7 Data Import

All import endpoints accept `multipart/form-data` with a `file` field containing CSV.

#### `POST /api/import/spot-prices`
Additional form field: `overwrite` ("true"/"false")

**CSV columns (flexible header mapping):**
`datetime, date, period_id, system_price, hokkaido_price, tohoku_price, tokyo_price, chuubu_price, hokuriku_price, kansai_price, chuugoku_price, shikoku_price, kyushu_price, contracted_volume`

**Response 200:**
```json
{
  "success": true,
  "message": string,
  "stats": {
    "totalRows": number, "validRecords": number, "inserted": number,
    "updated": number, "skipped": number, "parseErrors": number
  },
  "errors": ["first 10 errors"]
}
```

#### `POST /api/import/demand`
**CSV columns:** `datetime, date, hour, hokkaido, tohoku, tokyo, chuubu, hokuriku, kansai, chuugoku, shikoku, kyushu`

#### `POST /api/import/weather`
**CSV columns:** `date, sapporo_tmax, sapporo_tmin, sendai_tmax, sendai_tmin, tokyo_tmax, tokyo_tmin, nagoya_tmax, nagoya_tmin, kanazawa_tmax, kanazawa_tmin, osaka_tmax, osaka_tmin, hiroshima_tmax, hiroshima_tmin, matsuyama_tmax, matsuyama_tmin, fukuoka_tmax, fukuoka_tmin`

All import responses follow the same shape as spot-prices (success, message, stats, errors).

---

### 3.8 AI Chat

#### `POST /api/ai/chat`
**Body:**
```json
{
  "messages": [{ "role": "user"|"assistant", "content": string }],
  "context": "general"|"simulation"|"analysis",
  "contextId": number,
  "contextData": {
    "simulationName": string,
    "batteryAssetName": string,
    "strategyName": string,
    "netPnl": string,
    "status": string
  }
}
```
**Response:** Streaming AI data stream (Vercel AI SDK format).

**AI Tools available during chat:**
| Tool | Purpose |
|------|---------|
| `get_spot_prices` | Query historical prices by region/date |
| `find_similar_days` | Find days with similar price patterns |
| `calculate_arbitrage` | Calculate arbitrage opportunity for given params |
| `get_simulation_results` | Retrieve user's simulation results |

#### `GET /api/ai/chats`
**Response 200:**
```json
{
  "chats": [{ "id", "title", "context", "contextId", "createdAt", "updatedAt", "messageCount" }]
}
```

#### `GET /api/ai/chats/:id`
**Response 200:**
```json
{
  "chat": AiChat,
  "messages": [AiMessage]
}
```

#### `DELETE /api/ai/chats/:id`
**Response 200:** `{ "success": true, "message": "Chat deleted" }`

---

### 3.9 Dashboard

#### `GET /api/dashboard/stats`
| Param | Default | Description |
|-------|---------|-------------|
| region | "kyushu" | Price region for spread calculation |

**Response 200:**
```json
{
  "todaySpread": number | null,
  "todaySpreadChange": number | null,
  "avgSpread30d": number | null,
  "avgDailyPnl": number | null,
  "bestSimulationRoi": number | null,
  "bestSimulationName": string | null,
  "totalSimulations": number,
  "dataAvailable": boolean,
  "region": string
}
```

---

## 4. Authentication Flow

```
Browser                      Frontend                      Backend
  |                             |                             |
  |-- Visit /dashboard -------->|                             |
  |                             |-- middleware checks cookie -->|
  |                             |<-- no session: redirect / ---|
  |<-- Redirect to / ----------|                             |
  |                             |                             |
  |-- Login (email/pass) ----->|                             |
  |                             |-- POST /api/auth/sign-in -->|
  |                             |<-- Set-Cookie: session -----|
  |<-- Redirect /dashboard ----|                             |
  |                             |                             |
  |-- Any API call ----------->|                             |
  |                             |-- Cookie: session_token --->|
  |                             |   requireAuth() validates   |
  |                             |<-- 200 or 401 --------------|
```

**Session cookie names checked (in order):**
1. `better-auth.session_token`
2. `__Secure-better-auth.session_token`
3. `session_token`
4. `__Secure-session_token`

**Dev mode bypass:** In development, `x-dev-mode: true` header or `?dev=true` query param authenticates as user `dev-test-user-001`.

---

## 5. Simulation Engine (Core Business Logic)

This is the most critical piece for the backend. Currently runs server-side in Next.js.

### Algorithm: Simple Arbitrage

```
For each day in [startDate, endDate]:
  1. Fetch 48 half-hour spot prices for the asset's EPCO region
  2. Skip days with < 48 periods of data
  3. Filter prices into charge window and discharge window (by period ranges)
  4. Sort charge prices ascending (buy cheap), discharge prices descending (sell expensive)
  5. Calculate peak spread = max(discharge) - min(charge)
  6. If spread < minSpreadThreshold: skip day (all idle)
  7. Calculate usable capacity = (maxSoc - minSoc) * energyCapacityMwh
  8. Execute up to maxCyclesPerDay:
     a. CHARGE: Pick lowest-price periods in charge window
        - Energy per period = powerCapacityMw * 0.5 MWh
        - Cost = energy * price / roundTripEfficiency
        - Update SOC (capped at maxSoc)
     b. DISCHARGE: Pick highest-price periods in discharge window
        - Revenue = energy * efficiency * price
        - Update SOC (floored at minSoc)
  9. Degradation cost = cyclesUsed * usableCapacity * degradationCostPerKwh
  10. Net P&L = dischargeRevenue + chargeRevenue - degradationCost
  11. Store dispatch schedule (48-element array of 'idle'|'charge'|'discharge')
```

**Key parameters:**
- SOC starts at midpoint: `(minSoc + maxSoc) / 2`
- Energy per 30-min period: `powerCapacityMw * 0.5` MWh
- Charge cost accounts for efficiency loss on INPUT
- Discharge revenue accounts for efficiency loss on OUTPUT
- Financial values rounded to 2 decimal places

**After simulation completes:**
- Save daily results to `simulation_daily_results`
- Update simulation record with totals
- Fire-and-forget: generate AI explanation via LLM

---

## 6. EPCO Regions

Valid region identifiers used throughout the system:

| Region | DB Column Prefix | Price Column | Default |
|--------|-----------------|--------------|---------|
| Hokkaido | hokkaido | hokkaido_price | |
| Tohoku | tohoku | tohoku_price | |
| Tokyo | tokyo | tokyo_price | |
| Chuubu | chuubu | chuubu_price | |
| Hokuriku | hokuriku | hokuriku_price | |
| Kansai | kansai | kansai_price | |
| Chuugoku | chuugoku | chuugoku_price | |
| Shikoku | shikoku | shikoku_price | |
| Kyushu | kyushu | kyushu_price | Yes |

The "system" price is also available for spot prices only.

---

## 7. Frontend Pages & What They Need

| Route | Backend Dependencies |
|-------|---------------------|
| `/` | Auth endpoints (sign-in, sign-up, Google OAuth) |
| `/dashboard` | `GET /api/dashboard/stats`, `GET /api/simulations` (limit=5) |
| `/dashboard/prices` | `GET /api/prices/spot` |
| `/dashboard/demand` | `GET /api/demand` |
| `/dashboard/weather` | `GET /api/weather` |
| `/dashboard/assets` | Full CRUD `/api/assets` |
| `/dashboard/assets/new` | `POST /api/assets` |
| `/dashboard/assets/:id` | `GET /api/assets/:id` |
| `/dashboard/assets/:id/edit` | `GET + PUT /api/assets/:id` |
| `/dashboard/strategies` | Full CRUD `/api/strategies` |
| `/dashboard/strategies/new` | `POST /api/strategies` |
| `/dashboard/strategies/:id` | `GET + PUT /api/strategies/:id` |
| `/dashboard/simulations` | `GET /api/simulations` |
| `/dashboard/simulations/new` | `POST /api/simulations`, `GET /api/assets`, `GET /api/strategies` |
| `/dashboard/simulations/:id` | `GET /api/simulations/:id` |
| `/dashboard/simulations/compare` | Multiple `GET /api/simulations/:id` |
| `/dashboard/import` | All import endpoints |
| `/dashboard/settings` | User settings (currently localStorage) |

---

## 8. Environment Variables

```
DATABASE_URL              # PostgreSQL connection string
BETTER_AUTH_SECRET        # Auth signing secret
BETTER_AUTH_URL           # Auth base URL (e.g., http://localhost:3000)
GOOGLE_CLIENT_ID          # Google OAuth client ID
GOOGLE_CLIENT_SECRET      # Google OAuth client secret
OPENROUTER_API_KEY        # OpenRouter API key for AI chat
OPENROUTER_MODEL          # AI model override (default: anthropic/claude-3.5-sonnet)
NEXT_PUBLIC_APP_URL       # Public app URL
```

---

## 9. Common Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error / missing fields |
| 401 | Not authenticated |
| 403 | Authenticated but not authorized (wrong user) |
| 404 | Resource not found |
| 409 | Conflict (e.g., can't delete asset with dependent simulations) |
| 500 | Server error |
| 503 | Service unavailable (missing API config) |

---

## 10. Key Implementation Notes for Backend

1. **Decimal handling:** All financial fields are stored as `decimal` in PostgreSQL and returned as **strings** over the wire. The frontend parses them with `parseFloat()`.

2. **Pagination:** Assets and strategies default to limit=50. Simulations default to limit=5. All use offset-based pagination with `hasMore` flag.

3. **Ownership:** Every user-data table has a `user_id` column. API routes check that the authenticated user owns the resource (403 if not).

4. **Simulation is synchronous:** `POST /api/simulations` blocks until the simulation completes and returns the full result. For long date ranges this could take seconds.

5. **AI explanation is async:** After simulation completes, an AI explanation is generated fire-and-forget. The frontend polls or re-fetches to get it.

6. **CSV import is flexible:** Header matching is case-insensitive and supports multiple naming conventions (e.g., `period_id`, `Period ID`, `periodId`).

7. **Cascade deletes:** Deleting a simulation cascades to its daily results. Deleting a chat cascades to its messages. Deleting a user cascades to sessions and accounts.

8. **No cascade on asset/strategy delete:** The frontend checks for dependent simulations before allowing asset deletion (409 response).

9. **JEPX periods:** Each day has exactly 48 half-hour periods (00:00-00:30 = period 1, 23:30-24:00 = period 48).

10. **Market data is shared:** `spot_prices`, `demand`, and `weather` tables are NOT per-user. All users see the same market data.
