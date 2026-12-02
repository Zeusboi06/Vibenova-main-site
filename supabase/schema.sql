-- VibeNova Growth Audit Schema for Supabase (PostgreSQL)
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.audit_sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  business_type text not null,
  primary_goal text not null,
  website_score integer not null check (website_score >= 0 and website_score <= 3),
  search_score integer not null check (search_score >= 0 and search_score <= 3),
  social_score integer not null check (social_score >= 0 and social_score <= 3),
  enquiries_score integer not null check (enquiries_score >= 0 and enquiries_score <= 3),
  overall_score integer not null check (overall_score >= 0 and overall_score <= 100),
  maturity_band text not null,
  biggest_gap text not null,
  quick_wins jsonb not null default '[]'::jsonb,
  recommendation jsonb not null default '{}'::jsonb,
  result_token text unique not null
);

create index if not exists idx_audit_sessions_result_token
  on public.audit_sessions (result_token);

create table if not exists public.audit_report_requests (
  id uuid primary key default gen_random_uuid(),
  audit_session_id uuid not null references public.audit_sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text not null,
  business_name text not null,
  website_url text,
  google_maps_url text,
  social_links text,
  target_customer text not null,
  main_problem text not null,
  monthly_enquiries text,
  marketing_spend text,
  timeline text not null,
  consent_timestamp timestamptz not null,
  lead_status text not null default 'New',
  report_status text not null default 'Requested',
  internal_notes text,
  notion_page_id text
);

create index if not exists idx_audit_report_requests_session
  on public.audit_report_requests (audit_session_id);

-- Security: enable Row Level Security on both tables.
-- All reads and writes go through Vercel serverless API routes using SUPABASE_SERVICE_ROLE_KEY.
-- Do NOT grant anon/public select or insert policies.
alter table public.audit_sessions enable row level security;
alter table public.audit_report_requests enable row level security;

revoke all on table public.audit_sessions from anon, authenticated;
revoke all on table public.audit_report_requests from anon, authenticated;

grant usage on schema public to service_role;
grant all on table public.audit_sessions to service_role;
grant all on table public.audit_report_requests to service_role;
