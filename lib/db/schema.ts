import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const FREE_WAITLIST_TABLE = "free_waitlist";
export const PAID_WAITLIST_TABLE = "paid_waitlist";
export const PAID_WAITLIST_SEAT_CAP = 100;

/**
 * Free private-beta waitlist schema.
 * Unpaid registrations are stored here after verifying email uniqueness across both waitlists.
 */
export const freeWaitlist = pgTable(
  FREE_WAITLIST_TABLE,
  {
    id: bigint("id", { mode: "number" })
      .generatedAlwaysAsIdentity()
      .primaryKey(),
    publicId: uuid("public_id").defaultRandom().notNull().unique(),
    email: text("email").notNull().unique(),
    source: text("source").notNull().default("web"),
    useCase: text("use_case"),
    bottleneck: text("bottleneck"),
    frustration: text("frustration"),
    askAnsweredAt: timestamp("ask_answered_at", { withTimezone: true }),
    referrer: text("referrer"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_free_waitlist_created_at").on(table.createdAt),
    check(
      "free_waitlist_email_format_check",
      sql`char_length(${table.email}) <= 254 and ${table.email} = lower(${table.email})`
    ),
    check(
      "free_waitlist_use_case_check",
      sql`${table.useCase} is null or ${table.useCase} in ('saas', 'internal', 'api', 'agency')`
    ),
    check(
      "free_waitlist_bottleneck_check",
      sql`${table.bottleneck} is null or ${table.bottleneck} in ('architecture', 'uiux', 'coding', 'security')`
    ),
    check(
      "free_waitlist_frustration_len_check",
      sql`${table.frustration} is null or char_length(${table.frustration}) <= 300`
    ),
  ]
).enableRLS();

/**
 * Paid Founding Cohort waitlist schema ($5 reservation).
 * Strictly capped at 100 seats via seat_number check constraint (1..100).
 */
export const paidWaitlist = pgTable(
  PAID_WAITLIST_TABLE,
  {
    id: bigint("id", { mode: "number" })
      .generatedAlwaysAsIdentity()
      .primaryKey(),
    publicId: uuid("public_id").defaultRandom().notNull().unique(),
    seatNumber: integer("seat_number").notNull().unique(),
    email: text("email").notNull().unique(),
    source: text("source").notNull().default("founding_card"),
    amountCents: integer("amount_cents").notNull().default(500),
    currency: text("currency").notNull().default("usd"),
    useCase: text("use_case"),
    bottleneck: text("bottleneck"),
    frustration: text("frustration"),
    askAnsweredAt: timestamp("ask_answered_at", { withTimezone: true }),
    referrer: text("referrer"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    paymentProvider: text("payment_provider").notNull().default("revenuecat"),
    rcAppUserId: text("rc_app_user_id"),
    rcProductId: text("rc_product_id"),
    rcEntitlementId: text("rc_entitlement_id"),
    rcStore: text("rc_store"),
    rcSandbox: boolean("rc_sandbox"),
    paidAt: timestamp("paid_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("idx_paid_waitlist_created_at").on(table.createdAt),
    check(
      "paid_waitlist_seat_cap_check",
      sql`${table.seatNumber} >= 1 and ${table.seatNumber} <= 100`
    ),
    check(
      "paid_waitlist_email_format_check",
      sql`char_length(${table.email}) <= 254 and ${table.email} = lower(${table.email})`
    ),
    check(
      "paid_waitlist_amount_check",
      sql`${table.amountCents} >= 0`
    ),
    check(
      "paid_waitlist_use_case_check",
      sql`${table.useCase} is null or ${table.useCase} in ('saas', 'internal', 'api', 'agency')`
    ),
    check(
      "paid_waitlist_bottleneck_check",
      sql`${table.bottleneck} is null or ${table.bottleneck} in ('architecture', 'uiux', 'coding', 'security')`
    ),
    check(
      "paid_waitlist_frustration_len_check",
      sql`${table.frustration} is null or char_length(${table.frustration}) <= 300`
    ),
  ]
).enableRLS();

export type FreeWaitlistRow = typeof freeWaitlist.$inferSelect;
export type NewFreeWaitlistRow = typeof freeWaitlist.$inferInsert;
export type PaidWaitlistRow = typeof paidWaitlist.$inferSelect;
export type NewPaidWaitlistRow = typeof paidWaitlist.$inferInsert;
