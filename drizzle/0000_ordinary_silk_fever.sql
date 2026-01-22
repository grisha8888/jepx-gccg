CREATE TABLE IF NOT EXISTS "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_chats" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" varchar(200),
	"context" varchar(50) DEFAULT 'general',
	"context_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"chat_id" integer NOT NULL,
	"role" varchar(20) NOT NULL,
	"content" text NOT NULL,
	"tool_calls" json,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "battery_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" varchar(100) NOT NULL,
	"epco_region" varchar(20) NOT NULL,
	"power_capacity_mw" numeric(10, 2) NOT NULL,
	"energy_capacity_mwh" numeric(10, 2) NOT NULL,
	"duration_hours" numeric(5, 2) NOT NULL,
	"round_trip_efficiency" numeric(5, 4) NOT NULL,
	"min_soc" numeric(5, 4) DEFAULT '0.1' NOT NULL,
	"max_soc" numeric(5, 4) DEFAULT '0.9' NOT NULL,
	"degradation_cost" numeric(10, 2) DEFAULT '0',
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "demand" (
	"id" serial PRIMARY KEY NOT NULL,
	"datetime" timestamp with time zone NOT NULL,
	"date" date NOT NULL,
	"hour" integer NOT NULL,
	"hokkaido" integer,
	"tohoku" integer,
	"tokyo" integer,
	"chuubu" integer,
	"hokuriku" integer,
	"kansai" integer,
	"chuugoku" integer,
	"shikoku" integer,
	"kyushu" integer,
	CONSTRAINT "demand_datetime_unique" UNIQUE("datetime")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "simulation_daily_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"simulation_id" integer NOT NULL,
	"date" date NOT NULL,
	"charge_revenue" numeric(15, 2),
	"discharge_revenue" numeric(15, 2),
	"degradation_cost" numeric(15, 2),
	"net_pnl" numeric(15, 2),
	"cycles_used" numeric(5, 2),
	"avg_charge_price" numeric(10, 2),
	"avg_discharge_price" numeric(10, 2),
	"peak_spread" numeric(10, 2),
	"dispatch_schedule" json,
	"ai_reasoning" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "simulations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" varchar(100) NOT NULL,
	"battery_asset_id" integer NOT NULL,
	"strategy_id" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"total_revenue" numeric(15, 2),
	"total_cost" numeric(15, 2),
	"net_pnl" numeric(15, 2),
	"total_cycles" numeric(10, 2),
	"avg_daily_pnl" numeric(15, 2),
	"result_summary" json,
	"ai_explanation" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "spot_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"datetime" timestamp with time zone NOT NULL,
	"date" date NOT NULL,
	"period_id" integer NOT NULL,
	"system_price" numeric(10, 2),
	"hokkaido_price" numeric(10, 2),
	"tohoku_price" numeric(10, 2),
	"tokyo_price" numeric(10, 2),
	"chuubu_price" numeric(10, 2),
	"hokuriku_price" numeric(10, 2),
	"kansai_price" numeric(10, 2),
	"chuugoku_price" numeric(10, 2),
	"shikoku_price" numeric(10, 2),
	"kyushu_price" numeric(10, 2),
	"contracted_volume" bigint,
	CONSTRAINT "spot_prices_datetime_unique" UNIQUE("datetime")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "strategies" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"strategy_type" varchar(50) NOT NULL,
	"min_spread_threshold" numeric(10, 2),
	"charge_start_period" integer,
	"charge_end_period" integer,
	"discharge_start_period" integer,
	"discharge_end_period" integer,
	"max_cycles_per_day" integer DEFAULT 2,
	"config_json" json,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "weather" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"sapporo_tmax" numeric(5, 2),
	"sapporo_tmin" numeric(5, 2),
	"sendai_tmax" numeric(5, 2),
	"sendai_tmin" numeric(5, 2),
	"tokyo_tmax" numeric(5, 2),
	"tokyo_tmin" numeric(5, 2),
	"nagoya_tmax" numeric(5, 2),
	"nagoya_tmin" numeric(5, 2),
	"kanazawa_tmax" numeric(5, 2),
	"kanazawa_tmin" numeric(5, 2),
	"osaka_tmax" numeric(5, 2),
	"osaka_tmin" numeric(5, 2),
	"hiroshima_tmax" numeric(5, 2),
	"hiroshima_tmin" numeric(5, 2),
	"matsuyama_tmax" numeric(5, 2),
	"matsuyama_tmin" numeric(5, 2),
	"fukuoka_tmax" numeric(5, 2),
	"fukuoka_tmin" numeric(5, 2),
	CONSTRAINT "weather_date_unique" UNIQUE("date")
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "sim_daily_results_sim_date_idx" ON "simulation_daily_results" ("simulation_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "spot_prices_date_idx" ON "spot_prices" ("date");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_chat_id_ai_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "ai_chats"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "simulation_daily_results" ADD CONSTRAINT "simulation_daily_results_simulation_id_simulations_id_fk" FOREIGN KEY ("simulation_id") REFERENCES "simulations"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "simulations" ADD CONSTRAINT "simulations_battery_asset_id_battery_assets_id_fk" FOREIGN KEY ("battery_asset_id") REFERENCES "battery_assets"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "simulations" ADD CONSTRAINT "simulations_strategy_id_strategies_id_fk" FOREIGN KEY ("strategy_id") REFERENCES "strategies"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
