CREATE TABLE "free_waitlist" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "free_waitlist_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"source" text DEFAULT 'web' NOT NULL,
	"use_case" text,
	"bottleneck" text,
	"frustration" text,
	"ask_answered_at" timestamp with time zone,
	"referrer" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "free_waitlist_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "free_waitlist_email_unique" UNIQUE("email"),
	CONSTRAINT "free_waitlist_email_format_check" CHECK (char_length("free_waitlist"."email") <= 254 and "free_waitlist"."email" = lower("free_waitlist"."email")),
	CONSTRAINT "free_waitlist_use_case_check" CHECK ("free_waitlist"."use_case" is null or "free_waitlist"."use_case" in ('saas', 'internal', 'api', 'agency')),
	CONSTRAINT "free_waitlist_bottleneck_check" CHECK ("free_waitlist"."bottleneck" is null or "free_waitlist"."bottleneck" in ('architecture', 'uiux', 'coding', 'security')),
	CONSTRAINT "free_waitlist_frustration_len_check" CHECK ("free_waitlist"."frustration" is null or char_length("free_waitlist"."frustration") <= 300)
);
--> statement-breakpoint
ALTER TABLE "free_waitlist" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "paid_waitlist" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "paid_waitlist_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"seat_number" integer NOT NULL,
	"email" text NOT NULL,
	"source" text DEFAULT 'founding_card' NOT NULL,
	"amount_cents" integer DEFAULT 500 NOT NULL,
	"currency" text DEFAULT 'usd' NOT NULL,
	"use_case" text,
	"bottleneck" text,
	"frustration" text,
	"ask_answered_at" timestamp with time zone,
	"referrer" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"payment_provider" text DEFAULT 'revenuecat' NOT NULL,
	"rc_app_user_id" text,
	"rc_product_id" text,
	"rc_entitlement_id" text,
	"rc_store" text,
	"rc_sandbox" boolean,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paid_waitlist_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "paid_waitlist_seat_number_unique" UNIQUE("seat_number"),
	CONSTRAINT "paid_waitlist_email_unique" UNIQUE("email"),
	CONSTRAINT "paid_waitlist_seat_cap_check" CHECK ("paid_waitlist"."seat_number" >= 1 and "paid_waitlist"."seat_number" <= 100),
	CONSTRAINT "paid_waitlist_email_format_check" CHECK (char_length("paid_waitlist"."email") <= 254 and "paid_waitlist"."email" = lower("paid_waitlist"."email")),
	CONSTRAINT "paid_waitlist_amount_check" CHECK ("paid_waitlist"."amount_cents" >= 0),
	CONSTRAINT "paid_waitlist_use_case_check" CHECK ("paid_waitlist"."use_case" is null or "paid_waitlist"."use_case" in ('saas', 'internal', 'api', 'agency')),
	CONSTRAINT "paid_waitlist_bottleneck_check" CHECK ("paid_waitlist"."bottleneck" is null or "paid_waitlist"."bottleneck" in ('architecture', 'uiux', 'coding', 'security')),
	CONSTRAINT "paid_waitlist_frustration_len_check" CHECK ("paid_waitlist"."frustration" is null or char_length("paid_waitlist"."frustration") <= 300)
);
--> statement-breakpoint
ALTER TABLE "paid_waitlist" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "idx_free_waitlist_created_at" ON "free_waitlist" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_paid_waitlist_created_at" ON "paid_waitlist" USING btree ("created_at");