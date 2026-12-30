create table if not exists report_payments (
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
  on report_payments (stripe_session_id);
