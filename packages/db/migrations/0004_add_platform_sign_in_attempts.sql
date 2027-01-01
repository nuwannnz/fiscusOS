CREATE TABLE "platform_sign_in_attempts" (
	"subject_hash" text PRIMARY KEY NOT NULL,
	"attempts" integer NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"forget_at" timestamp with time zone NOT NULL,
	CONSTRAINT "platform_sign_in_attempts_subject_hash_check" CHECK ("platform_sign_in_attempts"."subject_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE INDEX "platform_sign_in_attempts_forget_at_index" ON "platform_sign_in_attempts" USING btree ("forget_at");--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "platform_sign_in_attempts" TO fiscus_platform;--> statement-breakpoint
GRANT SELECT, DELETE ON "platform_sessions" TO fiscus_platform;
