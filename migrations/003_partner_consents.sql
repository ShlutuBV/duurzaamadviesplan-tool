create table if not exists partner_consents (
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
  on partner_consents (report_id, created_at desc);
