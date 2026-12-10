-- Dual-table waitlist migration matching Drizzle schemas in landing/lib/db/schema.ts
-- Enforces forced RLS and revokes direct anon/authenticated access on both PII tables.

create extension if not exists pgcrypto;

create table if not exists public.free_waitlist (
  id bigint generated always as identity primary key,
  public_id uuid default gen_random_uuid() not null unique,
  email text not null unique,
  source text not null default 'web',
  use_case text,
  bottleneck text,
  frustration text,
  ask_answered_at timestamptz,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint free_waitlist_email_format_check check (
    char_length(email) <= 254 and email = lower(email)
  ),
  constraint free_waitlist_use_case_check check (
    use_case is null or use_case in ('saas', 'internal', 'api', 'agency')
  ),
  constraint free_waitlist_bottleneck_check check (
    bottleneck is null or bottleneck in ('architecture', 'uiux', 'coding', 'security')
  ),
  constraint free_waitlist_frustration_len_check check (
    frustration is null or char_length(frustration) <= 300
  )
);

create index if not exists idx_free_waitlist_created_at
  on public.free_waitlist (created_at desc);

create table if not exists public.paid_waitlist (
  id bigint generated always as identity primary key,
  public_id uuid default gen_random_uuid() not null unique,
  seat_number integer not null unique,
  email text not null unique,
  source text not null default 'founding_card',
  amount_cents integer not null default 500,
  currency text not null default 'usd',
  use_case text,
  bottleneck text,
  frustration text,
  ask_answered_at timestamptz,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  payment_provider text not null default 'revenuecat',
  rc_app_user_id text,
  rc_product_id text,
  rc_entitlement_id text,
  rc_store text,
  rc_sandbox boolean,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint paid_waitlist_seat_cap_check check (
    seat_number >= 1 and seat_number <= 100
  ),
  constraint paid_waitlist_email_format_check check (
    char_length(email) <= 254 and email = lower(email)
  ),
  constraint paid_waitlist_amount_check check (
    amount_cents >= 0
  ),
  constraint paid_waitlist_use_case_check check (
    use_case is null or use_case in ('saas', 'internal', 'api', 'agency')
  ),
  constraint paid_waitlist_bottleneck_check check (
    bottleneck is null or bottleneck in ('architecture', 'uiux', 'coding', 'security')
  ),
  constraint paid_waitlist_frustration_len_check check (
    frustration is null or char_length(frustration) <= 300
  )
);

create index if not exists idx_paid_waitlist_created_at
  on public.paid_waitlist (created_at desc);

alter table public.free_waitlist enable row level security;
alter table public.free_waitlist force row level security;
revoke all on table public.free_waitlist from public;
revoke all on table public.free_waitlist from anon;
revoke all on table public.free_waitlist from authenticated;

alter table public.paid_waitlist enable row level security;
alter table public.paid_waitlist force row level security;
revoke all on table public.paid_waitlist from public;
revoke all on table public.paid_waitlist from anon;
revoke all on table public.paid_waitlist from authenticated;
