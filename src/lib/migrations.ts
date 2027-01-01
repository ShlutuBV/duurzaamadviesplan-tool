export const MIGRATIONS: { name: string; sql: string }[] = [
  {
    name: "001_create_reports.sql",
    sql: `create table if not exists reports (
  id text primary key,
  region text not null,
  created_at timestamptz not null default now(),
  synthesis_mode text not null,
  payload jsonb not null
);

create index if not exists reports_region_created_idx
  on reports (region, created_at desc);`,
  },
  {
    name: "002_create_report_payments.sql",
    sql: `create table if not exists report_payments (
  report_id text primary key references reports (id),
  package_id text not null,
  status text not null,
  amount_cents integer not null,
  currency text not null default 'eur',
  member_code_applied boolean not null default false,
  stripe_session_id text,
  stripe_payment_intent text,
  customer_email text,
  customer_name text,
  company_name text,
  vat_number text,
  includes_consultation boolean not null default false,
  consultation_kind text,
  demo boolean not null default false,
  consent_digital_waiver boolean not null default false,
  consent_consultation_start boolean not null default false,
  consent_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists report_payments_session_idx
  on report_payments (stripe_session_id);`,
  },
  {
    name: "003_partner_consents.sql",
    sql: `create table if not exists partner_consents (
  id text primary key,
  report_id text,
  region text not null,
  granted boolean not null,
  categories jsonb not null,
  text_version text not null,
  consent_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists partner_consents_report_idx
  on partner_consents (report_id, created_at desc);`,
  },
];
