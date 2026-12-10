-- OpenLoom Private Beta & Founding Cohort waitlist schema
-- Follow Supabase Postgres best practices: bigint identity PK, lowercase check constraints,
-- timestamptz timestamps, forced RLS, and strict private access (service_role only).

create extension if not exists pgcrypto;

create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  spot_number bigint generated always as identity unique,
  email text not null unique,
  tier text not null default 'waitlist',
  founding_number integer unique,
  source text not null default 'web',
  use_case text,
  bottleneck text,
  frustration text,
  ask_answered_at timestamptz,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  payment_provider text,
  rc_app_user_id text,
  rc_product_id text,
  rc_entitlement_id text,
  rc_store text,
  rc_sandbox boolean,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint waitlist_email_format_check check (
    char_length(email) <= 254 and email = lower(email)
  ),
  constraint waitlist_tier_check check (
    tier in ('waitlist', 'founding_cohort')
  ),
  constraint waitlist_founding_cap_check check (
    founding_number is null or (founding_number >= 1 and founding_number <= 100)
  ),
  constraint waitlist_use_case_check check (
    use_case is null or use_case in ('saas', 'internal', 'api', 'agency')
  ),
  constraint waitlist_bottleneck_check check (
    bottleneck is null or bottleneck in ('architecture', 'uiux', 'coding', 'security')
  ),
  constraint waitlist_frustration_len_check check (
    frustration is null or char_length(frustration) <= 300
  )
);

create index if not exists idx_waitlist_signups_tier
  on public.waitlist_signups (tier);

create index if not exists idx_waitlist_signups_created_at
  on public.waitlist_signups (created_at desc);

create index if not exists idx_waitlist_signups_founding_number
  on public.waitlist_signups (founding_number)
  where founding_number is not null;

-- Lock down PII completely from public/browser roles; Next.js server routes use service_role only.
alter table public.waitlist_signups enable row level security;
alter table public.waitlist_signups force row level security;

revoke all on table public.waitlist_signups from public;
revoke all on table public.waitlist_signups from anon;
revoke all on table public.waitlist_signups from authenticated;
