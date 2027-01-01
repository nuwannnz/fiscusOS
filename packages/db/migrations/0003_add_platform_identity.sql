CREATE TABLE "platform_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"secret_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_sessions_secret_hash_check" CHECK ("platform_sessions"."secret_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "platform_users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"status" text NOT NULL,
	"role" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_users_status_check" CHECK ("platform_users"."status" IN ('active', 'deactivated')),
	CONSTRAINT "platform_users_role_check" CHECK ("platform_users"."role" IN ('platform-admin', 'platform-staff')),
	CONSTRAINT "platform_users_password_hash_check" CHECK ("platform_users"."password_hash" LIKE '$argon2id$%')
);
--> statement-breakpoint
ALTER TABLE "platform_sessions" ADD CONSTRAINT "platform_sessions_user_id_platform_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."platform_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "platform_users_email_key" ON "platform_users" USING btree (lower("email"));--> statement-breakpoint
GRANT SELECT, INSERT ON "platform_users" TO fiscus_platform;--> statement-breakpoint
GRANT INSERT ON "platform_sessions" TO fiscus_platform;
