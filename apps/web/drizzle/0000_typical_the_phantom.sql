CREATE TABLE "ats_scores" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" text,
	"jd_hash" text,
	"overall_score" integer NOT NULL,
	"breakdown_json" jsonb,
	"top_issues" jsonb,
	"suggestions" jsonb,
	"is_paid_score" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resumes" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"original_file_url" text,
	"parsed_json" jsonb,
	"original_filename" text,
	"file_format" varchar(20),
	"parse_confidence" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"stripe_subscription_id" text,
	"stripe_customer_id" text,
	"tier" varchar(50) NOT NULL,
	"status" varchar(50) DEFAULT 'active' NOT NULL,
	"current_period_end" timestamp,
	"cancel_at_period_end" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "subscriptions_stripe_subscription_id_unique" UNIQUE("stripe_subscription_id")
);
--> statement-breakpoint
CREATE TABLE "transform_packs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"stripe_payment_id" text,
	"credits_purchased" integer NOT NULL,
	"credits_used" integer DEFAULT 0 NOT NULL,
	"purchased_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transforms" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"resume_id" text,
	"jd_text" text,
	"jd_text_hash" text,
	"jd_url" text,
	"aligned_resume_json" jsonb,
	"aligned_pdf_url" text,
	"tex_source_url" text,
	"template_used" varchar(50) DEFAULT 'classic',
	"ats_score" integer,
	"ats_breakdown_json" jsonb,
	"skills_gap" jsonb,
	"ai_suggested_items" jsonb,
	"status" varchar(50) DEFAULT 'pending' NOT NULL,
	"error_message" text,
	"input_tokens_used" integer,
	"output_tokens_used" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"subscription_tier" varchar(50) DEFAULT 'free' NOT NULL,
	"transforms_remaining" integer DEFAULT 5 NOT NULL,
	"ats_scores_used_today" integer DEFAULT 0 NOT NULL,
	"ats_scores_reset_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ats_scores" ADD CONSTRAINT "ats_scores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ats_scores" ADD CONSTRAINT "ats_scores_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transform_packs" ADD CONSTRAINT "transform_packs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transforms" ADD CONSTRAINT "transforms_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transforms" ADD CONSTRAINT "transforms_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ats_scores_user_idx" ON "ats_scores" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ats_scores_created_idx" ON "ats_scores" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "resumes_user_idx" ON "resumes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subscriptions_stripe_sub_idx" ON "subscriptions" USING btree ("stripe_subscription_id");--> statement-breakpoint
CREATE INDEX "transform_packs_user_idx" ON "transform_packs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transforms_user_idx" ON "transforms" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transforms_status_idx" ON "transforms" USING btree ("status");--> statement-breakpoint
CREATE INDEX "transforms_jd_hash_idx" ON "transforms" USING btree ("jd_text_hash");--> statement-breakpoint
CREATE INDEX "users_email_idx" ON "users" USING btree ("email");