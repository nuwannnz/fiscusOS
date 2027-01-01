ALTER TABLE "platform_sessions" ADD COLUMN "last_used_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD COLUMN "secret_started_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD COLUMN "next_secret_hash" text;--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD COLUMN "next_secret_salt" text;--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD COLUMN "old_secret_hashes" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD CONSTRAINT "platform_sessions_next_secret_hash_check" CHECK ("platform_sessions"."next_secret_hash" ~ '^[0-9a-f]{64}$');--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD CONSTRAINT "platform_sessions_old_secret_hashes_check" CHECK (array_to_string("platform_sessions"."old_secret_hashes", ',', '') ~ '^([0-9a-f]{64}(,[0-9a-f]{64})*)?$');--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD CONSTRAINT "platform_sessions_next_secret_check" CHECK (("platform_sessions"."next_secret_hash" IS NULL) = ("platform_sessions"."next_secret_salt" IS NULL));--> statement-breakpoint
GRANT UPDATE ("last_used_at", "secret_hash", "secret_started_at", "next_secret_hash", "next_secret_salt", "old_secret_hashes") ON "platform_sessions" TO fiscus_platform;
