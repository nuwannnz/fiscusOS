CREATE TABLE "platform_one_time_links" (
	"user_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"secret_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "platform_one_time_links_user_id_purpose_pk" PRIMARY KEY("user_id","purpose"),
	CONSTRAINT "platform_one_time_links_purpose_check" CHECK ("platform_one_time_links"."purpose" IN ('invitation', 'email-verification', 'password-reset')),
	CONSTRAINT "platform_one_time_links_secret_hash_check" CHECK ("platform_one_time_links"."secret_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "platform_users" DROP CONSTRAINT "platform_users_status_check";--> statement-breakpoint
ALTER TABLE "platform_users" ALTER COLUMN "password_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "platform_one_time_links" ADD CONSTRAINT "platform_one_time_links_user_id_platform_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."platform_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "platform_one_time_links_secret_hash_key" ON "platform_one_time_links" USING btree ("secret_hash");--> statement-breakpoint
ALTER TABLE "platform_users" ADD CONSTRAINT "platform_users_active_check" CHECK ("platform_users"."status" <> 'active' OR "platform_users"."password_hash" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "platform_users" ADD CONSTRAINT "platform_users_status_check" CHECK ("platform_users"."status" IN ('invited', 'active', 'deactivated'));--> statement-breakpoint
GRANT UPDATE ("status", "role", "password_hash") ON "platform_users" TO fiscus_platform;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "platform_one_time_links" TO fiscus_platform;
